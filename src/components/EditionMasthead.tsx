import {useEffect, useState} from 'react';
import {BookmarkCheck, Moon, RefreshCw, Sun} from 'lucide-react';
import type {NewsSection, SyncMeta} from '../types/news';
import {getDualDateInfo} from '../utils/bikramSambat';
import {PWAInstallButton} from './PWAInstallButton';

export interface BreakingWireItem {
  id: string;
  title: string;
  section: NewsSection;
  sourceName: string;
}

interface EditionMastheadProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  syncMeta: SyncMeta;
  isSyncing: boolean;
  onSyncNow: () => void;
  savedCount: number;
  onOpenStudyDesk: () => void;
  breakingItems: BreakingWireItem[];
  onSelectBreaking: (id: string) => void;
}

export function EditionMasthead({
  darkMode,
  onToggleDarkMode,
  isSyncing,
  onSyncNow,
  savedCount,
  onOpenStudyDesk,
  breakingItems,
  onSelectBreaking,
}: EditionMastheadProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const dualDate = getDualDateInfo(now);

  return (
    <section
      aria-label="Date, Time and Breaking News Wire"
      className="border-b border-[#E5E3DD] dark:border-[#2A2825] bg-[#FFFFFF] dark:bg-[#171614]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 lg:px-10 py-3">
        {/* Clean Date & Time Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] text-[#18181B] dark:text-[#F4F1EA]">
            <span className="font-bold text-[#C8102E] dark:text-[#F87171]">
              {dualDate.bsFormattedNe} ({dualDate.weekdayNe})
            </span>
            <span aria-hidden="true" className="text-[#A1A1AA] dark:text-[#71717A]">
              ·
            </span>
            <span className="font-medium text-[#3F3F46] dark:text-[#D4D4D8]">
              {dualDate.adFormatted}
            </span>
            <span aria-hidden="true" className="text-[#A1A1AA] dark:text-[#71717A]">
              ·
            </span>
            <span className="font-tabular text-[#52525B] dark:text-[#A1A1AA]">
              {dualDate.nstTimeFormatted}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-md border border-[#E4E4E7] dark:border-[#302D29] bg-[#FAFAFA] dark:bg-[#1F1D1A] text-[#18181B] dark:text-[#F4F1EA] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {isSyncing ? 'Refreshing' : 'Refresh'}
            </button>

            <button
              type="button"
              onClick={onOpenStudyDesk}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-md border border-[#E4E4E7] dark:border-[#302D29] bg-[#FAFAFA] dark:bg-[#1F1D1A] text-[#18181B] dark:text-[#F4F1EA] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-tabular">Saved ({savedCount})</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] text-xs font-medium rounded-md border border-[#E4E4E7] dark:border-[#302D29] bg-[#FAFAFA] dark:bg-[#1F1D1A] text-[#18181B] dark:text-[#F4F1EA] hover:border-[#C8102E] dark:hover:border-[#F87171] transition-colors whitespace-nowrap shrink-0"
            >
              {darkMode ? (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  Dark
                </>
              )}
            </button>

            <PWAInstallButton />
          </div>
        </div>

        {/* Breaking News Wire Ticker */}
        {breakingItems.length > 0 && (
          <div className="mt-2.5 pt-2.5 border-t border-[#F0EFEA] dark:border-[#262421] flex items-center gap-3 overflow-hidden">
            <span className="px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase bg-[#C8102E] text-white rounded-sm whitespace-nowrap shrink-0">
              Breaking
            </span>
            <div className="relative flex-1 overflow-hidden">
              <div className="ticker-track items-center gap-8">
                {[...breakingItems, ...breakingItems].map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => onSelectBreaking(item.id)}
                    className="inline-flex items-center gap-2 text-xs sm:text-[13px] text-[#27272A] dark:text-[#E4E4E7] hover:text-[#C8102E] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span className="font-semibold text-[#71717A] dark:text-[#A1A1AA]">
                      {item.section === 'nepal' ? 'नेपाल' : 'World'} · {item.sourceName}
                    </span>
                    <span className="font-medium">{item.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
