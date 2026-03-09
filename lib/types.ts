export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  barcodes: ProductBarcode[];
}

export interface ProductBarcode {
  id: string;
  productId: string;
  barcode: string;
  quantity: number;
  label: string;
  createdAt: Date;
}
