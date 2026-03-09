"use server";

import { supabase } from "@/lib/supabase";
import type { ProductBarcode } from "@/lib/types";

export async function lookupByBarcode(barcode: string) {
  if (!barcode.trim()) return null;

  // Find the barcode record
  const { data: bcRow, error: bcError } = await supabase
    .from("barcodes")
    .select("*")
    .eq("barcode", barcode)
    .single();

  if (bcError || !bcRow) return null;

  // Fetch the product
  const { data: product, error: pError } = await supabase
    .from("products")
    .select("*")
    .eq("id", bcRow.product_id)
    .single();

  if (pError || !product) return null;

  // Fetch all barcodes for this product
  const { data: allBarcodes } = await supabase
    .from("barcodes")
    .select("*")
    .eq("product_id", product.id)
    .order("created_at", { ascending: true });

  return {
    id: product.id,
    name: product.name as string,
    sku: product.sku as string,
    category: (product.category ?? "") as string,
    description: (product.description ?? "") as string,
    createdAt: new Date(product.created_at),
    updatedAt: new Date(product.updated_at),
    barcodes: (allBarcodes ?? []).map(
      (b): ProductBarcode => ({
        id: b.id,
        productId: b.product_id,
        barcode: b.barcode,
        quantity: b.quantity,
        label: b.label ?? "",
        createdAt: new Date(b.created_at),
      })
    ),
  };
}
