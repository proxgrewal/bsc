"use server";

import { db } from "@/lib/firebase";
import type { ProductBarcode } from "@/lib/types";

export async function lookupByBarcode(barcode: string) {
  if (!barcode.trim()) return null;

  const barcodeDoc = await db.collection("barcodes").doc(barcode).get();
  if (!barcodeDoc.exists) return null;

  const productId = barcodeDoc.data()!.productId as string;
  const productDoc = await db.collection("products").doc(productId).get();
  if (!productDoc.exists) return null;

  const allBarcodes = await db
    .collection("barcodes")
    .where("productId", "==", productId)
    .get();

  const d = productDoc.data()!;
  return {
    id: productDoc.id,
    name: d.name as string,
    sku: d.sku as string,
    category: (d.category ?? "") as string,
    description: (d.description ?? "") as string,
    createdAt: d.createdAt?.toDate?.() ?? new Date(),
    updatedAt: d.updatedAt?.toDate?.() ?? new Date(),
    barcodes: allBarcodes.docs.map(
      (b): ProductBarcode => ({
        id: b.id,
        productId: b.data().productId,
        barcode: b.id,
        quantity: b.data().quantity,
        label: b.data().label ?? "",
        createdAt: b.data().createdAt?.toDate?.() ?? new Date(),
      })
    ),
  };
}
