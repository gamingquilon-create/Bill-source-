import React, { useState } from 'react';
import { MessageSquare, TrendingUp, PackageSearch, ArrowRight, Bot } from 'lucide-react';
import { db } from '../lib/db';
import ReactMarkdown from 'react-markdown';

export default function AIAssistant() {
  const [activeTab, setActiveTab] = useState<'chat' | 'insights'>('chat');
  
  // Chat State
  const [messages, setMessages] = useState<{role: 'user' | 'ai', content: string}[]>([
    { role: 'ai', content: 'Hello! I am your BharatBill AI Assistant. How can I help you today with billing, GST, or software usage?' }
  ]);
  const [input, setInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Insights State
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightResult, setInsightResult] = useState<string | null>(null);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInput('');
    setChatLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMsg,
          context: 'You are an AI assistant for BharatBill, an Indian GST Billing & Accounting software. Help the user with GST rules, how to create invoices, manage stock, and grow their business. Keep answers concise and professional.'
        })
      });
      const data = await res.json();
      
      setMessages(prev => [...prev, { role: 'ai', content: data.text || 'Sorry, I encountered an error.' }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'ai', content: 'Connection error. Please try again later.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  const generateSalesAnalysis = async () => {
    setInsightsLoading(true);
    setInsightResult(null);
    try {
      const data = await db.invoices.orderBy('createdAt').reverse().limit(50).toArray();
      
      const res = await fetch('/api/ai/analyze-sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data })
      });
      const result = await res.json();
      setInsightResult(result.text);
    } catch (error) {
      console.error(error);
      setInsightResult('Failed to analyze sales.');
    } finally {
      setInsightsLoading(false);
    }
  };

  const generateStockPrediction = async () => {
    setInsightsLoading(true);
    setInsightResult(null);
    try {
      const products = await db.products.toArray();
      const recentSales = await db.invoices.orderBy('createdAt').reverse().limit(100).toArray();
      
      const res = await fetch('/api/ai/predict-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { products, recentSales } })
      });
      const result = await res.json();
      setInsightResult(result.text);
    } catch (error) {
      console.error(error);
      setInsightResult('Failed to predict stock.');
    } finally {
      setInsightsLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight flex items-center">
          <MessageSquare className="w-6 h-6 mr-2 text-blue-600" />
          BharatBill AI Assistant
        </h1>
        <div className="bg-white rounded-lg p-1 border border-gray-200 flex space-x-1">
          <button 
            onClick={() => setActiveTab('chat')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'chat' ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:text-gray-700'}`}
          >
            AI Chatbot
          </button>
          <button 
            onClick={() => setActiveTab('insights')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${activeTab === 'insights' ? 'bg-blue-50 text-blue-700' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Business Insights
          </button>
        </div>
      </div>

      <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
        {activeTab === 'chat' ? (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-gray-50/50">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white border border-gray-200 text-gray-800 rounded-bl-none shadow-sm'}`}>
                    {msg.role === 'ai' ? (
                      <div className="flex items-start space-x-2">
                        <Bot className="w-5 h-5 text-blue-500 mt-0.5 flex-shrink-0" />
                        <div className="markdown-body text-sm prose prose-blue max-w-none">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                    ) : (
                      <div className="text-sm">{msg.content}</div>
                    )}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none px-4 py-3 shadow-sm flex items-center space-x-2">
                    <Bot className="w-5 h-5 text-blue-500" />
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t border-gray-200 bg-white">
              <form onSubmit={handleSendMessage} className="flex space-x-3">
                <input 
                  type="text" 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about GST, features, or billing help..."
                  className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors"
                />
                <button 
                  type="submit"
                  disabled={chatLoading || !input.trim()}
                  className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center"
                >
                  Send
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-2xl border border-blue-100 flex flex-col items-start">
                <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white mb-4 shadow-sm">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Sales Report Analysis</h3>
                <p className="text-sm text-gray-600 mb-6">Get AI-powered insights on your recent sales patterns, top-selling items, and revenue growth.</p>
                <button 
                  onClick={generateSalesAnalysis}
                  disabled={insightsLoading}
                  className="mt-auto flex items-center space-x-2 text-blue-700 font-medium hover:text-blue-800 transition-colors bg-white px-4 py-2 rounded-lg shadow-sm w-full justify-center"
                >
                  <span>Generate Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-6 rounded-2xl border border-emerald-100 flex flex-col items-start">
                <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center text-white mb-4 shadow-sm">
                  <PackageSearch className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">Stock Prediction</h3>
                <p className="text-sm text-gray-600 mb-6">AI will predict which products will run out of stock soon based on your recent sales velocity.</p>
                <button 
                  onClick={generateStockPrediction}
                  disabled={insightsLoading}
                  className="mt-auto flex items-center space-x-2 text-emerald-700 font-medium hover:text-emerald-800 transition-colors bg-white px-4 py-2 rounded-lg shadow-sm w-full justify-center"
                >
                  <span>Predict Stock</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {insightsLoading && (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-gray-500 animate-pulse">Analyzing your business data...</p>
              </div>
            )}

            {insightResult && !insightsLoading && (
              <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                  <MessageSquare className="w-5 h-5 mr-2 text-blue-600" />
                  AI Insights & Recommendations
                </h3>
                <div className="markdown-body prose prose-blue max-w-none text-sm text-gray-700">
                  <ReactMarkdown>{insightResult}</ReactMarkdown>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
