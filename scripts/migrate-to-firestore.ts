/**
 * One-time migration: SQLite (via Prisma) → Firestore
 *
 * Prerequisites:
 *   1. Set DATABASE_URL in .env pointing to your SQLite file
 *   2. Set GOOGLE_APPLICATION_CREDENTIALS to your Firebase service account key path
 *   3. Prisma packages must still be installed (run BEFORE removing them)
 *
 * Usage:
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account-key.json npx tsx scripts/migrate-to-firestore.ts
 */

import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../generated/prisma/client.js";
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// --- Source: SQLite via Prisma ---
const adapter = new PrismaBetterSqlite3({ url: "file:./prisma/dev.db" });
const prisma = new PrismaClient({ adapter });

// --- Destination: Firestore ---
initializeApp({ credential: applicationDefault() });
const db = getFirestore();

const BATCH_LIMIT = 500;

async function migrate() {
  const products = await prisma.product.findMany({
    include: { barcodes: true },
  });

  console.log(`Found ${products.length} products to migrate...`);

  // Collect all write operations
  const ops: Array<{
    ref: FirebaseFirestore.DocumentReference;
    data: Record<string, unknown>;
  }> = [];

  for (const product of products) {
    const productRef = db.collection("products").doc();

    ops.push({
      ref: productRef,
      data: {
        name: product.name,
        sku: product.sku,
        category: product.category,
        description: product.description,
        createdAt: product.createdAt,
        updatedAt: product.updatedAt,
      },
    });

    for (const bc of product.barcodes) {
      ops.push({
        ref: db.collection("barcodes").doc(bc.barcode),
        data: {
          productId: productRef.id,
          quantity: bc.quantity,
          label: bc.label,
          createdAt: bc.createdAt,
        },
      });
    }
  }

  console.log(`Total documents to write: ${ops.length}`);

  // Write in batches of 500
  let written = 0;
  for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
    const chunk = ops.slice(i, i + BATCH_LIMIT);
    const batch = db.batch();
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    await batch.commit();
    written += chunk.length;
    console.log(`  Written ${written} / ${ops.length} documents`);
  }

  const barcodeCount = products.reduce((sum, p) => sum + p.barcodes.length, 0);
  console.log(`\nMigration complete!`);
  console.log(`  Products: ${products.length}`);
  console.log(`  Barcodes: ${barcodeCount}`);
  console.log(`  Total documents: ${ops.length}`);
}

migrate()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
