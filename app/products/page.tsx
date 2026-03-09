import { Suspense } from "react";
import { getProducts } from "@/lib/actions/products";
import PageHeader from "@/components/layout/PageHeader";
import ProductList from "@/components/products/ProductList";
import SearchBar from "@/components/products/SearchBar";
import ProductsPageClient from "./ProductsPageClient";

interface Props {
  searchParams: Promise<{ q?: string; category?: string }>;
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  const products = await getProducts(params.q, params.category);
  // Extract categories from fetched products to avoid a second full scan
  const categories = [
    ...new Set(
      products
        .map((p) => p.category)
        .filter((c) => c && c.trim() !== "")
    ),
  ].sort();

  return (
    <div>
      <PageHeader
        title="Products"
        action={{ label: "+ Add", href: "/products/new" }}
      >
        <ProductsPageClient />
      </PageHeader>
      <div className="py-4 space-y-4">
        <Suspense>
          <SearchBar categories={categories} />
        </Suspense>
        <ProductList products={products} />
      </div>
    </div>
  );
}
