import Product from "../models/Product.js";

export const getProducts = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const filter = search ? { name: { $regex: search, $options: "i" } } : {};
    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort("-createdAt")
        .skip((page - 1) * limit)
        .limit(+limit),
      Product.countDocuments(filter),
    ]);
    res.json({ items, total, page: +page, pages: Math.ceil(total / limit) });
  } catch (e) {
    next(e);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const product = await Product.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json(product);
  } catch (e) {
    next(e);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (e) {
    next(e);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json({ message: "Deleted" });
  } catch (e) {
    next(e);
  }
};
