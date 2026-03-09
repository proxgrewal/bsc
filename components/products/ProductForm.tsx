"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProduct, updateProduct } from "@/lib/actions/products";
import { useToast } from "@/components/ui/Toast";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import BarcodeList from "@/components/barcode/BarcodeList";

interface BarcodeData {
  id?: string;
  barcode: string;
  quantity: number;
  label: string;
}

interface ProductFormProps {
  product?: {
    id: string;
    name: string;
    sku: string;
    category: string;
    description: string;
    barcodes: { id: string; barcode: string; quantity: number; label: string }[];
  };
}

export default function ProductForm({ product }: ProductFormProps) {
  const router = useRouter();
  const { toast } = useToast();
  const isEditing = !!product;

  const [name, setName] = useState(product?.name ?? "");
  const [sku, setSku] = useState(product?.sku ?? "");
  const [category, setCategory] = useState(product?.category ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [barcodes, setBarcodes] = useState<BarcodeData[]>(
    product?.barcodes ?? []
  );
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = "Product name is required";
    if (!sku.trim()) errs.sku = "SKU is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      if (isEditing) {
        await updateProduct(product.id, {
          name: name.trim(),
          sku: sku.trim(),
          category: category.trim(),
          description: description.trim(),
        });
        toast("Product updated");
      } else {
        await createProduct({
          name: name.trim(),
          sku: sku.trim(),
          category: category.trim(),
          description: description.trim(),
          barcodes: barcodes.map((b) => ({
            barcode: b.barcode,
            quantity: b.quantity,
            label: b.label,
          })),
        });
        toast("Product created");
      }
      router.push("/products");
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Something went wrong";
      if (message.includes("Unique constraint") && message.includes("sku")) {
        setErrors({ sku: "This SKU already exists" });
      } else if (
        message.includes("Unique constraint") &&
        message.includes("barcode")
      ) {
        toast("A barcode value already exists in another product", "error");
      } else {
        toast(message, "error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="px-4 py-4 space-y-4 max-w-2xl mx-auto">
      <Input
        id="name"
        label="Product Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="e.g., Widget Assembly Kit"
        required
        error={errors.name}
      />
      <Input
        id="sku"
        label="SKU"
        value={sku}
        onChange={(e) => setSku(e.target.value)}
        placeholder="e.g., WAK-001"
        required
        error={errors.sku}
      />
      <Input
        id="category"
        label="Category"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        placeholder="e.g., Electronics, Hardware"
      />
      <div className="space-y-1">
        <label
          htmlFor="description"
          className="block text-sm font-medium text-gray-700"
        >
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional product description..."
          rows={3}
          className="block w-full px-3 py-3 rounded-lg border border-gray-300 text-base focus:outline-none focus:ring-1 focus:border-blue-500 focus:ring-blue-500 placeholder:text-gray-400 resize-none"
        />
      </div>

      <div className="border-t border-gray-200 pt-4">
        <BarcodeList
          productId={product?.id}
          barcodes={barcodes}
          onChange={setBarcodes}
          isNewProduct={!isEditing}
        />
      </div>

      <div className="pt-2">
        <Button type="submit" fullWidth size="lg" loading={loading}>
          {isEditing ? "Save Changes" : "Create Product"}
        </Button>
      </div>
    </form>
  );
}
