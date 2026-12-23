import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-[65] flex items-center justify-center gap-2 rounded-xl border border-[#A855F7]/50 bg-[#0B152D]/95 px-3.5 py-2 text-xs font-medium text-white shadow-2xl backdrop-blur-md sm:left-auto sm:right-5 sm:w-auto">
      <WifiOff className="h-3.5 w-3.5 text-[#C084FC]" />
      <span>Offline — showing cached app shell</span>
    </div>
  );
};
