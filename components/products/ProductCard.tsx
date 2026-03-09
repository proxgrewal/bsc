import Link from "next/link";

interface ProductCardProps {
  id: string;
  name: string;
  sku: string;
  category: string;
  barcodeCount: number;
}

export default function ProductCard({
  id,
  name,
  sku,
  category,
  barcodeCount,
}: ProductCardProps) {
  return (
    <Link
      href={`/products/${id}`}
      className="block bg-white rounded-xl border border-gray-200 p-4 hover:border-gray-300 hover:shadow-sm active:bg-gray-50 transition-all"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-gray-900 truncate">{name}</h3>
          <p className="text-sm text-gray-500 mt-0.5">SKU: {sku}</p>
        </div>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m8.25 4.5 7.5 7.5-7.5 7.5"
          />
        </svg>
      </div>
      <div className="flex items-center gap-3 mt-3">
        {category && (
          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-xs font-medium">
            {category}
          </span>
        )}
        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 text-xs font-medium">
          {barcodeCount} barcode{barcodeCount !== 1 ? "s" : ""}
        </span>
      </div>
    </Link>
  );
}
