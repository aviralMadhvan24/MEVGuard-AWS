import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import AlertsList from './components/AlertsList';
import Graph from './components/Graph';
import { fetchAlerts } from './services/api';

function App() {
  const [alerts, setAlerts] = useState([]);
  const [graphData, setGraphData] = useState([]);

  const fetchData = async () => {
    try {
      const data = await fetchAlerts();
      
      // Filter out invalid records (missing amount_usd or risk)
      // AWS API might return data directly as array or wrapped in body
      let parsedData = [];
      if (Array.isArray(data)) {
        parsedData = data;
      } else if (data && data.body) {
        parsedData = typeof data.body === 'string' ? JSON.parse(data.body) : data.body;
      }

      const validData = parsedData.filter(item => item.amount_usd !== undefined && item.amount_usd !== null && item.risk);
      
      setAlerts(validData);

      // Process for graph counts
      const countHigh = validData.filter(item => item.risk === 'HIGH').length;
      const countMedium = validData.filter(item => item.risk === 'MEDIUM').length;
      
      const newPoint = {
        time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        high: countHigh,
        medium: countMedium
      };

      setGraphData(prevData => {
        const newData = [...prevData, newPoint];
        // Keep last 20 points
        if (newData.length > 20) {
          return newData.slice(newData.length - 20);
        }
        return newData;
      });

    } catch (e) {
      console.error("Failed to fetch or parse alerts", e);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchData();
    // Poll every 2 seconds
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex h-screen bg-[#0a0b0e] overflow-hidden text-white font-sans selection:bg-indigo-500/30">
      <Sidebar />
      
      <main className="flex-1 flex flex-col p-8 overflow-y-auto relative">
        <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-indigo-900/10 to-transparent pointer-events-none"></div>
        
        <header className="mb-8 flex justify-between items-end relative z-10 border-b border-gray-800/60 pb-6">
          <div>
            <h2 className="text-3xl font-black tracking-tight text-white mb-2 flex items-center gap-3">
              Dashboard Overview
              <span className="px-2 py-1 bg-indigo-500/10 text-indigo-400 text-xs rounded uppercase tracking-widest font-bold border border-indigo-500/20">Live</span>
            </h2>
            <p className="text-gray-400 font-medium">Real-time analysis of DeFi transactions and MEV security risks.</p>
          </div>
          <div className="bg-gray-800/50 backdrop-blur-md border border-gray-700/50 px-5 py-2.5 rounded-full flex items-center gap-3 shadow-lg shadow-black/20">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-sm font-bold text-emerald-400 tracking-wide">Polling API (2s)</span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 relative z-10">
          <div className="lg:col-span-2">
            <Graph data={graphData} />
          </div>
          <div>
            <AlertsList alerts={alerts} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
