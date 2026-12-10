import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { loadCollection, saveCollection, withLock } from "../lib/storage.js";
import { publicUser } from "../middleware/auth.js";

const sign = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password || password.length < 6) {
      return res
        .status(400)
        .json({ message: "Name, email and a password of at least 6 characters are required" });
    }

    const cleanEmail = email.trim().toLowerCase();
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await withLock(async () => {
      const users = await loadCollection("users");
      if (users.some((u) => u.email === cleanEmail)) return null;

      const newUser = {
        id: randomUUID(),
        name: name.trim(),
        email: cleanEmail,
        passwordHash,
        role: "user",
        createdAt: new Date().toISOString(),
      };
      users.push(newUser);
      await saveCollection("users", users);
      return newUser;
    });

    if (!user) return res.status(400).json({ message: "Email already registered" });

    res.status(201).json({ token: sign(user.id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const users = await loadCollection("users");
    const user = users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({ token: sign(user.id), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
};

export const me = (req, res) => res.json({ user: req.user });
