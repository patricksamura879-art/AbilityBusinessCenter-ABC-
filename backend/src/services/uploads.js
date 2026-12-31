import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { env } from "../config/env.js";

const extensionByType = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp"
};

function uploadNameFromPath(imagePath) {
  if (typeof imagePath !== "string" || !imagePath.startsWith("/uploads/")) return null;
  const filename = path.basename(imagePath);
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null;
  return filename;
}

async function getBlobStore() {
  const { getStore } = await import("@netlify/blobs");
  return getStore("ability-product-images");
}

export async function storeUploadedImage(file) {
  const extension = extensionByType[file.mimetype];
  if (!extension) throw new Error("Unsupported image type.");
  if (env.uploadStorage === "filesystem" && file.path) return `/uploads/${path.basename(file.path)}`;
  const filename = `${Date.now()}-${crypto.randomUUID()}${extension}`;
  const bytes = file.buffer || await fs.readFile(file.path);
  if (env.uploadStorage === "netlify-blobs") {
    const store = await getBlobStore();
    const value = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    await store.set(filename, value, { metadata: { contentType: file.mimetype } });
  } else {
    await fs.mkdir(env.uploadDir, { recursive: true });
    await fs.writeFile(path.join(env.uploadDir, filename), bytes, { flag: "wx" });
  }
  return `/uploads/${filename}`;
}

export async function removeStoredImage(imagePath) {
  const filename = uploadNameFromPath(imagePath);
  if (!filename) return;
  if (env.uploadStorage === "netlify-blobs") {
    const store = await getBlobStore();
    await store.delete(filename);
    return;
  }
  const fullPath = path.resolve(env.uploadDir, filename);
  if (!fullPath.startsWith(`${path.resolve(env.uploadDir)}${path.sep}`)) return;
  await fs.unlink(fullPath).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export async function sendStoredImage(req, res, next) {
  const imagePath = `/uploads/${req.params.filename}`;
  const filename = uploadNameFromPath(imagePath);
  if (!filename) return res.status(404).end();
  const contentType = path.extname(filename).toLowerCase() === ".png"
    ? "image/png"
    : path.extname(filename).toLowerCase() === ".webp" ? "image/webp" : "image/jpeg";
  try {
    if (env.uploadStorage === "netlify-blobs") {
      const store = await getBlobStore();
      const data = await store.get(filename, { type: "arrayBuffer" });
      if (!data) return res.status(404).end();
      res.set("Cache-Control", "public, max-age=31536000, immutable");
      return res.type(contentType).send(Buffer.from(data));
    }
    const fullPath = path.resolve(env.uploadDir, filename);
    await fs.access(fullPath);
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    return res.type(contentType).sendFile(fullPath, (error) => { if (error) next(error); });
  } catch (error) {
    if (error.code === "ENOENT") return res.status(404).end();
    next(error);
  }
}
