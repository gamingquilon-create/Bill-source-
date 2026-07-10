import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { Customer, Product, Invoice, InvoiceItem } from '../types';
import { Plus, Trash2, ArrowLeft, Save, Printer } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { generateInvoicePDF } from '../lib/pdf';

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry"
];

export default function CreateInvoice() {
  const navigate = useNavigate();
  const customers = useLiveQuery(() => db.customers.toArray()) || [];
  const products = useLiveQuery(() => db.products.toArray()) || [];
  const loading = customers === undefined || products === undefined;
  const [saving, setSaving] = useState(false);

  // Invoice State
  const [invoiceType, setInvoiceType] = useState<'b2b' | 'b2c'>('b2c');
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [stateOfSupply, setStateOfSupply] = useState('Maharashtra'); // Default to business state
  
  const [items, setItems] = useState<InvoiceItem[]>([]);
  
  // Calculate Totals
  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const totalCgst = items.reduce((sum, item) => sum + item.cgst, 0);
  const totalSgst = items.reduce((sum, item) => sum + item.sgst, 0);
  const totalIgst = items.reduce((sum, item) => sum + item.igst, 0);
  const totalAmount = subtotal + totalCgst + totalSgst + totalIgst;

  const handleCustomerChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;
    setCustomerId(selectedId);
    
    if (selectedId) {
      const customer = customers.find(c => c.id === selectedId);
      if (customer) {
        setCustomerName(customer.name);
        setCustomerGstin(customer.gstin || '');
        setStateOfSupply(customer.state || 'Maharashtra');
        setInvoiceType(customer.gstin ? 'b2b' : 'b2c');
        
        // Recalculate existing items based on new state of supply
        const newItems = items.map(item => calculateItemGST(item, customer.state || 'Maharashtra'));
        setItems(newItems);
      }
    } else {
      setCustomerName('');
      setCustomerGstin('');
    }
  };

  const calculateItemGST = (item: InvoiceItem, supplyState: string): InvoiceItem => {
    const businessState = 'Maharashtra'; // Hardcoded for demo
    const isInterState = supplyState !== businessState;
    const baseTotal = item.price * item.quantity;
    const gstAmount = (baseTotal * item.gstRate) / 100;
    
    if (isInterState) {
      return { ...item, cgst: 0, sgst: 0, igst: gstAmount, total: baseTotal + gstAmount };
    } else {
      const halfGst = gstAmount / 2;
      return { ...item, cgst: halfGst, sgst: halfGst, igst: 0, total: baseTotal + gstAmount };
    }
  };

  const handleAddItem = () => {
    const newItem: InvoiceItem = {
      productId: '',
      name: '',
      quantity: 1,
      price: 0,
      gstRate: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      total: 0
    };
    setItems([...items, newItem]);
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items];
    const item = { ...newItems[index] };
    
    if (field === 'productId') {
      const product = products.find(p => p.id === value);
      if (product) {
        item.productId = product.id;
        item.name = product.name;
        item.price = product.salesPrice;
        item.gstRate = product.gstRate;
      }
    } else {
      (item as any)[field] = value;
    }
    
    // Recalculate GST
    newItems[index] = calculateItemGST(item, stateOfSupply);
    setItems(newItems);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (items.length === 0) return alert("Add at least one item.");
    
    setSaving(true);
    try {
      const invoiceNumber = `INV-${new Date().getTime().toString().slice(-6)}`;
      
      const newInvoice: Invoice = {
        id: uuidv4(),
        invoiceNumber,
        date: Date.now(),
        customerId,
        customerName: customerName || 'Cash Sale',
        customerGstin,
        items,
        subtotal,
        totalCgst,
        totalSgst,
        totalIgst,
        totalAmount,
        status: 'paid', // Default to paid for now
        type: invoiceType,
        stateOfSupply,
        createdAt: Date.now()
      };
      
      await db.invoices.add(newInvoice);
      
      // Update stock
      for (const item of items) {
        if (item.productId) {
          const product = products.find(p => p.id === item.productId);
          if (product) {
            await db.products.update(product.id, { stock: product.stock - item.quantity });
          }
        }
      }
      
      // Generate the PDF
      generateInvoicePDF(newInvoice);
      
      navigate('/invoices');
    } catch (error) {
      console.error("Error saving invoice:", error);
      alert("Failed to save invoice.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex h-full items-center justify-center"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button onClick={() => navigate(-1)} className="p-2 bg-white border border-gray-200 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-50 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Create Invoice</h1>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={handleSave} 
            disabled={saving || items.length === 0}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50"
          >
            {saving ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Save & Generate</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Details */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-4">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Billing Details</h2>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Select Customer</label>
            <select 
              value={customerId} 
              onChange={handleCustomerChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              <option value="">Cash Sale (Walk-in)</option>
              {customers.map(c => (
                <option key={c.id} value={c.id}>{c.name} {c.gstin ? '(B2B)' : '(B2C)'}</option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Customer Name</label>
            <input 
              type="text" 
              value={customerName} 
              onChange={e => setCustomerName(e.target.value)}
              placeholder="Enter name"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" 
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">GSTIN (Optional)</label>
            <input 
              type="text" 
              value={customerGstin} 
              onChange={e => {
                setCustomerGstin(e.target.value.toUpperCase());
                setInvoiceType(e.target.value ? 'b2b' : 'b2c');
              }}
              placeholder="27ABCDE1234F1Z5"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono uppercase" 
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">State of Supply</label>
            <select 
              value={stateOfSupply} 
              onChange={e => {
                setStateOfSupply(e.target.value);
                setItems(items.map(item => calculateItemGST(item, e.target.value)));
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
            >
              {INDIAN_STATES.map(state => (
                <option key={state} value={state}>
                  {state} {state === 'Maharashtra' ? '(Local)' : '(Interstate)'}
                </option>
              ))}
            </select>
          </div>
          
          <div className="pt-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 uppercase tracking-wider">
              {invoiceType} Invoice
            </span>
            <span className="ml-2 text-xs text-gray-500">
              ({stateOfSupply === 'Maharashtra' ? 'CGST + SGST' : 'IGST'})
            </span>
          </div>
        </div>

        {/* Invoice Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
              <h2 className="text-lg font-bold text-gray-900">Items</h2>
              <button 
                onClick={handleAddItem}
                className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center space-x-1"
              >
                <Plus className="w-4 h-4" />
                <span>Add Item</span>
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 font-semibold text-gray-900 w-1/3">Product</th>
                    <th className="px-4 py-3 font-semibold text-gray-900 w-16">Qty</th>
                    <th className="px-4 py-3 font-semibold text-gray-900 w-24">Rate (₹)</th>
                    <th className="px-4 py-3 font-semibold text-gray-900 w-16">GST %</th>
                    <th className="px-4 py-3 font-semibold text-gray-900 text-right">Amount</th>
                    <th className="px-4 py-3 font-semibold text-gray-900 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                        No items added. Click "Add Item" to start billing.
                      </td>
                    </tr>
                  ) : (
                    items.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50/50">
                        <td className="px-4 py-2">
                          <select
                            value={item.productId}
                            onChange={(e) => handleItemChange(index, 'productId', e.target.value)}
                            className="w-full px-2 py-1.5 border border-transparent hover:border-gray-300 focus:border-blue-500 rounded text-sm bg-transparent"
                          >
                            <option value="">Select product...</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name} (Stock: {p.stock})</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                            className="w-full px-2 py-1.5 border border-transparent hover:border-gray-300 focus:border-blue-500 rounded text-sm bg-transparent"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.price}
                            onChange={(e) => handleItemChange(index, 'price', Number(e.target.value))}
                            className="w-full px-2 py-1.5 border border-transparent hover:border-gray-300 focus:border-blue-500 rounded text-sm bg-transparent"
                          />
                        </td>
                        <td className="px-4 py-2">
                          <select
                            value={item.gstRate}
                            onChange={(e) => handleItemChange(index, 'gstRate', Number(e.target.value))}
                            className="w-full px-2 py-1.5 border border-transparent hover:border-gray-300 focus:border-blue-500 rounded text-sm bg-transparent"
                          >
                            <option value="0">0%</option>
                            <option value="5">5%</option>
                            <option value="12">12%</option>
                            <option value="18">18%</option>
                            <option value="28">28%</option>
                          </select>
                        </td>
                        <td className="px-4 py-2 text-right font-medium text-gray-900">
                          ₹{item.total.toFixed(2)}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <button onClick={() => handleRemoveItem(index)} className="text-gray-400 hover:text-red-500 p-1">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
          
          {/* Summary Details */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex justify-end">
            <div className="w-full sm:w-1/2 lg:w-2/3 xl:w-1/2 space-y-3 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal (Taxable Value)</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              
              {stateOfSupply === 'Maharashtra' ? (
                <>
                  <div className="flex justify-between text-gray-600">
                    <span>CGST</span>
                    <span>₹{totalCgst.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>SGST</span>
                    <span>₹{totalSgst.toFixed(2)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between text-gray-600">
                  <span>IGST</span>
                  <span>₹{totalIgst.toFixed(2)}</span>
                </div>
              )}
              
              <div className="pt-3 border-t border-gray-200 flex justify-between font-bold text-lg text-gray-900">
                <span>Total Amount</span>
                <span>₹{totalAmount.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
