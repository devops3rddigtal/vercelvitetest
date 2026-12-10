import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || true, credentials: true }));
app.use(express.json());
app.use(morgan("dev"));

// Connect to MongoDB lazily (cached, safe for serverless)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    res.status(500).json({ message: "Database connection failed" });
  }
});

const api = express.Router();
api.get("/health", (req, res) => res.json({ status: "ok" }));
api.use("/auth", authRoutes);
api.use("/products", productRoutes);

app.use("/api", api);
app.use("/", api); // fallback in case the platform strips the /api prefix

app.use(notFound);
app.use(errorHandler);

export default app;
