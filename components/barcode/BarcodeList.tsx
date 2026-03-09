"use client";

import { useState } from "react";
import {
  addBarcode,
  removeBarcode,
  updateBarcode,
} from "@/lib/actions/products";
import { useToast } from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import BarcodeForm from "./BarcodeForm";

interface BarcodeData {
  id?: string;
  barcode: string;
  quantity: number;
  label: string;
}

interface BarcodeListProps {
  productId?: string;
  barcodes: BarcodeData[];
  onChange: (barcodes: BarcodeData[]) => void;
  isNewProduct: boolean;
}

export default function BarcodeList({
  productId,
  barcodes,
  onChange,
  isNewProduct,
}: BarcodeListProps) {
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const handleAdd = async (data: BarcodeData) => {
    if (isNewProduct) {
      onChange([...barcodes, data]);
    } else if (productId) {
      try {
        await addBarcode(productId, data);
        toast("Barcode added");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Failed to add";
        if (msg.includes("Unique constraint")) {
          toast("This barcode already exists", "error");
          return;
        }
        toast(msg, "error");
        return;
      }
    }
    setShowForm(false);
  };

  const handleUpdate = async (index: number, data: BarcodeData) => {
    if (isNewProduct) {
      const updated = [...barcodes];
      updated[index] = data;
      onChange(updated);
    } else {
      const bc = barcodes[index];
      if (bc.id) {
        try {
          await updateBarcode(bc.id, data);
          toast("Barcode updated");
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Failed to update";
          toast(msg, "error");
          return;
        }
      }
    }
    setEditingIndex(null);
  };

  const handleDelete = async (index: number) => {
    if (isNewProduct) {
      onChange(barcodes.filter((_, i) => i !== index));
    } else {
      const bc = barcodes[index];
      if (bc.id) {
        try {
          await removeBarcode(bc.id);
          toast("Barcode removed");
        } catch (err) {
          toast("Failed to remove barcode", "error");
          return;
        }
      }
    }
    setDeleting(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Barcodes</h3>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setShowForm(true)}
        >
          + Add Barcode
        </Button>
      </div>

      {barcodes.length === 0 ? (
        <p className="text-sm text-gray-500 py-4 text-center">
          No barcodes added yet.
        </p>
      ) : (
        <div className="space-y-2">
          {barcodes.map((bc, i) => (
            <div
              key={bc.id ?? `new-${i}`}
              className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-mono font-medium text-gray-900 truncate">
                  {bc.barcode}
                </p>
                <p className="text-xs text-gray-500">
                  {bc.quantity} unit{bc.quantity !== 1 ? "s" : ""}/pack
                  {bc.label ? ` \u00b7 ${bc.label}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingIndex(i)}
                className="flex items-center justify-center w-9 h-9 rounded-lg text-gray-500 hover:bg-gray-200 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  className="w-4 h-4"
                >
                  <path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setDeleting(i)}
                className="flex items-center justify-center w-9 h-9 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  className="w-4 h-4"
                >
                  <path d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={showForm}
        onClose={() => setShowForm(false)}
        title="Add Barcode"
      >
        <BarcodeForm
          onSubmit={handleAdd}
          onCancel={() => setShowForm(false)}
        />
      </Modal>

      <Modal
        open={editingIndex !== null}
        onClose={() => setEditingIndex(null)}
        title="Edit Barcode"
      >
        {editingIndex !== null && (
          <BarcodeForm
            initialData={barcodes[editingIndex]}
            onSubmit={(data) => handleUpdate(editingIndex, data)}
            onCancel={() => setEditingIndex(null)}
          />
        )}
      </Modal>

      <Modal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete Barcode"
      >
        {deleting !== null && (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Remove barcode{" "}
              <span className="font-mono font-medium">
                {barcodes[deleting]?.barcode}
              </span>
              ? This cannot be undone.
            </p>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                onClick={() => setDeleting(null)}
                fullWidth
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={() => handleDelete(deleting)}
                fullWidth
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
