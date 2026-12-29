import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();
router.use(authenticate);

router.get("/summary", async (req, res, next) => {
  const query = z.object({ from: z.string().date().optional(), to: z.string().date().optional() }).safeParse(req.query);
  if (!query.success) return res.status(400).json({ error: "Invalid report date range.", details: query.error.issues });
  const conditions = [];
  const values = [];
  if (query.data.from) { values.push(query.data.from); conditions.push(`sale_date >= $${values.length}`); }
  if (query.data.to) { values.push(query.data.to); conditions.push(`sale_date <= $${values.length}`); }
  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  try {
    const [sales, stock] = await Promise.all([
      pool.query(`SELECT COALESCE(SUM(total),0) revenue,COALESCE(SUM(cost),0) cost,COALESCE(SUM(profit),0) profit,COALESCE(SUM(quantity),0) quantity FROM sales ${where}`, values),
      pool.query(`SELECT COALESCE(SUM(stock*cost_price),0) stock_value,COALESCE(SUM(stock*(selling_price-cost_price)),0) expected_profit FROM products WHERE active=TRUE`)
    ]);
    res.json({ ...sales.rows[0], ...stock.rows[0] });
  } catch (error) { next(error); }
});

router.get("/product-profitability", async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT pr.name,COALESCE(SUM(sa.quantity),0) quantity,COALESCE(SUM(sa.total),0) sales,
             COALESCE(SUM(sa.cost),0) cost,COALESCE(SUM(sa.profit),0) profit
      FROM products pr LEFT JOIN sales sa ON sa.product_id=pr.id
      WHERE pr.active=TRUE GROUP BY pr.id,pr.name ORDER BY sales DESC`);
    res.json(result.rows);
  } catch (error) { next(error); }
});

export default router;
