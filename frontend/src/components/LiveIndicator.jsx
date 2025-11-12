import React from 'react';
import { useSocket } from '../contexts/SocketContext';
import { Radio } from 'lucide-react';

const LiveIndicator = () => {
  const { connected, authenticated } = useSocket();

  if (!connected) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
        <div className="w-2 h-2 rounded-full bg-slate-400" />
        <span className="text-xs font-medium">Offline</span>
      </div>
    );
  }

  if (connected && !authenticated) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400">
        <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" />
        <span className="text-xs font-medium">Connecting...</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400">
      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
      <span className="text-xs font-medium">Live</span>
      <Radio className="w-3 h-3" />
    </div>
  );
};

export default LiveIndicator;
