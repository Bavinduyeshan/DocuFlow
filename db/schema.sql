CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text UNIQUE NOT NULL, name text NOT NULL, role text NOT NULL DEFAULT 'Editor', created_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS projects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid REFERENCES users(id), name text NOT NULL, kind text NOT NULL DEFAULT 'document', meta jsonb DEFAULT '{}', updated_at timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS conversion_jobs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id uuid REFERENCES users(id), file_name text NOT NULL, source_fmt text NOT NULL, target_fmt text NOT NULL, size_bytes bigint DEFAULT 0, status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','processing','completed','failed','cancelled')), progress int DEFAULT 0, error text, created_at timestamptz DEFAULT now());
CREATE INDEX IF NOT EXISTS jobs_status_idx ON conversion_jobs(status, created_at);
CREATE TABLE IF NOT EXISTS diagrams (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid REFERENCES projects(id) ON DELETE CASCADE, type text NOT NULL, graph jsonb NOT NULL DEFAULT '{}', version int DEFAULT 1, updated_at timestamptz DEFAULT now());
INSERT INTO users(email,name,role) VALUES ('alex@docuflow.dev','Alex Rivera','Staff Architect') ON CONFLICT DO NOTHING;
INSERT INTO conversion_jobs(file_name,source_fmt,target_fmt,size_bytes,status,progress) VALUES
('Cloud_Architecture_v2.docx','docx','pdf',4400000,'completed',100),
('Hospital_Microservices_Spec.pdf','pdf','md',6200000,'processing',78),
('Q3_Financial_Audit.xlsx','xlsx','pdf',1100000,'queued',0);
INSERT INTO projects(name,kind,meta) VALUES ('Hospital Management Microservices','architecture','{"services":9}');
