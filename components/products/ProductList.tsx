import ProductCard from "./ProductCard";

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  barcodes: { id: string }[];
}

interface ProductListProps {
  products: Product[];
}

export default function ProductList({ products }: ProductListProps) {
  if (products.length === 0) {
    return (
      <div className="text-center py-12 px-4">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="w-12 h-12 text-gray-300 mx-auto"
        >
          <path d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
        </svg>
        <h3 className="mt-3 text-sm font-medium text-gray-900">
          No products yet
        </h3>
        <p className="mt-1 text-sm text-gray-500">
          Add your first product to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 px-4">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          id={product.id}
          name={product.name}
          sku={product.sku}
          category={product.category}
          barcodeCount={product.barcodes.length}
        />
      ))}
    </div>
  );
}
