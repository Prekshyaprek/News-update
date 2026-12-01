import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-40 flex items-center gap-2 rounded-md border border-[#92400E]/40 bg-[#FEF3C7] dark:bg-[#292012] px-3.5 py-2 text-xs font-medium text-[#78350F] dark:text-[#FCD34D] shadow-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Reading cached edition &amp; saved vault</span>
    </div>
  );
}
