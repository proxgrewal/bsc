"use server";

import { db } from "@/lib/firebase";
import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import type { Product, ProductBarcode } from "@/lib/types";

function toBarcodeData(
  doc: FirebaseFirestore.QueryDocumentSnapshot
): ProductBarcode {
  const d = doc.data();
  return {
    id: doc.id,
    productId: d.productId,
    barcode: doc.id,
    quantity: d.quantity,
    label: d.label ?? "",
    createdAt: d.createdAt?.toDate?.() ?? new Date(),
  };
}

async function fetchBarcodesForProduct(
  productId: string
): Promise<ProductBarcode[]> {
  const snap = await db
    .collection("barcodes")
    .where("productId", "==", productId)
    .get();
  return snap.docs
    .map(toBarcodeData)
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

function toProduct(
  doc: FirebaseFirestore.DocumentSnapshot,
  barcodes: ProductBarcode[]
): Product {
  const d = doc.data()!;
  return {
    id: doc.id,
    name: d.name,
    sku: d.sku,
    category: d.category ?? "",
    description: d.description ?? "",
    createdAt: d.createdAt?.toDate?.() ?? new Date(),
    updatedAt: d.updatedAt?.toDate?.() ?? new Date(),
    barcodes,
  };
}

export async function getProducts(search?: string, category?: string) {
  // Fetch all products and all barcodes in 2 queries (avoids N+1)
  let query: FirebaseFirestore.Query = db.collection("products");
  if (category && !search) {
    query = query.where("category", "==", category);
  }
  query = query.orderBy("updatedAt", "desc");

  const [productsSnap, barcodesSnap] = await Promise.all([
    query.get(),
    db.collection("barcodes").get(),
  ]);

  // Index barcodes by productId
  const barcodesByProduct = new Map<string, ProductBarcode[]>();
  for (const doc of barcodesSnap.docs) {
    const d = doc.data();
    const pid = d.productId as string;
    if (!barcodesByProduct.has(pid)) barcodesByProduct.set(pid, []);
    barcodesByProduct.get(pid)!.push(toBarcodeData(doc));
  }

  let products = productsSnap.docs.map((doc) =>
    toProduct(doc, barcodesByProduct.get(doc.id) ?? [])
  );

  // In-memory search filtering
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcodes.some((b) => b.barcode.toLowerCase().includes(q))
    );
  }

  if (category && search) {
    products = products.filter((p) => p.category === category);
  }

  return products;
}

export async function getProduct(id: string) {
  const doc = await db.collection("products").doc(id).get();
  if (!doc.exists) return null;
  const barcodes = await fetchBarcodesForProduct(id);
  return toProduct(doc, barcodes);
}

