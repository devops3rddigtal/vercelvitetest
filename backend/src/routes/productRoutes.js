import { Router } from "express";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../controllers/productController.js";
import { protect } from "../middleware/auth.js";
import { uploadImage } from "../middleware/upload.js";

const router = Router();

router.get("/", protect, getProducts);
router.post("/", protect, uploadImage, createProduct);
router.put("/:id", protect, uploadImage, updateProduct);
router.delete("/:id", protect, deleteProduct);

export default router;
