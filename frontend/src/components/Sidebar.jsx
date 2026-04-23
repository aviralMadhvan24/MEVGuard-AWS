import React from 'react';
import axios from 'axios';

const API = "https://t1wizi2qd6.execute-api.ap-south-1.amazonaws.com/default/send_tx"; // 👈 put your actual endpoint

const Sidebar = () => {

  const [isNormalRunning, setIsNormalRunning] = React.useState(false);
  const intervalRef = React.useRef(null);

const toggleNormal = () => {
  if (intervalRef.current) {
    clearInterval(intervalRef.current);
    intervalRef.current = null;
    setIsNormalRunning(false);
    return;
  }

  if (intervalRef.current) return;

  setIsNormalRunning(true);
  sendNormalTx();

  intervalRef.current = setInterval(sendNormalTx, 2000);
};

  const sendNormalTx = async () => {
    try {
      await axios.post(API, { type: "normal" });
    } catch (err) {
      console.error("Error sending normal transaction", err);
    }
  };

  const sendRisky = async () => {
    try {
      await axios.post(API, { type: "risky" });
      alert("Risky transaction sent");
    } catch (err) {
      alert("Error sending risky transaction");
      console.error(err);
    }
  };

  const sendReset = async () => {
    try {
      await axios.post(API, { type: "reset" });
      alert("Reset command sent. DynamoDB records should be deleted.");
    } catch (err) {
      alert("Error sending reset command");
      console.error(err);
    }
  };

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <div className="w-72 bg-[#12141a] h-screen p-6 flex flex-col shadow-[4px_0_24px_rgba(0,0,0,0.5)] border-r border-gray-800/80 z-10 relative">
      
      <div className="flex items-center gap-3 mb-10">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 flex items-center justify-center font-bold text-white shadow-lg text-xl">M</div>
        <h1 className="text-white text-2xl font-black">MEVGuard</h1>
      </div>

      <div className="space-y-4 flex-1">
        <h2 className="text-gray-400 text-xs font-bold uppercase mb-4">Simulation Controls</h2>

        <button 
          onClick={toggleNormal}
          className={`w-full px-5 py-4 rounded-xl flex items-center gap-3 transition-colors ${
            isNormalRunning 
              ? 'bg-emerald-900/30 hover:bg-emerald-800/40 text-emerald-300 border border-emerald-800/50'
              : 'bg-gray-800/50 hover:bg-gray-700 text-gray-200'
          }`}
        >
          <div className={`w-2.5 h-2.5 rounded-full ${isNormalRunning ? 'bg-emerald-500 animate-pulse' : 'bg-emerald-400'}`}></div>
          <span className="font-semibold">{isNormalRunning ? 'Stop Normal Traffic' : 'Start Normal Traffic'}</span>
        </button>

        <button 
          onClick={sendRisky}
          className="w-full px-5 py-4 bg-red-950/20 hover:bg-red-900 text-red-100 rounded-xl flex items-center gap-3"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
          <span className="font-semibold">Send Risky Transaction</span>
        </button>
        
        <div className="pt-4 mt-6 border-t border-gray-800/50">
          <button 
            onClick={sendReset}
            className="w-full px-5 py-3 bg-red-900/40 hover:bg-red-800/60 text-red-300 border border-red-800/50 rounded-xl flex items-center justify-center gap-2 text-sm uppercase tracking-wider font-bold transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
            Reset 
          </button>
        </div>
      </div>

      <div className="mt-auto pt-6 border-t border-gray-800/80 items-center justify-between flex">
        <p className="text-sm text-emerald-400 font-medium">System Live</p>
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
        </span>
      </div>

    </div>
  );
};

export default Sidebar;