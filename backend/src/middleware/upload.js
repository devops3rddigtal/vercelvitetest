import multer from "multer";

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED.includes(file.mimetype)) return cb(null, true);
    const err = new Error("Only JPG, PNG, WEBP or GIF images are allowed");
    err.statusCode = 400;
    cb(err);
  },
}).single("image");
