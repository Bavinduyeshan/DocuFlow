import { PDFDocument } from "pdf-lib";
/** Builds a PDF with n pages whose widths are base, base+1, ... so tests can tell pages apart. */
export const make = async (n: number, base = 100) => { const d = await PDFDocument.create(); for (let i = 0; i < n; i++) d.addPage([base + i, 200]); return d.save(); };
