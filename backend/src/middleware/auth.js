import jwt from "jsonwebtoken";
import { loadCollection } from "../lib/storage.js";

export const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

export const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.split(" ")[1] : null;
    if (!token) return res.status(401).json({ message: "Not authorized" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const users = await loadCollection("users");
    const user = users.find((u) => u.id === decoded.id);
    if (!user) return res.status(401).json({ message: "User not found" });

    req.user = publicUser(user);
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user?.role !== "admin") return res.status(403).json({ message: "Admins only" });
  next();
};
