# DocuFlow
1. `cp .env.example .env.local`
2. `npm i && npm run db:up && npm run db:init`
3. `npm run dev` → http://localhost:3000

Move to Supabase later: set `DATABASE_URL` to your Supabase Postgres connection string and run `db/schema.sql` there.

## Conversion worker (sandboxed)
Requires Docker. Run `npm run db:migrate`, `npm run converter:build` (once), then `npm run worker`.
Every conversion runs in a throwaway container: no network, read-only filesystem, 1 GB RAM, 1 CPU, no capabilities, 150 s limit.
Supported: Office/CSV/TXT/HTML to PDF, DOCX, TXT, HTML; PDF to TXT (OCR fallback for scans), PNG (first page), DOCX (text only, layout is lost);
PDF to XLSX (text tables of digital PDFs, heuristic), PPTX (LibreOffice import, text is split into small boxes), ZIP of PNG pages (first 50);
PNG/JPG to TXT (OCR) and searchable PDF; Markdown to HTML and TXT. Other pairs fail with a clear error.

## Workspace interface

The refreshed UI includes a responsive sidebar, a conversion overview, document
search, a template library, and updated converter and sign-in screens. Use
**Command/Ctrl + K** to find and open a tool. Press **Escape** to close search
or the mobile navigation.

Existing authentication, API routes, conversion processing, and persistence remain
in place. The UI refresh does not require changes to Docker or database files.
