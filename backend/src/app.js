import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import imageRoutes from "./routes/imageRoutes.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || true, credentials: true }));
app.use(express.json());
app.use(morgan("dev"));

const api = express.Router();
api.get("/health", (req, res) => res.json({ status: "ok" }));
api.use("/auth", authRoutes);
api.use("/products", productRoutes);
api.use("/images", imageRoutes);

app.use("/api", api);
app.use("/", api); // fallback in case the platform strips the /api prefix

app.use(notFound);
app.use(errorHandler);

export default app;