export async function createProduct(data: {
  name: string;
  sku: string;
  category: string;
  description: string;
  barcodes: { barcode: string; quantity: number; label: string }[];
}) {
  // Check SKU uniqueness
  const existing = await db
    .collection("products")
    .where("sku", "==", data.sku)
    .limit(1)
    .get();
  if (!existing.empty) {
    throw new Error("Unique constraint failed on sku");
  }

  const now = FieldValue.serverTimestamp();
  const productRef = db.collection("products").doc();
  const batch = db.batch();

  batch.set(productRef, {
    name: data.name,
    sku: data.sku,
    category: data.category,
    description: data.description,
    createdAt: now,
    updatedAt: now,
  });

  for (const bc of data.barcodes) {
    const bcRef = db.collection("barcodes").doc(bc.barcode);
    batch.create(bcRef, {
      productId: productRef.id,
      quantity: bc.quantity,
      label: bc.label,
      createdAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (err: unknown) {
    const code = (err as { code?: number }).code;
    if (code === 6) {
      throw new Error("Unique constraint failed on barcode");
    }
    throw err;
  }

  revalidatePath("/products");
  return { id: productRef.id };
}

export async function updateProduct(
  id: string,
  data: {
    name: string;
    sku: string;
    category: string;
    description: string;
  }
) {
  // Check SKU uniqueness (exclude current product)
  const existing = await db
    .collection("products")
    .where("sku", "==", data.sku)
    .limit(1)
    .get();
  if (!existing.empty && existing.docs[0].id !== id) {
    throw new Error("Unique constraint failed on sku");
  }

  await db.collection("products").doc(id).update({
    name: data.name,
    sku: data.sku,
    category: data.category,
    description: data.description,
    updatedAt: FieldValue.serverTimestamp(),
  });

  revalidatePath("/products");
  revalidatePath(`/products/${id}`);
}

export async function deleteProduct(id: string) {
  // Manual cascade: delete all barcodes for this product
  const barcodes = await db
    .collection("barcodes")
    .where("productId", "==", id)
    .get();

  const batch = db.batch();
  for (const doc of barcodes.docs) {
    batch.delete(doc.ref);
  }
  batch.delete(db.collection("products").doc(id));
  await batch.commit();

  revalidatePath("/products");
}

export async function addBarcode(
  productId: string,
  data: { barcode: string; quantity: number; label: string }
) {
  const bcRef = db.collection("barcodes").doc(data.barcode);

  try {
    await bcRef.create({
      productId,
      quantity: data.quantity,
      label: data.label,
      createdAt: FieldValue.serverTimestamp(),
    });
  } catch (err: unknown) {
    const code = (err as { code?: number }).code;
    if (code === 6) {
      throw new Error("Unique constraint failed on barcode");
    }
    throw err;
  }

  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  return { id: data.barcode, barcode: data.barcode };
}

export async function updateBarcode(
  barcodeId: string,
  data: { barcode: string; quantity: number; label: string }
) {
  if (barcodeId === data.barcode) {
    // Barcode value unchanged — update in place
    await db.collection("barcodes").doc(barcodeId).update({
      quantity: data.quantity,
      label: data.label,
    });
  } else {
    // Barcode value changed — delete old, create new
    const oldDoc = await db.collection("barcodes").doc(barcodeId).get();
    if (!oldDoc.exists) throw new Error("Barcode not found");

    const batch = db.batch();
    batch.delete(oldDoc.ref);
    batch.create(db.collection("barcodes").doc(data.barcode), {
      productId: oldDoc.data()!.productId,
      quantity: data.quantity,
      label: data.label,
      createdAt: oldDoc.data()!.createdAt,
    });

    try {
      await batch.commit();
    } catch (err: unknown) {
      const code = (err as { code?: number }).code;
      if (code === 6) {
        throw new Error("Unique constraint failed on barcode");
      }
      throw err;
    }
  }

  revalidatePath("/products");
}

export async function removeBarcode(barcodeId: string) {
  const doc = await db.collection("barcodes").doc(barcodeId).get();
  const productId = doc.data()?.productId;
  await db.collection("barcodes").doc(barcodeId).delete();

  revalidatePath("/products");
  if (productId) revalidatePath(`/products/${productId}`);
}

export async function getCategories() {
  const snap = await db.collection("products").orderBy("category").get();
  const categories = [
    ...new Set(
      snap.docs
        .map((d) => d.data().category as string)
        .filter((c) => c && c.trim() !== "")
    ),
  ];
  return categories;
}

export async function searchProducts(query: string) {
  if (!query.trim()) return [];
  const q = query.toLowerCase();

  const [productsSnap, barcodesSnap] = await Promise.all([
    db.collection("products").get(),
    db.collection("barcodes").get(),
  ]);

  // Index barcodes by productId
  const barcodesByProduct = new Map<string, ProductBarcode[]>();
  for (const doc of barcodesSnap.docs) {
    const d = doc.data();
    const pid = d.productId as string;
    if (!barcodesByProduct.has(pid)) barcodesByProduct.set(pid, []);
    barcodesByProduct.get(pid)!.push(toBarcodeData(doc));
  }

  const results: Product[] = [];
  for (const doc of productsSnap.docs) {
    const barcodes = barcodesByProduct.get(doc.id) ?? [];
    const product = toProduct(doc, barcodes);
    if (
      product.name.toLowerCase().includes(q) ||
      product.sku.toLowerCase().includes(q) ||
      product.barcodes.some((b) => b.barcode.toLowerCase().includes(q))
    ) {
      results.push(product);
      if (results.length >= 10) break;
    }
  }
  return results;
}
