import { notFound } from "next/navigation";
import { getProduct } from "@/lib/actions/products";
import PageHeader from "@/components/layout/PageHeader";
import ProductForm from "@/components/products/ProductForm";
import DeleteProductButton from "./DeleteProductButton";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    notFound();
  }

  return (
    <div>
      <PageHeader title="Edit Product" backHref="/products">
        <DeleteProductButton productId={product.id} />
      </PageHeader>
      <ProductForm product={product} />
    </div>
  );
}
