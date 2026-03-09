"use server";

import { supabase } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import type { Product, ProductBarcode } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface DbProduct {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface DbBarcode {
  id: string;
  product_id: string;
  barcode: string;
  quantity: number;
  label: string;
  created_at: string;
}

function toProduct(row: DbProduct, barcodes: DbBarcode[]): Product {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    category: row.category ?? "",
    description: row.description ?? "",
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
    barcodes: barcodes.map(toBarcode),
  };
}

function toBarcode(row: DbBarcode): ProductBarcode {
  return {
    id: row.id,
    productId: row.product_id,
    barcode: row.barcode,
    quantity: row.quantity,
    label: row.label ?? "",
    createdAt: new Date(row.created_at),
  };
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code: string }).code === "23505"
  );
}

// ---------------------------------------------------------------------------
// Read
// ---------------------------------------------------------------------------

export async function getProducts(search?: string, category?: string) {
  // Use embedded select to join barcodes server-side (avoids large .in() queries)
  let query = supabase
    .from("products")
    .select("*, barcodes(*)")
    .order("updated_at", { ascending: false });

  if (category) {
    query = query.eq("category", category);
  }

  if (search) {
    query = query.or(
      `name.ilike.%${search}%,sku.ilike.%${search}%`
    );
  }

  const { data: products, error } = await query;
  if (error) throw new Error(error.message);
  if (!products || products.length === 0) {
    // If searching, also check barcode matches
    if (search) {
      return getProductsByBarcode(search, category);
    }
    return [];
  }

  let result = products.map(
    (p: DbProduct & { barcodes: DbBarcode[] }) =>
      toProduct(p, (p.barcodes ?? []).sort(
        (a: DbBarcode, b: DbBarcode) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ))
  );

  // If searching, also include products matched by barcode
  if (search) {
    const existingIds = new Set(result.map((p: Product) => p.id));
    const barcodeMatches = await getProductsByBarcode(search, category);
    for (const p of barcodeMatches) {
      if (!existingIds.has(p.id)) result.push(p);
    }
    result.sort(
      (a: Product, b: Product) =>
        b.updatedAt.getTime() - a.updatedAt.getTime()
    );
  }

  if (search && category) {
    result = result.filter((p: Product) => p.category === category);
  }

  return result;
}

/** Helper: find products by barcode match */
async function getProductsByBarcode(
  search: string,
  category?: string
): Promise<Product[]> {
  const { data: bcMatches } = await supabase
    .from("barcodes")
    .select("product_id")
    .ilike("barcode", `%${search}%`);

  if (!bcMatches || bcMatches.length === 0) return [];

  const productIds = [
    ...new Set(bcMatches.map((b: { product_id: string }) => b.product_id)),
  ];

  const { data: products } = await supabase
    .from("products")
    .select("*, barcodes(*)")
    .in("id", productIds);

  if (!products) return [];

  let result = products.map(
    (p: DbProduct & { barcodes: DbBarcode[] }) =>
      toProduct(p, (p.barcodes ?? []).sort(
        (a: DbBarcode, b: DbBarcode) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ))
  );

  if (category) {
    result = result.filter((p: Product) => p.category === category);
  }

  return result;
}

export async function getProduct(id: string) {
  const { data: product, error } = await supabase
    .from("products")
    .select("*, barcodes(*)")
    .eq("id", id)
    .single();
  if (error || !product) return null;

  const p = product as DbProduct & { barcodes: DbBarcode[] };
  return toProduct(
    p,
    (p.barcodes ?? []).sort(
      (a, b) =>
        new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )
  );
}

export async function getCategories() {
  const { data, error } = await supabase
    .from("products")
    .select("category")
    .neq("category", "")
    .order("category");
  if (error) throw new Error(error.message);

  return [...new Set((data ?? []).map((r: { category: string }) => r.category))];
}

