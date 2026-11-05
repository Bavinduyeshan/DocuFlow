import { pool } from "./db";
const KEEP = 50;
export async function snapshot(documentId: string) {
  await pool.query("INSERT INTO document_versions(document_id,version,title,content) SELECT id,version,title,content FROM documents WHERE id=$1", [documentId]);
  await pool.query("DELETE FROM document_versions WHERE document_id=$1 AND id NOT IN (SELECT id FROM document_versions WHERE document_id=$1 ORDER BY created_at DESC LIMIT $2)", [documentId, KEEP]);
}
