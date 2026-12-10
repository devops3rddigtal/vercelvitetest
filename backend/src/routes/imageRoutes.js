import { Router } from "express";
import { getFile } from "../lib/storage.js";

const router = Router();

const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };

router.get("/:name", async (req, res, next) => {
  try {
    const { name } = req.params;
    // only our own generated names: <uuid>.<ext>
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp|gif)$/.test(name)) {
      return res.status(404).json({ message: "Image not found" });
    }

    const buffer = await getFile(`images/${name}`);
    if (!buffer) return res.status(404).json({ message: "Image not found" });

    res.set({
      "Content-Type": MIME[name.split(".").pop()],
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    });
    res.send(buffer);
  } catch (e) {
    next(e);
  }
});

export default router;
