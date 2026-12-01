import {Download, Share} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FFFFFF] dark:bg-[#1C1A18] text-[#1C1917] dark:text-[#F4F1EA] hover:border-[#991B1B] dark:hover:border-[#DC2626] transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium rounded-md border border-[#D6CEBE] dark:border-[#3A3530] bg-[#FFFFFF] dark:bg-[#1C1A18] text-[#1C1917] dark:text-[#F4F1EA] hover:border-[#991B1B] transition-colors whitespace-nowrap shrink-0"
        >
          <Share className="w-3.5 h-3.5" aria-hidden="true" />
          Install on iOS
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install on iPhone or iPad"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          >
            <div className="w-full max-w-sm rounded-xl border border-[#E3DDD3] dark:border-[#2E2A26] bg-[#FBF9F5] dark:bg-[#1C1A18] p-6 shadow-xl">
              <h3 className="font-editorial text-xl font-semibold text-[#1C1917] dark:text-[#F4F1EA]">
                Install The Himalayan Dispatch
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                <br />
                2. Scroll down and select <strong>Add to Home Screen</strong> for instant offline reading.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-md bg-[#1C1917] dark:bg-[#F4F1EA] text-[#FBF9F5] dark:text-[#121110] text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
