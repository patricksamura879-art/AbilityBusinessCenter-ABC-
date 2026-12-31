import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const dryRun = process.argv.includes("--dry-run");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required.");

const pool = new pg.Pool({ connectionString: databaseUrl });
const migrationPath = path.resolve(process.cwd(), "migrations", "001_initial.sql");
const migrationSql = await fs.readFile(migrationPath, "utf8");
const checksum = crypto.createHash("sha256").update(migrationSql).digest("hex");

const requiredTables = ["users", "categories", "settings", "products", "purchases", "sales"];
const requiredColumns = {
  users: ["id", "name", "pin_hash", "role", "active", "created_at", "updated_at"],
  categories: ["id", "name", "created_at"],
  settings: ["key", "value"],
  products: ["id", "name", "category_id", "subcategory", "purchase_unit", "units_per_purchase", "selling_unit", "cost_price", "selling_price", "stock", "image_path", "active", "created_at", "updated_at"],
  purchases: ["id", "product_id", "quantity", "units_received", "unit_cost", "total_cost", "supplier", "purchase_date", "created_by", "created_at"],
  sales: ["id", "product_id", "quantity", "unit_price", "total", "cost", "profit", "sale_date", "created_by", "created_at"]
};
const expectedColumnMetadata = {
  users: {
    id: ["uuid", "NO", "gen_random_uuid()"], name: ["character varying", "NO", null],
    pin_hash: ["character varying", "NO", null], role: ["character varying", "NO", "'attendant'::character varying"],
    active: ["boolean", "NO", "true"], created_at: ["timestamp with time zone", "NO", "now()"],
    updated_at: ["timestamp with time zone", "NO", "now()"]
  },
  categories: {
    id: ["uuid", "NO", "gen_random_uuid()"], name: ["character varying", "NO", null],
    created_at: ["timestamp with time zone", "NO", "now()"]
  },
  settings: { key: ["character varying", "NO", null], value: ["text", "NO", null] },
  products: {
    id: ["uuid", "NO", "gen_random_uuid()"], name: ["character varying", "NO", null],
    category_id: ["uuid", "YES", null], subcategory: ["character varying", "YES", null],
    purchase_unit: ["character varying", "NO", null], units_per_purchase: ["integer", "NO", null],
    selling_unit: ["character varying", "NO", null], cost_price: ["numeric", "NO", null],
    selling_price: ["numeric", "NO", null], stock: ["integer", "NO", null],
    image_path: ["text", "YES", null], active: ["boolean", "NO", "true"],
    created_at: ["timestamp with time zone", "NO", "now()"], updated_at: ["timestamp with time zone", "NO", "now()"]
  },
  purchases: {
    id: ["uuid", "NO", "gen_random_uuid()"], product_id: ["uuid", "NO", null],
    quantity: ["integer", "NO", null], units_received: ["integer", "NO", null],
    unit_cost: ["numeric", "NO", null], total_cost: ["numeric", "NO", null],
    supplier: ["character varying", "YES", null], purchase_date: ["date", "NO", null],
    created_by: ["uuid", "YES", null], created_at: ["timestamp with time zone", "NO", "now()"]
  },
  sales: {
    id: ["uuid", "NO", "gen_random_uuid()"], product_id: ["uuid", "NO", null],
    quantity: ["integer", "NO", null], unit_price: ["numeric", "NO", null],
    total: ["numeric", "NO", null], cost: ["numeric", "NO", null], profit: ["numeric", "NO", null],
    sale_date: ["date", "NO", null], created_by: ["uuid", "YES", null],
    created_at: ["timestamp with time zone", "NO", "now()"]
  }
};

try {
  const tableResult = await pool.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE'"
  );
  const tables = new Set(tableResult.rows.map((row) => row.table_name));
  for (const table of requiredTables) {
    if (!tables.has(table)) throw new Error(`Missing required table: ${table}`);
  }
  const columnResult = await pool.query(
    "SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public'"
  );
  const columns = new Map();
  for (const row of columnResult.rows) {
    if (!columns.has(row.table_name)) columns.set(row.table_name, new Set());
    columns.get(row.table_name).add(row.column_name);
    const expected = expectedColumnMetadata[row.table_name]?.[row.column_name];
    if (expected && (row.data_type !== expected[0] || row.is_nullable !== expected[1] ||
      (row.column_default || null) !== expected[2])) {
      throw new Error(`Schema mismatch for ${row.table_name}.${row.column_name}.`);
    }
  }
  for (const [table, required] of Object.entries(requiredColumns)) {
    for (const column of required) {
      if (!columns.get(table)?.has(column)) throw new Error(`Missing required column ${table}.${column}`);
    }
    const primaryResult = await pool.query(
      "SELECT conrelid::regclass::text AS table_name,conname FROM pg_constraint WHERE contype='p' AND connamespace='public'::regnamespace"
    );
    const primaryNames = new Set(primaryResult.rows.map((row) => `${row.table_name}:${row.conname}`));
    for (const table of requiredTables) {
      if (!primaryNames.has(`${table}:${table}_pkey`)) throw new Error(`Missing primary key ${table}_pkey.`);
    }
    const fkResult = await pool.query(
      "SELECT conrelid::regclass::text AS table_name,conname FROM pg_constraint WHERE contype='f' AND connamespace='public'::regnamespace"
    );
    const fkNames = new Set(fkResult.rows.map((row) => `${row.table_name}:${row.conname}`));
    for (const name of ["products:products_category_id_fkey", "purchases:purchases_product_id_fkey",
      "purchases:purchases_created_by_fkey", "sales:sales_product_id_fkey", "sales:sales_created_by_fkey"]) {
      if (!fkNames.has(name)) throw new Error(`Missing foreign key ${name}.`);
    }
    const indexResult = await pool.query(
      "SELECT tablename,indexname FROM pg_indexes WHERE schemaname='public'"
    );
    const indexNames = new Set(indexResult.rows.map((row) => `${row.tablename}:${row.indexname}`));
    for (const name of ["categories:categories_name_key", "products:products_name_key",
      "products:idx_products_category", "purchases:idx_purchases_product", "purchases:idx_purchases_date",
      "sales:idx_sales_product", "sales:idx_sales_date"]) {
      if (!indexNames.has(name)) throw new Error(`Missing index ${name}.`);
    }
  }
  const migrationTable = await pool.query(
    "SELECT to_regclass('public.schema_migrations') AS exists"
  );
  if (migrationTable.rows[0]?.exists) {
    const existing = await pool.query(
      "SELECT version,checksum FROM schema_migrations WHERE version='001_initial.sql'"
    );
    if (existing.rows.length && existing.rows[0].checksum !== checksum) {
      throw new Error("Existing migration 001 checksum does not match.");
    }
  }
  console.log(`Schema compatibility check passed. Migration 001 checksum: ${checksum}`);
  if (dryRun) {
    console.log("Dry run complete. No migration history was changed.");
  } else {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(255) PRIMARY KEY,
        checksum VARCHAR(64) NOT NULL DEFAULT '',
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const current = await pool.query(
      "SELECT checksum FROM schema_migrations WHERE version='001_initial.sql'"
    );
    if (current.rows.length && current.rows[0].checksum !== checksum) {
      throw new Error("Existing migration 001 checksum does not match.");
    }
    if (!current.rows.length) {
      await pool.query(
        "INSERT INTO schema_migrations(version,checksum) VALUES ($1,$2)",
        ["001_initial.sql", checksum]
      );
    }
    console.log("Existing database baselined as migration 001. No schema or records were changed.");
  }
} finally {
  await pool.end();
}
