"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { lookupByBarcode } from "@/lib/actions/barcode-lookup";
import { useToast } from "@/components/ui/Toast";
import BarcodeScanner from "@/components/barcode/BarcodeScanner";

export default function ProductsPageClient() {
  const router = useRouter();
  const { toast } = useToast();
  const [scanOpen, setScanOpen] = useState(false);

  const handleScan = useCallback(
    async (barcode: string) => {
      setScanOpen(false);
      const product = await lookupByBarcode(barcode);
      if (product) {
        router.push(`/products/${product.id}`);
      } else {
        toast(`No product found for barcode: ${barcode}`, "info");
        router.push(`/products/new?barcode=${encodeURIComponent(barcode)}`);
      }
    },
    [router, toast]
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setScanOpen(true)}
        className="flex items-center justify-center w-10 h-10 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        title="Scan barcode to find product"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          className="w-5 h-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z"
          />
        </svg>
      </button>
      <BarcodeScanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onScan={handleScan}
      />
    </>
  );
}
