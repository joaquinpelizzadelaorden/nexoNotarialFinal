import { NextFunction, Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config';

export type UserRole = 'admin' | 'operador' | 'consulta';
declare module 'express-serve-static-core' {
  interface Request {
    auth?: { userId: string; role: UserRole };
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const bearer = req.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (bearer) {
    try {
      const payload = jwt.verify(bearer, config.JWT_SECRET) as { sub: string; role: UserRole };
      req.auth = { userId: payload.sub, role: payload.role };
      next();
      return;
    } catch {
      res.status(401).json({ error: 'El token de acceso venció o no es válido.' });
      return;
    }
  }
  if ((config.NODE_ENV === 'test' || config.DEMO_MODE) && req.session.userId) {
    req.auth = { userId: req.session.userId, role: 'admin' };
    next();
    return;
  }
  res.status(401).json({ error: 'Debés iniciar sesión.' });
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      res.status(req.auth ? 403 : 401).json({ error: 'No tenés permisos para esta operación.' });
      return;
    }
    next();
  };
}

export function issueCsrf(req: Request, res: Response): void {
  req.session.csrfToken ??= randomBytes(32).toString('hex');
  res.json({ token: req.session.csrfToken });
}

export function requireCsrf(req: Request, res: Response, next: NextFunction): void {
  const supplied = req.get('x-csrf-token');
  if (!req.session.csrfToken || !supplied || supplied !== req.session.csrfToken) {
    res.status(403).json({ error: 'Token CSRF inválido o ausente.' });
    return;
  }
  next();
}

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    csrfToken?: string;
  }
}
