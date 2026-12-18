import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'node:crypto';
import nodemailer from 'nodemailer';
import { Op } from 'sequelize';
import { User } from '../models';
import { config, mailConfigured } from '../config';
import { issueCsrf, requireAuth, requireCsrf } from '../middleware/security';
import { httpError } from '../middleware/error-handler';
import { z } from 'zod';
import jwt from 'jsonwebtoken';

export const authRouter = Router();

async function validateCaptcha(token: unknown, remoteIp?: string) {
  if (config.NODE_ENV === 'test') return;
  if (!config.RECAPTCHA_SECRET_KEY && config.NODE_ENV === 'development') return;
  if (!config.RECAPTCHA_SECRET_KEY) throw httpError(503, 'reCAPTCHA no está configurado.');
  if (typeof token !== 'string' || !token)
    throw httpError(400, 'Completá la validación reCAPTCHA.');
  const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      secret: config.RECAPTCHA_SECRET_KEY,
      response: token,
      ...(remoteIp ? { remoteip: remoteIp } : {}),
    }),
  });
  const result = (await response.json()) as { success?: boolean };
  if (!response.ok || !result.success) throw httpError(400, 'La validación reCAPTCHA falló.');
}

function parseSender(raw: string): { name?: string; email: string } {
  const match = raw.match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>\s*$/);
  if (match && match[1] && match[2]) return { name: match[1].trim(), email: match[2].trim() };
  return { email: raw.trim() };
}

async function sendMail(to: string, subject: string, text: string) {
  if (!mailConfigured) throw httpError(503, 'El correo no está configurado en el servidor.');
  const host = config.SMTP_HOST.toLowerCase();
  if (host.includes('brevo')) {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': config.SMTP_PASSWORD,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender: parseSender(config.SMTP_FROM),
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('Error Brevo API:', response.status, detail);
      throw httpError(502, 'No se pudo enviar el correo desde el proveedor.');
    }
    return;
  }
  if (host.includes('resend')) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.SMTP_PASSWORD}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: config.SMTP_FROM, to: [to], subject, text }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      console.error('Error Resend API:', response.status, detail);
      throw httpError(502, 'No se pudo enviar el correo desde el proveedor.');
    }
    return;
  }
  const transporter = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_PORT === 465,
    connectionTimeout: 10000,
    auth: { user: config.SMTP_USER, pass: config.SMTP_PASSWORD },
  });
  await transporter.sendMail({ from: config.SMTP_FROM, to, subject, text });
}

authRouter.post('/register', async (req, res, next) => {
  try {
    await validateCaptcha(req.body?.captchaToken, req.ip);
    const input = z
      .object({
        username: z.string().trim().min(3).max(80),
        email: z.string().email().max(254),
        password: z.string().min(12).max(200),
      })
      .parse(req.body);
    if (!mailConfigured) throw httpError(503, 'El registro requiere correo saliente configurado.');
    const email = input.email.toLowerCase();
    if (await User.findOne({ where: { [Op.or]: [{ username: input.username }, { email }] } }))
      throw httpError(409, 'El usuario o correo ya está registrado.');
    const token = randomBytes(32).toString('hex');
    await User.create({
      username: input.username,
      email,
      passwordHash: await bcrypt.hash(input.password, 12),
      role: 'consulta',
      verifiedAt: null,
      verificationHash: createHash('sha256').update(token).digest('hex'),
      verificationExpiresAt: new Date(Date.now() + 86400000),
      recoveryHash: null,
      recoveryExpiresAt: null,
    });
    await sendMail(
      email,
      'Verificá tu cuenta de Nexo Notarial',
      `Confirmá tu correo dentro de 24 horas: ${config.PUBLIC_APP_URL}/verificar?token=${encodeURIComponent(token)}`,
    );
    res.status(202).json({ mensaje: 'Te enviamos un enlace para verificar el correo.' });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/verificar', async (req, res, next) => {
  try {
    const { token } = z.object({ token: z.string().length(64) }).parse(req.body);
    const digest = createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      where: { verificationHash: digest, verificationExpiresAt: { [Op.gt]: new Date() } },
    });
    if (!user) throw httpError(400, 'El enlace venció o ya fue utilizado.');
    user.verifiedAt = new Date();
    user.verificationHash = null;
    user.verificationExpiresAt = null;
    await user.save();
    res.json({ mensaje: 'Correo verificado. Ya podés iniciar sesión.' });
  } catch (error) {
    next(error);
  }
});
const loginSchema = z.object({
  identifier: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(200),
});

