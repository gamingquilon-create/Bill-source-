import React from 'react';
import { Users, Truck, ShoppingCart, CreditCard, BarChart3 } from 'lucide-react';

export default function Customers() {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center">
      <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
        <Users className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Customers Management</h2>
      <p className="text-gray-500 max-w-md">Easily manage your clients, view their billing history, and handle GST details. Add this feature to scale your CRM capabilities.</p>
    </div>
  );
}
