CREATE TABLE IF NOT EXISTS login_attempts (id bigserial PRIMARY KEY, email text NOT NULL, ip text NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS login_attempts_idx ON login_attempts(email, at);
CREATE INDEX IF NOT EXISTS login_attempts_ip_idx ON login_attempts(ip, at);
