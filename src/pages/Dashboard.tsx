import React, { useEffect, useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { Invoice, Product, Expense } from '../types';
import { 
  IndianRupee, 
  TrendingUp, 
  PackageSearch, 
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Upload
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Legend
} from 'recharts';

export default function Dashboard() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const invoices = useLiveQuery(() => db.invoices.orderBy('createdAt').reverse().limit(10).toArray()) || [];
  const allProducts = useLiveQuery(() => db.products.toArray()) || [];
  const loading = invoices === undefined || allProducts === undefined;

  const recentInvoices = invoices;
  const lowStockProducts = allProducts.filter(p => p.stock <= p.lowStockAlert);

  const stats = React.useMemo(() => {
    const totalSales = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
    const totalExpenses = 45000; // Mock expenses
    return {
      totalSales,
      totalExpenses,
      profit: totalSales - totalExpenses,
      salesGrowth: 15.2
    };
  }, [invoices]);

  const [salesData, setSalesData] = useState<any[]>([]);

  useEffect(() => {
    // Mock sales data for chart
    setSalesData([
      { name: 'Mon', sales: 4000, profit: 2400 },
      { name: 'Tue', sales: 3000, profit: 1398 },
      { name: 'Wed', sales: 2000, profit: 9800 },
      { name: 'Thu', sales: 2780, profit: 3908 },
      { name: 'Fri', sales: 1890, profit: 4800 },
      { name: 'Sat', sales: 2390, profit: 3800 },
      { name: 'Sun', sales: 3490, profit: 4300 },
    ]);
  }, []);

  const handleBackup = async () => {
    try {
      const customers = await db.customers.toArray();
      const products = await db.products.toArray();
      const invoices = await db.invoices.toArray();
      const expenses = await db.expenses.toArray();
      const purchases = await db.purchases.toArray();
      const suppliers = await db.suppliers.toArray();

      const data = {
        version: 1,
        timestamp: new Date().toISOString(),
        customers,
        products,
        invoices,
        expenses,
        purchases,
        suppliers
      };

      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bharatbill_backup_${new Date().getTime()}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Backup failed:', error);
      alert('Failed to generate backup.');
    }
  };

  const handleRestore = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const content = e.target?.result as string;
        const data = JSON.parse(content);
        
        if (!data.version) throw new Error('Invalid backup file');

        if (window.confirm('Warning: This will replace all your current data. Are you sure you want to restore?')) {
          await db.transaction('rw', [db.customers, db.products, db.invoices, db.expenses, db.purchases, db.suppliers], async () => {
            await db.customers.clear();
            await db.products.clear();
            await db.invoices.clear();
            await db.expenses.clear();
            await db.purchases.clear();
            await db.suppliers.clear();

            if (data.customers?.length) await db.customers.bulkAdd(data.customers);
            if (data.products?.length) await db.products.bulkAdd(data.products);
            if (data.invoices?.length) await db.invoices.bulkAdd(data.invoices);
            if (data.expenses?.length) await db.expenses.bulkAdd(data.expenses);
            if (data.purchases?.length) await db.purchases.bulkAdd(data.purchases);
            if (data.suppliers?.length) await db.suppliers.bulkAdd(data.suppliers);
          });
          alert('Data restored successfully!');
          window.location.reload();
        }
      } catch (error) {
        console.error('Restore failed:', error);
        alert('Failed to restore data. Please check if the file is valid.');
      }
      // Reset input
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center"><div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard overview</h1>
        <div className="flex gap-2">
          <input 
            type="file" 
            accept=".json" 
            ref={fileInputRef} 
            onChange={handleRestore} 
            className="hidden" 
          />
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            Restore
          </button>
          <button 
            onClick={handleBackup}
            className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Backup
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">Total Sales</p>
              <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalSales)}</h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
              <IndianRupee className="w-5 h-5 text-blue-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <ArrowUpRight className="w-4 h-4 text-emerald-500 mr-1" />
            <span className="text-emerald-500 font-medium">{stats.salesGrowth}%</span>
            <span className="text-gray-400 ml-2">vs last month</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">Net Profit</p>
              <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats.profit)}</h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <ArrowUpRight className="w-4 h-4 text-emerald-500 mr-1" />
            <span className="text-emerald-500 font-medium">8.2%</span>
            <span className="text-gray-400 ml-2">vs last month</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">Total Expenses</p>
              <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalExpenses)}</h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-orange-50 flex items-center justify-center">
              <IndianRupee className="w-5 h-5 text-orange-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <ArrowDownRight className="w-4 h-4 text-red-500 mr-1" />
            <span className="text-red-500 font-medium">3.1%</span>
            <span className="text-gray-400 ml-2">vs last month</span>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-gray-500 mb-1">Low Stock Items</p>
              <h3 className="text-2xl font-bold text-gray-900">{lowStockProducts.length}</h3>
            </div>
            <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
          </div>
          <div className="mt-4 flex items-center text-sm">
            <span className="text-red-500 font-medium">Requires action</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Charts */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="text-lg font-bold text-gray-900 mb-4 tracking-tight">Sales & Profit Overview</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} dx={-10} tickFormatter={(val) => `₹${val/1000}k`} />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <Tooltip 
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => [`₹${value}`, undefined]}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="sales" name="Sales" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" />
                <Area type="monotone" dataKey="profit" name="Profit" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900 tracking-tight">Low Stock Alerts</h2>
            <span className="bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full">{lowStockProducts.length}</span>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2">
            {lowStockProducts.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 space-y-2">
                <PackageSearch className="w-10 h-10 text-gray-300" />
                <p>All products are adequately stocked.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {lowStockProducts.map(product => (
                  <div key={product.id} className="flex items-center justify-between p-3 rounded-lg border border-red-100 bg-red-50/30">
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{product.name}</p>
                      <p className="text-xs text-gray-500">Barcode: {product.barcode}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-red-600">{product.stock} {product.unit}</p>
                      <p className="text-[10px] text-gray-500 uppercase font-semibold tracking-wider">in stock</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
