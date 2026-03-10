"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import NumberInput from "@/components/ui/NumberInput";
import Button from "@/components/ui/Button";
import BarcodeScanner from "./BarcodeScanner";

interface BarcodeData {
  barcode: string;
  quantity: number;
  label: string;
}

interface BarcodeFormProps {
  initialData?: BarcodeData;
  onSubmit: (data: BarcodeData) => void | Promise<void>;
  onCancel: () => void;
}

export default function BarcodeForm({
  initialData,
  onSubmit,
  onCancel,
}: BarcodeFormProps) {
  const [barcode, setBarcode] = useState(initialData?.barcode ?? "");
  const [quantity, setQuantity] = useState(initialData?.quantity ?? 1);
  const [label, setLabel] = useState(initialData?.label ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [scanOpen, setScanOpen] = useState(false);

  const handleSubmit = async () => {
    if (!barcode.trim()) {
      setError("Barcode value is required");
      return;
    }
    if (quantity < 1) {
      setError("Quantity must be at least 1");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await onSubmit({
        barcode: barcode.trim(),
        quantity,
        label: label.trim(),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="flex-1">
          <Input
            id="barcode-value"
            label="Barcode Value"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="e.g., 5901234123457"
            required
          />
        </div>
        <div className="pt-6">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="flex items-center justify-center w-12 h-12 rounded-lg border border-gray-300 bg-white text-gray-600 hover:bg-gray-50"
            title="Scan barcode"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="w-6 h-6"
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
        </div>
      </div>
      <NumberInput
        label="Units per Pack"
        value={quantity}
        onChange={setQuantity}
        min={1}
      />
      <Input
        id="barcode-label"
        label="Label (optional)"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder='e.g., "Single", "Box of 12", "Case"'
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-3 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel} fullWidth>
          Cancel
        </Button>
        <Button type="button" loading={loading} fullWidth onClick={handleSubmit}>
          {initialData ? "Update" : "Add"}
        </Button>
      </div>
      <BarcodeScanner
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        onScan={(value) => {
          setBarcode(value);
          setScanOpen(false);
        }}
      />
    </div>
  );
}
