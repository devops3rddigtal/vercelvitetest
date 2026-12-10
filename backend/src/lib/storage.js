import fs from "fs/promises";
import path from "path";
import { put, get, del } from "@vercel/blob";

// On Vercel (Blob store connected) -> Vercel Blob. Locally without credentials -> backend/.data
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const LOCAL_DIR = path.resolve(process.cwd(), ".data");

const isNotFound = (err) => /notfound/i.test(err?.name || "") || /not found/i.test(err?.message || "");

// ---------- JSON ----------
export async function readJson(key, fallback) {
  if (useBlob()) {
    try {
      const file = await get(key, { access: "private", useCache: false });
      if (!file) return fallback;
      return JSON.parse(await new Response(file.stream).text());
    } catch (err) {
      if (isNotFound(err)) return fallback;
      throw err;
    }
  }
  try {
    return JSON.parse(await fs.readFile(path.join(LOCAL_DIR, key), "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return fallback;
    throw err;
  }
}

export async function writeJson(key, data) {
  const body = JSON.stringify(data);
  if (useBlob()) {
    await put(key, body, {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
    });
    return;
  }
  const file = path.join(LOCAL_DIR, key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, body);
}

// ---------- Files (images) ----------
// Returns a reference string that can later be passed to deleteFile()
export async function putFile(key, buffer, contentType) {
  if (useBlob()) {
    const blob = await put(key, buffer, {
      access: "private",
      addRandomSuffix: false,
      contentType,
    });
    return blob.url;
  }
  const file = path.join(LOCAL_DIR, key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, buffer);
  return key;
}

export async function getFile(key) {
  if (useBlob()) {
    try {
      const file = await get(key, { access: "private" });
      if (!file) return null;
      return Buffer.from(await new Response(file.stream).arrayBuffer());
    } catch (err) {
      if (isNotFound(err)) return null;
      throw err;
    }
  }
  try {
    return await fs.readFile(path.join(LOCAL_DIR, key));
  } catch (err) {
    if (err.code === "ENOENT") return null;
    throw err;
  }
}

export async function deleteFile(ref) {
  if (!ref) return;
  try {
    if (useBlob()) await del(ref);
    else await fs.unlink(path.join(LOCAL_DIR, ref));
  } catch (err) {
    console.error("deleteFile failed:", err.message);
  }
}

// ---------- Collections ----------
export const loadCollection = (name) => readJson(`data/${name}.json`, []);
export const saveCollection = (name, items) => writeJson(`data/${name}.json`, items);

// Serialises read-modify-write cycles inside one server instance
let queue = Promise.resolve();
export function withLock(fn) {
  const run = queue.then(fn);
  queue = run.catch(() => {});
  return run;
}
