import "server-only";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { put, get } from "@vercel/blob";

/**
 * Private file storage for photos and speaking recordings (audio/video).
 * - Production (Vercel): private Vercel Blob store when BLOB_READ_WRITE_TOKEN is set.
 * - Local development: ./storage folder (git-ignored), outside /public.
 * Files are only served through permission-checked routes (/api/files/...).
 */
const ROOT = path.join(process.cwd(), "storage");
const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

export async function saveFile(folder: "photos" | "recordings", file: File, allowed: string[], maxBytes: number) {
  if (!allowed.some((t) => file.type.startsWith(t))) throw new Error("Unsupported file type");
  if (file.size > maxBytes) throw new Error("File is too large");
  const ext = (file.name.split(".").pop() || file.type.split("/")[1] || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 5);
  const rel = `${folder}/${randomUUID()}.${ext}`;
  if (useBlob()) {
    await put(rel, file, { access: "private", contentType: file.type, addRandomSuffix: false });
    return `blob:${rel}`;
  }
  await mkdir(path.join(ROOT, folder), { recursive: true });
  await writeFile(path.join(ROOT, rel), Buffer.from(await file.arrayBuffer()));
  return rel;
}

export async function readStored(rel: string): Promise<{ body: BodyInit; contentType?: string }> {
  if (rel.startsWith("blob:")) {
    const res = await get(rel.slice(5), { access: "private" });
    if (!res || res.statusCode !== 200 || !res.stream) throw new Error("Not found");
    return { body: res.stream, contentType: res.blob.contentType };
  }
  const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
  const full = path.join(ROOT, safe);
  if (!full.startsWith(ROOT)) throw new Error("Invalid path");
  return { body: new Uint8Array(await readFile(full)) };
}

/** Raw bytes of a stored photo (for embedding in PDFs). Returns null when missing/unsupported. */
export async function readPhotoBytes(rel: string | null | undefined): Promise<{ bytes: Uint8Array; kind: "png" | "jpg" } | null> {
  if (!rel) return null;
  try {
    const f = await readStored(rel);
    const bytes = new Uint8Array(await new Response(f.body).arrayBuffer());
    if (bytes[0] === 0x89 && bytes[1] === 0x50) return { bytes, kind: "png" };
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return { bytes, kind: "jpg" };
    return null; // webp/gif not embeddable by pdf-lib
  } catch { return null; }
}

export function contentTypeFor(rel: string) {
  const ext = rel.split(".").pop()?.toLowerCase();
  return ({ webm: "video/webm", mp4: "video/mp4", ogg: "audio/ogg", mp3: "audio/mpeg", wav: "audio/wav", m4a: "audio/mp4", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" } as Record<string, string>)[ext ?? ""] ?? "application/octet-stream";
}
