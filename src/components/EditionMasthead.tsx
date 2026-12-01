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
  syncMeta,
  isSyncing,
  onSyncNow,
  savedCount,
  onOpenStudyDesk,
  breakingItems,
  onSelectBreaking,
}: EditionMastheadProps) {
  const dualDate = getDualDateInfo(new Date());

  const lastSyncedLabel = syncMeta.lastSyncedAt
    ? new Date(syncMeta.lastSyncedAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})
    : 'Syncing';

  return (
    <section
      aria-label="Edition Date and Breaking News Wire"
      className="border-b border-[#E3DDD3] dark:border-[#2E2A26] bg-[#F4F1EA]/75 dark:bg-[#181614]"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 py-3.5">
        {/* Dual-Date Edition Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-[13px] text-[#1C1917] dark:text-[#F4F1EA]">
            <span className="font-semibold tracking-tight text-[#991B1B] dark:text-[#F87171]">
              {dualDate.bsFormattedNe} ({dualDate.weekdayNe})
            </span>
            <span aria-hidden="true" className="text-[#A8A29E] dark:text-[#78716C]">
              ·
            </span>
            <span className="font-tabular font-medium">{dualDate.bsFormattedEn}</span>
            <span aria-hidden="true" className="text-[#A8A29E] dark:text-[#78716C]">
              /
            </span>
            <span className="font-tabular text-[#57534E] dark:text-[#A8A29E]">
              {dualDate.adFormatted}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#A8A29E] dark:text-[#78716C]">
              ·
            </span>
            <span className="hidden sm:inline font-tabular text-[#57534E] dark:text-[#A8A29E]">
              {dualDate.nstTimeFormatted}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-tabular text-xs text-[#57534E] dark:text-[#A8A29E] mr-1">
              Hourly RSS · Updated {lastSyncedLabel}
            </span>

            <button
              type="button"
              onClick={onSyncNow}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FFFFFF] dark:bg-[#1C1A18] text-[#1C1917] dark:text-[#F4F1EA] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              {isSyncing ? 'Syncing' : 'Refresh'}
            </button>

            <button
              type="button"
              onClick={onOpenStudyDesk}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FFFFFF] dark:bg-[#1C1A18] text-[#1C1917] dark:text-[#F4F1EA] hover:border-[#1E3A8A] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap shrink-0"
            >
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-tabular">Saved ({savedCount})</span>
            </button>

            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light newsprint mode' : 'Switch to dark ink mode'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FFFFFF] dark:bg-[#1C1A18] text-[#1C1917] dark:text-[#F4F1EA] hover:border-[#991B1B] dark:hover:border-[#F87171] transition-colors whitespace-nowrap shrink-0"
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
          <div className="mt-2.5 pt-2.5 border-t border-[#E3DDD3] dark:border-[#2E2A26] flex items-center gap-3 overflow-hidden">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-[#991B1B] dark:text-[#F87171] whitespace-nowrap shrink-0">
              Breaking Wire
            </span>
            <div className="relative flex-1 overflow-hidden">
              <div className="ticker-track items-center gap-8">
                {[...breakingItems, ...breakingItems].map((item, idx) => (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => onSelectBreaking(item.id)}
                    className="inline-flex items-center gap-2 text-xs sm:text-[13px] text-[#292524] dark:text-[#E7E5E4] hover:text-[#991B1B] dark:hover:text-[#F87171] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span className="font-medium text-[#78716C] dark:text-[#A8A29E]">
                      {item.section === 'nepal' ? 'Nepal' : 'World'} · {item.sourceName}
                    </span>
                    <span>{item.title}</span>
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
