import React from 'react';
import { ShoppingCart } from 'lucide-react';

export default function Purchases() {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center">
      <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
        <ShoppingCart className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Purchase Entry</h2>
      <p className="text-gray-500 max-w-md">Record inward supplies, calculate input tax credit (ITC), and automatically update your stock levels.</p>
    </div>
  );
}
