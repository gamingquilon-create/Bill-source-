export type Role = 'admin' | 'staff';

export interface User {
  id: string;
  email: string;
  role: Role;
  name: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  gstin: string;
  address: string;
  state: string;
  createdAt: number;
}

export interface Supplier {
  id: string;
  name: string;
  email: string;
  phone: string;
  gstin: string;
  address: string;
  state: string;
  createdAt: number;
}

export interface Product {
  id: string;
  name: string;
  barcode: string;
  hsn: string;
  unit: string;
  purchasePrice: number;
  salesPrice: number;
  gstRate: number; // e.g. 5, 12, 18, 28
  stock: number;
  lowStockAlert: number;
  createdAt: number;
}

export interface InvoiceItem {
  productId: string;
  name: string;
  quantity: number;
  price: number; // Base price
  gstRate: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number; // Including GST
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: number;
  customerId: string;
  customerName: string;
  customerGstin: string;
  items: InvoiceItem[];
  subtotal: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalAmount: number;
  status: 'paid' | 'unpaid' | 'partial';
  type: 'b2b' | 'b2c';
  stateOfSupply: string;
  createdAt: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string;
  date: number;
  supplierId: string;
  supplierName: string;
  items: InvoiceItem[];
  subtotal: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalAmount: number;
  status: 'paid' | 'unpaid' | 'partial';
  createdAt: number;
}

export interface Expense {
  id: string;
  date: number;
  category: string;
  amount: number;
  description: string;
  createdAt: number;
}
