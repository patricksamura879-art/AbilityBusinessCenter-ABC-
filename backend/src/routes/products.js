import { Router } from "express";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { env } from "../config/env.js";

const router = Router();
router.use(authenticate);

const uploadDir = env.uploadDir;
fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, callback) => {
    const extension = file.mimetype === "image/png" ? ".png" : file.mimetype === "image/webp" ? ".webp" : ".jpg";
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)
    ? callback(null, true)
    : callback(new Error("Only JPG, PNG, and WebP images are allowed."))
});

function removeStoredImage(imagePath) {
  if (!imagePath?.startsWith("/uploads/")) return;
  const filename = path.basename(imagePath);
  const fullPath = path.resolve(uploadDir, filename);
  if (!fullPath.startsWith(`${path.resolve(uploadDir)}${path.sep}`)) return;
  fs.promises.unlink(fullPath).catch((error) => {
    if (error.code !== "ENOENT") console.error("Unable to remove old product image.", error);
  });
}

function validateImageSignature(file) {
  if (!file) return;
  const bytes = fs.readFileSync(file.path).subarray(0, 12);
  const jpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  const webp = bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  if (!jpeg && !png && !webp) {
    fs.unlinkSync(file.path);
    const error = new Error("The uploaded file is not a valid JPG, PNG, or WebP image.");
    error.status = 400;
    throw error;
  }
}

const productSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  subcategory: z.string().trim().max(120).optional().default(""),
  purchaseUnit: z.string().trim().min(1).max(60),
  unitsPerPurchase: z.coerce.number().int().positive(),
  sellingUnit: z.string().trim().min(1).max(60),
  costPrice: z.coerce.number().nonnegative(),
  sellingPrice: z.coerce.number().nonnegative(),
  stock: z.coerce.number().int().nonnegative()
});

router.get("/", async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT p.*, c.name AS category
      FROM products p LEFT JOIN categories c ON c.id=p.category_id
      WHERE p.active=TRUE ORDER BY p.name`);
    res.json(result.rows);
  } catch (error) { next(error); }
});

router.post("/", authorize("admin"), upload.single("image"), async (req, res, next) => {
  try {
    validateImageSignature(req.file);
    const input = productSchema.parse(req.body);
    const category = await pool.query("INSERT INTO categories(name) VALUES ($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id", [input.category]);
    const result = await pool.query(`
      INSERT INTO products(name,category_id,subcategory,purchase_unit,units_per_purchase,selling_unit,cost_price,selling_price,stock,image_path)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [input.name, category.rows[0].id, input.subcategory, input.purchaseUnit, input.unitsPerPurchase, input.sellingUnit, input.costPrice, input.sellingPrice, input.stock, req.file ? `/uploads/${req.file.filename}` : null]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid product data.", details: error.issues });
    next(error);
  }
});

router.patch("/:id", authorize("admin"), upload.single("image"), async (req, res, next) => {
  try {
    validateImageSignature(req.file);
    const input = productSchema.partial().parse(req.body);
    const existing = req.file ? await pool.query("SELECT image_path FROM products WHERE id=$1 AND active=TRUE", [req.params.id]) : null;
    const fields = [];
    const values = [];
    let index = 1;
    for (const [key, column] of Object.entries({
      name: "name", subcategory: "subcategory", purchaseUnit: "purchase_unit", unitsPerPurchase: "units_per_purchase",
      sellingUnit: "selling_unit", costPrice: "cost_price", sellingPrice: "selling_price", stock: "stock"
    })) {
      if (input[key] !== undefined) { fields.push(`${column}=$${index++}`); values.push(input[key]); }
    }
    if (input.category !== undefined) {
      const category = await pool.query("INSERT INTO categories(name) VALUES ($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id", [input.category]);
      fields.push(`category_id=$${index++}`); values.push(category.rows[0].id);
    }
    if (req.file) { fields.push(`image_path=$${index++}`); values.push(`/uploads/${req.file.filename}`); }
    if (!fields.length) return res.status(400).json({ error: "No changes supplied." });
    fields.push(`updated_at=NOW()`); values.push(req.params.id);
    const result = await pool.query(`UPDATE products SET ${fields.join(",")} WHERE id=$${index} AND active=TRUE RETURNING *`, values);
    if (!result.rows.length) return res.status(404).json({ error: "Product not found." });
    if (req.file && existing?.rows[0]?.image_path && existing.rows[0].image_path !== result.rows[0].image_path) {
      removeStoredImage(existing.rows[0].image_path);
    }
    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid product data.", details: error.issues });
    next(error);
  }
});

router.delete("/:id", authorize("admin"), async (req, res, next) => {
  try {
    const inUse = await pool.query("SELECT 1 FROM purchases WHERE product_id=$1 UNION SELECT 1 FROM sales WHERE product_id=$1 LIMIT 1", [req.params.id]);
    if (inUse.rows.length) {
      await pool.query("UPDATE products SET active=FALSE,updated_at=NOW() WHERE id=$1", [req.params.id]);
    } else {
      const image = await pool.query("SELECT image_path FROM products WHERE id=$1", [req.params.id]);
      await pool.query("DELETE FROM products WHERE id=$1", [req.params.id]);
      if (image.rows[0]?.image_path) removeStoredImage(image.rows[0].image_path);
    }
    res.status(204).end();
  } catch (error) { next(error); }
});

export default router;
