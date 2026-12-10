export const notFound = (req, res) =>
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });

export const errorHandler = (err, req, res, next) => {
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "Image must be 4 MB or smaller" });
  }
  if (err.name === "MulterError") {
    return res.status(400).json({ message: err.message });
  }
  console.error(err);
  res.status(err.statusCode || 500).json({ message: err.message || "Server error" });
};
