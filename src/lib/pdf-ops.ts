import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
export class UserError extends Error {}
export const MAX_PAGES = 500;
export function parsePages(spec: string, total: number): number[] {
  const out: number[] = [];
  for (const part of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new UserError(`"${part}" is not a valid page or range. Use a format like 1-3,5.`);
    const a = +m[1], b = m[2] ? +m[2] : a;
    if (a < 1 || b < a || b > total) throw new UserError(`Pages must be between 1 and ${total}.`);
    for (let i = a; i <= b; i++) out.push(i - 1);
  }
  if (!out.length) throw new UserError("Enter at least one page.");
  return out;
}
async function load(bytes: Uint8Array) {
  const damaged = () => new UserError("This PDF is damaged or password-protected.");
  const d = await PDFDocument.load(bytes).catch(() => { throw damaged(); });
  let n = 0; try { n = d.getPageCount(); } catch { throw damaged(); } // pdf-lib accepts some broken files, then fails on first use
  if (n === 0) throw damaged();
  if (n > MAX_PAGES) throw new UserError(`PDFs over ${MAX_PAGES} pages are not supported.`);
  return d;
}
async function pick(d: PDFDocument, idx: number[]) { const out = await PDFDocument.create(); (await out.copyPages(d, idx)).forEach((p) => out.addPage(p)); return out.save(); }
export async function merge(files: Uint8Array[]) {
  const out = await PDFDocument.create(); let n = 0;
  for (const f of files) { const d = await load(f); n += d.getPageCount(); if (n > MAX_PAGES) throw new UserError(`The merged file would exceed ${MAX_PAGES} pages.`); (await out.copyPages(d, d.getPageIndices())).forEach((p) => out.addPage(p)); }
  return out.save();
}
export async function extract(b: Uint8Array, spec: string) { const d = await load(b); return pick(d, parsePages(spec, d.getPageCount())); }
export async function reorder(b: Uint8Array, spec: string) {
  const d = await load(b), n = d.getPageCount(), idx = parsePages(spec, n);
  if (idx.length !== n || new Set(idx).size !== n) throw new UserError(`List every page from 1 to ${n} exactly once, for example ${n > 2 ? "3,1,2" : "2,1"}.`);
  return pick(d, idx);
}
export async function remove(b: Uint8Array, spec: string) {
  const d = await load(b), n = d.getPageCount(), idx = new Set(parsePages(spec, n));
  if (idx.size >= n) throw new UserError("You can not delete every page.");
  [...idx].sort((a, c) => c - a).forEach((i) => d.removePage(i)); return d.save();
}
export async function rotate(b: Uint8Array, spec: string, deg: number) {
  if (![90, 180, 270].includes(deg)) throw new UserError("Choose 90, 180 or 270 degrees.");
  const d = await load(b), idx = spec.trim() ? parsePages(spec, d.getPageCount()) : d.getPageIndices();
  idx.forEach((i) => { const p = d.getPage(i); p.setRotation(degrees((p.getRotation().angle + deg) % 360)); }); return d.save();
}
export async function pageNumbers(b: Uint8Array) {
  const d = await load(b), font = await d.embedFont(StandardFonts.Helvetica), n = d.getPageCount();
  d.getPages().forEach((p, i) => { const t = `${i + 1} / ${n}`, w = font.widthOfTextAtSize(t, 10); p.drawText(t, { x: (p.getWidth() - w) / 2, y: 20, size: 10, font, color: rgb(0.3, 0.3, 0.3) }); });
  return d.save();
}
export async function watermark(b: Uint8Array, text: string) {
  if (!text.trim() || text.length > 60) throw new UserError("Enter watermark text of up to 60 characters.");
  const d = await load(b), font = await d.embedFont(StandardFonts.HelveticaBold), w = (() => { try { return font.widthOfTextAtSize(text, 48); } catch { throw new UserError("Watermarks support Latin characters only."); } })();
  d.getPages().forEach((p) => p.drawText(text, { x: p.getWidth() / 2 - w * 0.354, y: p.getHeight() / 2 - w * 0.354, size: 48, font, color: rgb(0.5, 0.5, 0.5), opacity: 0.25, rotate: degrees(45) }));
  return d.save();
}
export async function setMetadata(b: Uint8Array, m: { title?: string; author?: string }) {
  const d = await load(b); if (m.title) d.setTitle(m.title.slice(0, 200)); if (m.author) d.setAuthor(m.author.slice(0, 200)); return d.save();
}
