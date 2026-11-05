import path from "node:path";
export const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR ?? "./storage");
export const inPath = (id: string, ext: string) => path.join(STORAGE_DIR, "in", `${id}.${ext}`);
export const outPath = (id: string, ext: string) => path.join(STORAGE_DIR, "out", `${id}.${ext}`);
