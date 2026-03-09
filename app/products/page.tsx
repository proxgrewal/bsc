import { Suspense } from "react";
import { getProducts, getCategories } from "@/lib/actions/products";
import PageHeader from "@/components/layout/PageHeader";
import ProductList from "@/components/products/ProductList";
import SearchBar from "@/components/products/SearchBar";
import ProductsPageClient from "./ProductsPageClient";

interface Props {
  searchParams: Promise<{ q?: string; category?: string }>;
}

export default async function ProductsPage({ searchParams }: Props) {
  const params = await searchParams;
  const [products, categories] = await Promise.all([
    getProducts(params.q, params.category),
    getCategories(),
  ]);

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