authRouter.post('/login', async (req, res, next) => {
  try {
    await validateCaptcha(req.body?.captchaToken, req.ip);
    const { identifier, password } = loginSchema.parse(req.body);
    const user = await User.findOne({
      where: { [Op.or]: [{ username: identifier }, { email: identifier.toLowerCase() }] },
    });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
      return;
    }
    if (!user.verifiedAt && config.NODE_ENV !== 'test')
      throw httpError(403, 'Verificá tu correo antes de iniciar sesión.');
    await new Promise<void>((resolve, reject) =>
      req.session.regenerate((error) => (error ? reject(error) : resolve())),
    );
    req.session.userId = user.id;
    req.session.csrfToken ??= randomBytes(32).toString('hex');
    const token = jwt.sign({ role: user.role }, config.JWT_SECRET, {
      subject: user.id,
      expiresIn: '8h',
      issuer: 'nexo-notarial',
    });
    res.json({
      token,
      csrf: req.session.csrfToken,
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findByPk(req.auth!.userId, {
      attributes: ['id', 'username', 'email', 'role'],
    });
    if (!user) throw httpError(401, 'La sesión ya no es válida.');
    res.json({ user });
  } catch (error) {
    next(error);
  }
});

authRouter.put('/profile', requireAuth, requireCsrf, async (req, res, next) => {
  try {
    const input = z
      .object({ username: z.string().trim().min(3).max(80), email: z.string().email().max(254) })
      .parse(req.body);
    const user = await User.findByPk(req.auth!.userId);
    if (!user) throw httpError(404, 'Usuario no encontrado.');
    const email = input.email.toLowerCase();
    if (
      await User.findOne({
        where: { [Op.or]: [{ username: input.username }, { email }], id: { [Op.ne]: user.id } },
      })
    )
      throw httpError(409, 'El usuario o correo ya está en uso.');
    await user.update({ username: input.username, email });
    res.json({ username: user.username, email: user.email });
  } catch (error) {
    next(error);
  }
});

authRouter.get('/csrf', requireAuth, issueCsrf);
authRouter.post('/logout', requireAuth, requireCsrf, async (req, res, next) => {
  try {
    await new Promise<void>((resolve, reject) =>
      req.session.destroy((error) => (error ? reject(error) : resolve())),
    );
    res.clearCookie('nexo.sid');
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

const recoveryRequestSchema = z.object({ email: z.string().email().max(254) });
authRouter.post('/recuperacion', async (req, res, next) => {
  try {
    await validateCaptcha(req.body?.captchaToken, req.ip);
    if (!mailConfigured)
      throw httpError(
        503,
        'La recuperación por correo no está disponible: falta configurar el proveedor SMTP.',
      );
    const { email } = recoveryRequestSchema.parse(req.body);
    const user = await User.findOne({ where: { email: email.toLowerCase() } });
    if (user) {
      const token = randomBytes(32).toString('hex');
      user.recoveryHash = createHash('sha256').update(token).digest('hex');
      user.recoveryExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      const transporter = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_PORT === 465,
        auth: { user: config.SMTP_USER, pass: config.SMTP_PASSWORD },
      });
      const link = `${config.PUBLIC_APP_URL}/restablecer?token=${encodeURIComponent(token)}`;
      await transporter.sendMail({
        from: config.SMTP_FROM,
        to: user.email,
        subject: 'Recuperación de acceso a Nexo Notarial',
        text: `Usá este enlace por 30 minutos: ${link}`,
      });
    }
    res.json({ mensaje: 'Si el correo está registrado, recibirás un enlace de recuperación.' });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/restablecer', async (req, res, next) => {
  try {
    const schema = z.object({
      token: z.string().length(64),
      password: z.string().min(12).max(200),
    });
    const { token, password } = schema.parse(req.body);
    const digest = createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      where: { recoveryHash: digest, recoveryExpiresAt: { [Op.gt]: new Date() } },
    });
    if (!user) throw httpError(400, 'El enlace venció o ya fue utilizado.');
    user.passwordHash = await bcrypt.hash(password, 12);
    user.recoveryHash = null;
    user.recoveryExpiresAt = null;
    await user.save();
    res.json({ mensaje: 'La contraseña se actualizó correctamente.' });
  } catch (error) {
    next(error);
  }
});
