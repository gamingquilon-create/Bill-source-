import Dexie, { Table } from 'dexie';
import { Customer, Product, Invoice, Expense, Purchase, Supplier } from '../types';

export class BharatBillDB extends Dexie {
  customers!: Table<Customer, string>;
  products!: Table<Product, string>;
  invoices!: Table<Invoice, string>;
  expenses!: Table<Expense, string>;
  purchases!: Table<Purchase, string>;
  suppliers!: Table<Supplier, string>;

  constructor() {
    super('BharatBillDB');
    this.version(1).stores({
      customers: 'id, name, gstin, phone',
      products: 'id, name, barcode, hsn',
      invoices: 'id, invoiceNumber, date, customerId, customerName, createdAt',
      expenses: 'id, date, category',
      purchases: 'id, purchaseNumber, date, supplierId',
      suppliers: 'id, name, gstin'
    });
  }
}

export const db = new BharatBillDB();
