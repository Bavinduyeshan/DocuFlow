CREATE TABLE IF NOT EXISTS audit_events (id bigserial PRIMARY KEY, user_id uuid REFERENCES users(id) ON DELETE SET NULL, org_id uuid REFERENCES organizations(id) ON DELETE CASCADE, action text NOT NULL, meta jsonb NOT NULL DEFAULT '{}', at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS audit_org_idx ON audit_events(org_id, at DESC);
ALTER TABLE diagrams ADD COLUMN IF NOT EXISTS org_id uuid REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_customer_id text;
