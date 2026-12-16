ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS role varchar(20) NOT NULL DEFAULT 'consulta';
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS verification_hash varchar(64);
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS verification_expires_at timestamptz;
UPDATE usuarios SET verified_at = now() WHERE verified_at IS NULL;
ALTER TABLE usuarios ALTER COLUMN role SET DEFAULT 'consulta';
DO $$ BEGIN
  ALTER TABLE usuarios ADD CONSTRAINT usuarios_role_check CHECK (role IN ('admin', 'operador', 'consulta'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
