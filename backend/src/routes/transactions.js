import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { authenticate } from "../middleware/auth.js";
import { calculateWeightedCost, calculateSale } from "../services/inventory.js";
import crypto from "node:crypto";

const router = Router();
router.use(authenticate);

router.get("/purchases", async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT pu.*, pr.name AS product_name FROM purchases pu
      JOIN products pr ON pr.id=pu.product_id ORDER BY pu.purchase_date DESC, pu.created_at DESC`);
    res.json(result.rows);
  } catch (error) { next(error); }
});

router.get("/sales", async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT sa.*, pr.name AS product_name FROM sales sa
      JOIN products pr ON pr.id=sa.product_id ORDER BY sa.sale_date DESC, sa.created_at DESC`);
    res.json(result.rows);
  } catch (error) { next(error); }
});

const newProductSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80),
  purchaseUnit: z.string().trim().min(1).max(60),
  unitsPerPurchase: z.coerce.number().int().positive(),
  sellingUnit: z.string().trim().min(1).max(60),
  sellingPrice: z.coerce.number().nonnegative()
});

const purchaseSchema = z.object({
  productId: z.string().uuid().optional(),
  newProduct: newProductSchema.optional(),
  quantity: z.coerce.number().int().positive(),
  unitCost: z.coerce.number().nonnegative(),
  supplier: z.string().trim().max(120).optional().default(""),
  date: z.string().date(),
  idempotencyKey: z.string().trim().min(1).max(255).optional()
}).refine((input) => Boolean(input.productId) !== Boolean(input.newProduct), {
  message: "Provide either productId or newProduct."
});

