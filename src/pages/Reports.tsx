import React from 'react';
import { BarChart3 } from 'lucide-react';

export default function Reports() {
  return (
    <div className="flex flex-col items-center justify-center h-[60vh] text-center">
      <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
        <BarChart3 className="w-8 h-8" />
      </div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">GST Reports</h2>
      <p className="text-gray-500 max-w-md">Auto-generate GSTR-1, GSTR-2, and GSTR-3B summaries from your billing data for easy filing.</p>
    </div>
  );
}
