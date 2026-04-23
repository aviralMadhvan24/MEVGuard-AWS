import React from 'react';

const AlertsList = ({ alerts }) => {
  const displayAlerts = [...alerts].reverse().slice(0, 10);

  return (
    <div className="bg-gray-800 p-6 rounded-xl shadow-2xl w-full h-[500px] flex flex-col border border-gray-700/50">
      <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2 border-b border-gray-700 pb-4">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-orange-400"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
        Latest Alerts Feed
      </h3>
      
      <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-transparent">
        {displayAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-2 opacity-50">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/></svg>
            <p className="text-sm font-medium">No valid alerts recorded yet.</p>
          </div>
        ) : (
          displayAlerts.map((alert, idx) => {
            const isHigh = alert.risk === 'HIGH';
            const isMedium = alert.risk === 'MEDIUM';
            
            return (
            <div 
              key={idx} 
              className={`p-4 rounded-lg flex justify-between items-center text-sm font-medium transition-all hover:-translate-y-0.5 hover:shadow-lg ${
                isHigh 
                  ? 'bg-red-950/40 text-red-200 border border-red-900/50 hover:border-red-500/50 hover:shadow-red-900/20' 
                  : isMedium
                  ? 'bg-orange-950/40 text-orange-200 border border-orange-900/50 hover:border-orange-500/50 hover:shadow-orange-900/20'
                  : 'bg-emerald-950/20 text-emerald-200 border border-emerald-900/40 hover:border-emerald-500/50 hover:shadow-emerald-900/20'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-md ${
                  isHigh ? 'bg-red-900/50 text-red-400' : isMedium ? 'bg-orange-900/50 text-orange-400' : 'bg-emerald-900/40 text-emerald-400'
                }`}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="12" y1="2" x2="12" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                  </svg>
                </div>
                <span className="text-lg font-bold tracking-tight">${Number(alert.amount_usd).toLocaleString()}</span>
              </div>
              
              <span className={`px-3 py-1 rounded-full text-xs uppercase tracking-wider font-bold flex items-center gap-2 ${
                isHigh ? 'bg-red-500/10 text-red-400 border border-red-500/20' : isMedium ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${
                  isHigh ? 'bg-red-500 animate-pulse' : isMedium ? 'bg-orange-500' : 'bg-emerald-500'
                }`}></span>
                {alert.risk}
              </span>
            </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AlertsList;