router.post("/purchases", async (req, res, next) => {
  const client = await pool.connect();
  let idempotent;
  try {
    const input = purchaseSchema.parse(req.body);
    await client.query("BEGIN");
    idempotent = await beginIdempotent(client, "purchase", input.idempotencyKey, input);
    if (idempotent.existing) {
      await client.query("ROLLBACK");
      return res.status(201).json(idempotent.response);
    }
    let p;
    if (input.newProduct) {
      const category = await client.query("INSERT INTO categories(name) VALUES ($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id", [input.newProduct.category]);
      const costPerSellingUnit = input.unitCost / input.newProduct.unitsPerPurchase;
      const created = await client.query(`
        INSERT INTO products(name,category_id,purchase_unit,units_per_purchase,selling_unit,cost_price,selling_price,stock)
        VALUES ($1,$2,$3,$4,$5,$6,$7,0)
        ON CONFLICT(name) DO UPDATE SET active=TRUE, updated_at=NOW()
        RETURNING *`,
        [input.newProduct.name, category.rows[0].id, input.newProduct.purchaseUnit, input.newProduct.unitsPerPurchase,
         input.newProduct.sellingUnit, costPerSellingUnit, input.newProduct.sellingPrice]);
      p = created.rows[0];
    } else {
      const product = await client.query("SELECT * FROM products WHERE id=$1 AND active=TRUE FOR UPDATE", [input.productId]);
      if (!product.rows.length) {
        await client.query("ROLLBACK");
        if (idempotent?.inserted) await clearPendingIdempotent(client, input.idempotencyKey);
        return res.status(404).json({ error: "Product not found." });
      }
      p = product.rows[0];
    }
    const units = input.quantity * p.units_per_purchase;
    const total = input.quantity * input.unitCost;
    const weightedCost = calculateWeightedCost(
      Number(p.stock),
      Number(p.cost_price),
      units,
      input.unitCost / p.units_per_purchase
    );
    await client.query("UPDATE products SET stock=stock+$1,cost_price=$2,updated_at=NOW() WHERE id=$3", [units, weightedCost, p.id]);
    const result = await client.query(`
      INSERT INTO purchases(product_id,quantity,units_received,unit_cost,total_cost,supplier,purchase_date,created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [p.id, input.quantity, units, input.unitCost, total, input.supplier, input.date, req.user.sub]);
    await storeIdempotentResponse(client, input.idempotencyKey, result.rows[0]);
    await client.query("COMMIT");
    res.status(201).json(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    if (idempotent?.inserted) await clearPendingIdempotent(client, req.body?.idempotencyKey);
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid purchase data.", details: error.issues });
    next(error);
  } finally { client.release(); }
});

const saleSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.coerce.number().int().positive(),
  unitPrice: z.coerce.number().nonnegative(),
  date: z.string().date(),
  idempotencyKey: z.string().trim().min(1).max(255).optional()
});

function requestHash(payload) {
  return crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

async function beginIdempotent(client, operation, key, payload) {
  if (!key) return { existing: false, inserted: false };
  const hash = requestHash(payload);
  const inserted = await client.query(`
    INSERT INTO idempotency_keys(idempotency_key,operation,request_hash)
    VALUES ($1,$2,$3) ON CONFLICT(idempotency_key) DO NOTHING RETURNING idempotency_key
  `, [key, operation, hash]);
  if (inserted.rows.length) return { existing: false, inserted: true };
  const existing = await client.query(
    "SELECT operation,request_hash,response_json FROM idempotency_keys WHERE idempotency_key=$1",
    [key]
  );
  const row = existing.rows[0];
  if (!row || row.operation !== operation || row.request_hash !== hash) {
    const error = new Error("Idempotency key was already used for a different request.");
    error.status = 409;
    throw error;
  }
  if (!row.response_json) {
    const error = new Error("The transaction is already being processed.");
    error.status = 409;
    throw error;
  }
  return { existing: true, inserted: false, response: row.response_json };
}

async function storeIdempotentResponse(client, key, response) {
  if (!key) return;
  await client.query(
    "UPDATE idempotency_keys SET response_json=$1,updated_at=NOW() WHERE idempotency_key=$2",
    [JSON.stringify(response), key]
  );
}

async function clearPendingIdempotent(client, key) {
  if (!key) return;
  await client.query(
    "DELETE FROM idempotency_keys WHERE idempotency_key=$1 AND response_json IS NULL",
    [key]
  );
}

router.post("/sales", async (req, res, next) => {
  const client = await pool.connect();
  let idempotent;
  try {
    const input = saleSchema.parse(req.body);
    await client.query("BEGIN");
    idempotent = await beginIdempotent(client, "sale", input.idempotencyKey, input);
    if (idempotent.existing) {
      await client.query("ROLLBACK");
      return res.status(201).json(idempotent.response);
    }
    const product = await client.query("SELECT * FROM products WHERE id=$1 AND active=TRUE FOR UPDATE", [input.productId]);
    if (!product.rows.length) {
      await client.query("ROLLBACK");
      if (idempotent?.inserted) await clearPendingIdempotent(client, input.idempotencyKey);
      return res.status(404).json({ error: "Product not found." });
    }
    const p = product.rows[0];
    if (input.quantity > p.stock) {
      await client.query("ROLLBACK");
      if (idempotent?.inserted) await clearPendingIdempotent(client, input.idempotencyKey);
      return res.status(409).json({ error: `Only ${p.stock} units available.` });
    }
    const { total, cost, profit } = calculateSale(
      Number(p.stock),
      input.quantity,
      input.unitPrice,
      Number(p.cost_price)
    );
    await client.query("UPDATE products SET stock=stock-$1,updated_at=NOW() WHERE id=$2", [input.quantity, p.id]);
    const result = await client.query(`
      INSERT INTO sales(product_id,quantity,unit_price,total,cost,profit,sale_date,created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [p.id, input.quantity, input.unitPrice, total, cost, profit, input.date, req.user.sub]);
    await storeIdempotentResponse(client, input.idempotencyKey, result.rows[0]);
    await client.query("COMMIT");
    res.status(201).json(result.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    if (idempotent?.inserted) await clearPendingIdempotent(client, req.body?.idempotencyKey);
    if (error instanceof z.ZodError) return res.status(400).json({ error: "Invalid sale data.", details: error.issues });
    next(error);
  } finally { client.release(); }
});

export default router;
