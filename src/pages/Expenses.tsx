import React from 'react';
import { CreditCard } from 'lucide-react';

export default function Expenses() {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center">
      <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
        <CreditCard className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Expense Tracking</h2>
      <p className="text-gray-500 max-w-md">Log daily business expenses to calculate accurate net profit margins on your dashboard.</p>
    </div>
  );
}
