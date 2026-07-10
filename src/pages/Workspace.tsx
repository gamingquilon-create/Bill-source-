import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../lib/db';
import { initAuth, googleSignIn, getAccessToken, logout } from '../lib/googleAuth';
import { Cloud, Download, Upload, Users, Calendar as CalendarIcon, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { Customer, Invoice } from '../types';

export default function Workspace() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [user, setUser] = useState<any>(null);
  
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const customers = useLiveQuery(() => db.customers.toArray());
  const invoices = useLiveQuery(() => db.invoices.toArray());

  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setUser(user);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setMessage(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch (err) {
      console.error('Login failed:', err);
      setMessage({ type: 'error', text: 'Failed to connect Google Account.' });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
  };

  const syncContacts = async () => {
    setLoadingAction('contacts');
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('No access token');

      const res = await fetch('https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers,organizations', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      
      if (data.connections && data.connections.length > 0) {
        const newCustomers: Customer[] = [];
        for (const person of data.connections) {
          const name = person.names?.[0]?.displayName || 'Unknown';
          const email = person.emailAddresses?.[0]?.value || '';
          const phone = person.phoneNumbers?.[0]?.value || '';
          // Avoid duplicates
          const existing = customers?.find(c => c.name === name || (email && c.email === email));
          if (!existing && (name !== 'Unknown' || email || phone)) {
            newCustomers.push({
              id: Date.now().toString() + Math.random().toString(36).substr(2, 5),
              name,
              email,
              phone,
              gstin: '',
              address: '',
              state: 'Maharashtra',
              createdAt: Date.now()
            });
          }
        }
        
        if (newCustomers.length > 0) {
          await db.customers.bulkAdd(newCustomers);
          setMessage({ type: 'success', text: `Imported ${newCustomers.length} contacts successfully.` });
        } else {
          setMessage({ type: 'success', text: `No new contacts to import.` });
        }
      } else {
        setMessage({ type: 'success', text: `No contacts found.` });
      }
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to sync contacts.' });
    } finally {
      setLoadingAction(null);
    }
  };

  const backupToDrive = async () => {
    setLoadingAction('drive');
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('No access token');

      const customersData = await db.customers.toArray();
      const productsData = await db.products.toArray();
      const invoicesData = await db.invoices.toArray();
      const expensesData = await db.expenses.toArray();
      const purchasesData = await db.purchases.toArray();
      const suppliersData = await db.suppliers.toArray();

      const backupData = {
        version: 1,
        timestamp: new Date().toISOString(),
        customers: customersData,
        products: productsData,
        invoices: invoicesData,
        expenses: expensesData,
        purchases: purchasesData,
        suppliers: suppliersData
      };

      const fileContent = JSON.stringify(backupData);
      
      const metadata = {
        name: `BharatBill_Backup_${new Date().toISOString().slice(0,10)}.json`,
        mimeType: 'application/json'
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', new Blob([fileContent], { type: 'application/json' }));

      const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form
      });

      if (!res.ok) throw new Error('Failed to upload');
      
      setMessage({ type: 'success', text: 'Backup uploaded to Google Drive successfully.' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to backup to Google Drive.' });
    } finally {
      setLoadingAction(null);
    }
  };

  const syncReminders = async () => {
    setLoadingAction('calendar');
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('No access token');
      
      if (!invoices) return;
      const unpaidInvoices = invoices.filter(inv => inv.status !== 'paid');
      
      if (unpaidInvoices.length === 0) {
        setMessage({ type: 'success', text: 'No unpaid invoices to sync.' });
        return;
      }
      
      let count = 0;
      for (const inv of unpaidInvoices) {
        // Schedule reminder for tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(10, 0, 0, 0);
        
        const event = {
          summary: `Payment Due: ${inv.invoiceNumber}`,
          description: `Collect payment of Rs. ${inv.totalAmount} from ${inv.customerName}.`,
          start: {
            dateTime: tomorrow.toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
          },
          end: {
            dateTime: new Date(tomorrow.getTime() + 60 * 60 * 1000).toISOString(),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone
          }
        };

        await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(event)
        });
        count++;
      }
      
      setMessage({ type: 'success', text: `Added ${count} reminders to Google Calendar.` });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to sync calendar reminders.' });
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Workspace Integrations</h1>
          <p className="text-sm text-gray-500 mt-1">Connect with Google services to enhance your billing experience.</p>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-lg flex items-center space-x-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="font-medium text-sm">{message.text}</span>
        </div>
      )}

      {needsAuth ? (
        <div className="bg-white p-8 rounded-xl border border-gray-200 shadow-sm text-center">
          <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Cloud className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Connect Google Workspace</h2>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Sign in with your Google account to backup data to Drive, import contacts, and sync calendar reminders.
          </p>
          <button 
            onClick={handleLogin}
            disabled={isLoggingIn}
            className="inline-flex items-center justify-center space-x-3 bg-white border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 transition-colors shadow-sm font-medium disabled:opacity-50"
          >
            {isLoggingIn ? (
              <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
            ) : (
              <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-5 h-5">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                <path fill="none" d="M0 0h48v48H0z"></path>
              </svg>
            )}
            <span>Sign in with Google</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center overflow-hidden">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <Cloud className="w-6 h-6 text-blue-600" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">{user?.displayName || 'Connected'}</h3>
                <p className="text-sm text-gray-500">{user?.email}</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="text-sm font-medium text-red-600 hover:text-red-700 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-colors"
            >
              Disconnect
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-green-100 text-green-600 rounded-lg flex items-center justify-center">
                  <Cloud className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">Drive Backup</h3>
                  <p className="text-xs text-gray-500">Google Drive</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                Securely backup your entire local database (customers, products, invoices) to your Google Drive as a JSON file.
              </p>
              <button 
                onClick={backupToDrive}
                disabled={loadingAction !== null}
                className="w-full flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors font-medium text-sm disabled:opacity-50"
              >
                {loadingAction === 'drive' ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Backup to Drive</span>
              </button>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">Import Contacts</h3>
                  <p className="text-xs text-gray-500">Google People API</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                Import your Google contacts into BharatBill customers. Existing customers with the same name or email will be skipped.
              </p>
              <button 
                onClick={syncContacts}
                disabled={loadingAction !== null}
                className="w-full flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors font-medium text-sm disabled:opacity-50"
              >
                {loadingAction === 'contacts' ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Import Contacts</span>
              </button>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-lg flex items-center justify-center">
                  <CalendarIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">Payment Reminders</h3>
                  <p className="text-xs text-gray-500">Google Calendar</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                Create calendar events for tomorrow for all unpaid invoices to help you follow up on collections.
              </p>
              <button 
                onClick={syncReminders}
                disabled={loadingAction !== null}
                className="w-full flex items-center justify-center space-x-2 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg transition-colors font-medium text-sm disabled:opacity-50"
              >
                {loadingAction === 'calendar' ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <CalendarIcon className="w-4 h-4" />
                )}
                <span>Add Reminders</span>
              </button>
            </div>
            
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">Google Forms</h3>
                  <p className="text-xs text-gray-500">Forms API (Coming Soon)</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-6">
                Automatically import customer order forms from Google Forms to draft invoices in your software.
              </p>
              <button 
                disabled={true}
                className="w-full flex items-center justify-center space-x-2 bg-gray-100 text-gray-500 px-4 py-2 rounded-lg font-medium text-sm"
              >
                <FileText className="w-4 h-4" />
                <span>Feature in Development</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