export async function searchProducts(query: string) {
  if (!query.trim()) return [];
  const q = `%${query}%`;

  // Search by name or SKU (with embedded barcodes)
  const { data: products } = await supabase
    .from("products")
    .select("*, barcodes(*)")
    .or(`name.ilike.${q},sku.ilike.${q}`)
    .limit(10);

  // Search by barcode
  const { data: bcMatches } = await supabase
    .from("barcodes")
    .select("product_id")
    .ilike("barcode", q)
    .limit(10);

  const matchedIds = new Set<string>();
  for (const p of products ?? []) matchedIds.add((p as DbProduct).id);
  const extraIds = (bcMatches ?? [])
    .map((b: { product_id: string }) => b.product_id)
    .filter((id: string) => !matchedIds.has(id));

  type DbProductWithBarcodes = DbProduct & { barcodes: DbBarcode[] };
  let allProducts = [...(products ?? [])] as DbProductWithBarcodes[];

  if (extraIds.length > 0) {
    const { data: extraProducts } = await supabase
      .from("products")
      .select("*, barcodes(*)")
      .in("id", extraIds);
    if (extraProducts)
      allProducts.push(...(extraProducts as DbProductWithBarcodes[]));
  }

  return allProducts.slice(0, 10).map((p) =>
    toProduct(
      p,
      (p.barcodes ?? []).sort(
        (a: DbBarcode, b: DbBarcode) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      )
    )
  );
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------

export async function createProduct(data: {
  name: string;
  sku: string;
  category: string;
  description: string;
  barcodes: { barcode: string; quantity: number; label: string }[];
}) {
  // Insert product
  const { data: product, error } = await supabase
    .from("products")
    .insert({
      name: data.name,
      sku: data.sku,
      category: data.category,
      description: data.description,
    })
    .select("id")
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      throw new Error("Unique constraint failed on sku");
    }
    throw new Error(error.message);
  }

  // Insert barcodes
  if (data.barcodes.length > 0) {
    const { error: bcError } = await supabase.from("barcodes").insert(
      data.barcodes.map((bc) => ({
        product_id: product.id,
        barcode: bc.barcode,
        quantity: bc.quantity,
        label: bc.label,
      }))
    );
    if (bcError) {
      if (isUniqueViolation(bcError)) {
        // Rollback: delete the product we just created
        await supabase.from("products").delete().eq("id", product.id);
        throw new Error("Unique constraint failed on barcode");
      }
      throw new Error(bcError.message);
    }
  }

  revalidatePath("/products");
  return { id: product.id };
}

// ---------------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------------

export async function updateProduct(
  id: string,
  data: {
    name: string;
    sku: string;
    category: string;
    description: string;
  }
) {
  const { error } = await supabase
    .from("products")
    .update({
      name: data.name,
      sku: data.sku,
      category: data.category,
      description: data.description,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    if (isUniqueViolation(error)) {
      throw new Error("Unique constraint failed on sku");
    }
    throw new Error(error.message);
  }

  revalidatePath("/products");
  revalidatePath(`/products/${id}`);
}

// ---------------------------------------------------------------------------
// Delete
// ---------------------------------------------------------------------------

export async function deleteProduct(id: string) {
  // CASCADE handles barcode deletion automatically
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath("/products");
}

// ---------------------------------------------------------------------------
// Barcodes
// ---------------------------------------------------------------------------

export async function addBarcode(
  productId: string,
  data: { barcode: string; quantity: number; label: string }
) {
  const { data: row, error } = await supabase
    .from("barcodes")
    .insert({
      product_id: productId,
      barcode: data.barcode,
      quantity: data.quantity,
      label: data.label,
    })
    .select("id, barcode")
    .single();

  if (error) {
    if (isUniqueViolation(error)) {
      throw new Error("Unique constraint failed on barcode");
    }
    throw new Error(error.message);
  }

  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  return { id: row.id, barcode: row.barcode };
}

export async function updateBarcode(
  barcodeId: string,
  data: { barcode: string; quantity: number; label: string }
) {
  const { error } = await supabase
    .from("barcodes")
    .update({
      barcode: data.barcode,
      quantity: data.quantity,
      label: data.label,
    })
    .eq("id", barcodeId);

  if (error) {
    if (isUniqueViolation(error)) {
      throw new Error("Unique constraint failed on barcode");
    }
    throw new Error(error.message);
  }

  revalidatePath("/products");
}

export async function removeBarcode(barcodeId: string) {
  // Get productId before deleting for revalidation
  const { data: bc } = await supabase
    .from("barcodes")
    .select("product_id")
    .eq("id", barcodeId)
    .single();

  const { error } = await supabase
    .from("barcodes")
    .delete()
    .eq("id", barcodeId);
  if (error) throw new Error(error.message);

  revalidatePath("/products");
  if (bc) revalidatePath(`/products/${bc.product_id}`);
}
