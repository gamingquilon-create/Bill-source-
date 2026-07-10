import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { Invoice } from '../types';
import { Plus, Search, FileText, Printer, FileDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { generateInvoicePDF } from '../lib/pdf';

export default function Invoices() {
  const invoices = useLiveQuery(() => db.invoices.orderBy('createdAt').reverse().toArray()) || [];
  const loading = invoices === undefined;
  
  const [searchTerm, setSearchTerm] = useState('');

  const filteredInvoices = invoices.filter(i => 
    i.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) || 
    i.customerName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Invoices</h1>
        
        <div className="flex w-full sm:w-auto items-center space-x-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search invoices..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
          </div>
          <Link 
            to="/invoices/new"
            className="flex-shrink-0 bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center space-x-2 hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create Invoice</span>
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 font-semibold text-gray-900">Invoice No</th>
                <th className="px-6 py-3 font-semibold text-gray-900">Date</th>
                <th className="px-6 py-3 font-semibold text-gray-900">Customer</th>
                <th className="px-6 py-3 font-semibold text-gray-900">Type</th>
                <th className="px-6 py-3 font-semibold text-gray-900 text-right">Amount (₹)</th>
                <th className="px-6 py-3 font-semibold text-gray-900 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    <div className="flex justify-center"><div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>
                  </td>
                </tr>
              ) : filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    <div className="flex flex-col items-center">
                      <FileText className="w-12 h-12 text-gray-300 mb-2" />
                      <p>No invoices found.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map(invoice => (
                  <tr key={invoice.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{invoice.invoiceNumber}</td>
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(invoice.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-gray-900 font-medium">{invoice.customerName}</div>
                      {invoice.customerGstin && <div className="text-xs text-gray-500">{invoice.customerGstin}</div>}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium uppercase tracking-wider ${invoice.type === 'b2b' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                        {invoice.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-gray-900">
                      ₹{invoice.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-center space-x-3">
                      <button 
                        onClick={() => generateInvoicePDF(invoice)}
                        className="text-blue-600 hover:text-blue-800 transition-colors inline-flex items-center space-x-1"
                        title="Download PDF"
                      >
                        <FileDown className="w-4 h-4" />
                        <span className="text-xs font-medium">PDF</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
