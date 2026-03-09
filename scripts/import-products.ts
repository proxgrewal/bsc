import "dotenv/config";
import { readFileSync } from "fs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  const csv = readFileSync("/Users/proxgrewal/Desktop/products.csv", "utf-8");
  const lines = csv.split("\n").filter((l) => l.trim());

  // Skip header
  const dataLines = lines.slice(1);

  console.log(`Found ${dataLines.length} products to import...`);

  let imported = 0;
  let skipped = 0;

  for (const line of dataLines) {
    // Parse CSV - handle commas inside fields
    const parts = parseCSVLine(line);
    const internalRef = parts[0]?.trim();
    const name = parts[2]?.trim();

    if (!internalRef || !name) {
      skipped++;
      continue;
    }

    // Use Internal Reference as SKU
    const sku = internalRef;

    try {
      await prisma.product.upsert({
        where: { sku },
        update: { name },
        create: {
          name,
          sku,
          category: "",
          description: "",
        },
      });
      imported++;
    } catch (err) {
      console.error(`Failed to import SKU=${sku}, name=${name}:`, err);
      skipped++;
    }
  }

  console.log(`Done! Imported: ${imported}, Skipped: ${skipped}`);
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
