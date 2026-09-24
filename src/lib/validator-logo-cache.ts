import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { isValidatorLogoId, validatorLogoId, validatorLogoSource } from "./validator-logo-url";

const CACHE_DIR = path.join(process.cwd(), "data", "validator-logos");
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_SOURCE_BYTES = 2 * 1024 * 1024;
const negativeCache = new Map<string, number>();
const inFlight = new Map<string, Promise<Buffer | null>>();
const warmed = new Set<string>();

async function readCached(id: string): Promise<{ data: Buffer; fresh: boolean } | null> {
  try {
    const file = path.join(CACHE_DIR, `${id}.webp`);
    const [data, stat] = await Promise.all([fs.readFile(file), fs.stat(file)]);
    return { data, fresh: Date.now() - stat.mtimeMs < CACHE_TTL_MS };
  } catch {
    return null;
  }
}

async function readSource(response: Response): Promise<Buffer | null> {
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > MAX_SOURCE_BYTES) return null;
  if (!response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_SOURCE_BYTES) return null;
      chunks.push(value);
    }
    return Buffer.concat(chunks);
  } finally {
    reader.cancel().catch(() => {});
  }
}

async function fetchAndStore(id: string): Promise<Buffer | null> {
  try {
    const response = await fetch(validatorLogoSource(id), {
      signal: AbortSignal.timeout(6000),
      redirect: "error",
      cache: "no-store",
    });
    if (!response.ok || !/^image\/(png|jpeg|webp|gif|avif)$/i.test(response.headers.get("content-type")?.split(";")[0] ?? "")) return null;
    const source = await readSource(response);
    if (!source?.length) return null;
    const image = await sharp(source, { limitInputPixels: 4_000_000 })
      .rotate()
      .resize(96, 96, { fit: "cover", withoutEnlargement: true })
      .webp({ quality: 78, effort: 4 })
      .toBuffer();
    await fs.mkdir(CACHE_DIR, { recursive: true });
    const target = path.join(CACHE_DIR, `${id}.webp`);
    const temp = `${target}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
    try {
      await fs.writeFile(temp, image);
      await fs.rename(temp, target);
    } finally {
      await fs.rm(temp, { force: true }).catch(() => {});
    }
    return image;
  } catch {
    return null;
  }
}

function refresh(id: string): Promise<Buffer | null> {
  const existing = inFlight.get(id);
  if (existing) return existing;
  const pending = fetchAndStore(id).then((data) => {
    if (!data) negativeCache.set(id, Date.now() + 60 * 60 * 1000);
    return data;
  }).finally(() => inFlight.delete(id));
  inFlight.set(id, pending);
  return pending;
}

export async function getValidatorLogo(id: string): Promise<Buffer | null> {
  if (!isValidatorLogoId(id)) return null;
  const cached = await readCached(id);
  if (cached) {
    if (!cached.fresh && (negativeCache.get(id) ?? 0) < Date.now()) void refresh(id);
    return cached.data;
  }
  if ((negativeCache.get(id) ?? 0) > Date.now()) return null;
  return refresh(id);
}

/** Warm the logos most likely to appear above the fold without delaying RPC responses. */
export function warmValidatorLogos(urls: (string | null)[]): void {
  const ids = [...new Set(urls.map(validatorLogoId).filter((id): id is string => !!id))]
    .filter(id => !warmed.has(id))
    .slice(0, 48);
  if (!ids.length) return;
  ids.forEach(id => warmed.add(id));
  let next = 0;
  void Promise.all(Array.from({ length: Math.min(4, ids.length) }, async () => {
    while (next < ids.length) {
      const id = ids[next++];
      await getValidatorLogo(id);
    }
  })).catch(error => console.error("Validator logo warmup failed:", error));
}
