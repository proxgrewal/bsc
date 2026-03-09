/**
 * Import products from CSV into Supabase
 *
 * Usage:
 *   npx tsx scripts/import-csv-to-supabase.ts
 *
 * Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY env vars (reads from .env)
 */

import { readFileSync } from "fs";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";

config(); // Load .env

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// --- Read CSV ---
const csv = readFileSync("/Users/proxgrewal/Desktop/products.csv", "utf-8");
const lines = csv.split("\n").filter((l) => l.trim());
const header = lines[0];
console.log("Header:", header);

// Columns: Internal Reference (0), External ID (1), name (2), ...
const rows = lines.slice(1);
console.log(`Found ${rows.length} rows to import`);

const BATCH_SIZE = 500;

async function importProducts() {
  let imported = 0;
  let skipped = 0;

  // Check for existing SKUs to avoid duplicates
  const { data: existing } = await supabase.from("products").select("sku");
  const existingSkus = new Set((existing ?? []).map((r) => r.sku));
  console.log(`Existing products in Supabase: ${existingSkus.size}`);

  // Collect new products
  const newProducts: { sku: string; name: string }[] = [];

  for (const row of rows) {
    // Parse CSV (handle commas inside quoted fields)
    const cols: string[] = [];
    let current = "";
    let inQuotes = false;
    for (const ch of row) {
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        cols.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cols.push(current.trim());

    const sku = cols[0]; // Internal Reference
    const name = cols[2]; // name

    if (!sku || !name) {
      skipped++;
      continue;
    }

    if (existingSkus.has(sku)) {
      skipped++;
      continue;
    }

    newProducts.push({ sku, name });
  }

  console.log(
    `New products to import: ${newProducts.length}, Skipping: ${skipped}`
  );

  // Insert in batches
  for (let i = 0; i < newProducts.length; i += BATCH_SIZE) {
    const chunk = newProducts.slice(i, i + BATCH_SIZE);
    const { error } = await supabase.from("products").insert(
      chunk.map((p) => ({
        name: p.name,
        sku: p.sku,
        category: "",
        description: "",
      }))
    );

    if (error) {
      console.error(`Batch error at offset ${i}:`, error.message);
      continue;
    }

    imported += chunk.length;
    console.log(`  Imported ${imported} / ${newProducts.length}`);
  }

  console.log(`\nDone! Imported: ${imported}, Skipped: ${skipped}`);
}

importProducts().catch(console.error);
