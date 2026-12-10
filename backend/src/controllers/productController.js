import { randomUUID } from "crypto";
import {
  loadCollection,
  saveCollection,
  withLock,
  putFile,
  deleteFile,
} from "../lib/storage.js";

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

// Hide internal fields, expose a public image URL
const toDto = ({ imageRef, image, ...rest }) => ({
  ...rest,
  imageUrl: image ? `/api/images/${image}` : null,
});

async function saveImage(file) {
  const name = `${randomUUID()}.${EXT[file.mimetype]}`;
  const imageRef = await putFile(`images/${name}`, file.buffer, file.mimetype);
  return { image: name, imageRef };
}

export const getProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, +req.query.page || 1);
    const limit = Math.min(100, Math.max(1, +req.query.limit || 10));
    const search = (req.query.search || "").toLowerCase();

    let items = await loadCollection("products");
    if (search) items = items.filter((p) => p.name.toLowerCase().includes(search));
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const total = items.length;
    const slice = items.slice((page - 1) * limit, page * limit).map(toDto);
    res.json({ items: slice, total, page, pages: Math.ceil(total / limit) });
  } catch (e) {
    next(e);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const { name, description = "", price, stock = 0 } = req.body;
    if (!name?.trim() || price === undefined || price === "" || isNaN(+price) || +price < 0) {
      return res.status(400).json({ message: "Name and a valid price are required" });
    }

    const img = req.file ? await saveImage(req.file) : {};
    const now = new Date().toISOString();
    const product = {
      id: randomUUID(),
      name: name.trim(),
      description,
      price: +price,
      stock: +stock || 0,
      createdBy: req.user.id,
      createdAt: now,
      updatedAt: now,
      ...img,
    };

    await withLock(async () => {
      const products = await loadCollection("products");
      products.push(product);
      await saveCollection("products", products);
    });

    res.status(201).json(toDto(product));
  } catch (e) {
    next(e);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const newImg = req.file ? await saveImage(req.file) : null;
    let oldRef = null;

    const updated = await withLock(async () => {
      const products = await loadCollection("products");
      const i = products.findIndex((p) => p.id === req.params.id);
      if (i === -1) return null;

      const current = products[i];
      const { name, description, price, stock } = req.body;
      const next = { ...current, updatedAt: new Date().toISOString() };

      if (name !== undefined) next.name = name.trim();
      if (description !== undefined) next.description = description;
      if (price !== undefined && price !== "" && !isNaN(+price) && +price >= 0) next.price = +price;
      if (stock !== undefined && stock !== "") next.stock = +stock || 0;
      if (newImg) {
        oldRef = current.imageRef;
        next.image = newImg.image;
        next.imageRef = newImg.imageRef;
      }

      products[i] = next;
      await saveCollection("products", products);
      return next;
    });

    if (!updated) {
      if (newImg) await deleteFile(newImg.imageRef);
      return res.status(404).json({ message: "Product not found" });
    }

    if (oldRef) await deleteFile(oldRef);
    res.json(toDto(updated));
  } catch (e) {
    next(e);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const removed = await withLock(async () => {
      const products = await loadCollection("products");
      const i = products.findIndex((p) => p.id === req.params.id);
      if (i === -1) return null;
      const [item] = products.splice(i, 1);
      await saveCollection("products", products);
      return item;
    });

    if (!removed) return res.status(404).json({ message: "Product not found" });
    await deleteFile(removed.imageRef);
    res.json({ message: "Deleted" });
  } catch (e) {
    next(e);
  }
};
