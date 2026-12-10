import fs from "fs/promises";
import path from "path";
import { put, get, del } from "@vercel/blob";

// ---------- Which backend to use ----------
// Vercel Blob when credentials exist. Local folder only for local development.
function blobToken() {
  if (process.env.BLOB_READ_WRITE_TOKEN) return process.env.BLOB_READ_WRITE_TOKEN;
  // Blob store connected with a custom env prefix, e.g. APPDATA_READ_WRITE_TOKEN
  const key = Object.keys(process.env).find((k) => k.endsWith("_READ_WRITE_TOKEN"));
  return key ? process.env[key] : undefined;
}

const useBlob = () => Boolean(blobToken() || process.env.BLOB_STORE_ID);

function assertStorageReady() {
  if (process.env.VERCEL && !useBlob()) {
    throw new Error(
      "Vercel Blob is not connected to this project. Connect a Blob store (Storage tab) and redeploy."
    );
  }
}

// Options shared by every Blob call
const blobOpts = () => (blobToken() ? { token: blobToken() } : {});

const LOCAL_DIR = path.resolve(process.cwd(), ".data");
const isNotFound = (err) => /notfound/i.test(err?.name || "") || /not found/i.test(err?.message || "");

// ---------- JSON ----------
export async function readJson(key, fallback) {
  assertStorageReady();
  if (useBlob()) {
    try {
      const file = await get(key, { access: "private", useCache: false, ...blobOpts() });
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
  assertStorageReady();
  const body = JSON.stringify(data);
  if (useBlob()) {
    await put(key, body, {
      access: "private",
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: "application/json",
      ...blobOpts(),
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
  assertStorageReady();
  if (useBlob()) {
    const blob = await put(key, buffer, {
      access: "private",
      addRandomSuffix: false,
      contentType,
      ...blobOpts(),
    });
    return blob.url;
  }
  const file = path.join(LOCAL_DIR, key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, buffer);
  return key;
}

export async function getFile(key) {
  assertStorageReady();
  if (useBlob()) {
    try {
      const file = await get(key, { access: "private", ...blobOpts() });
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
    if (useBlob()) await del(ref, blobOpts());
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
