import { useEffect, useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
  );
}

function isIosSafari(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
}

export function MobileAppInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosEligible, setIosEligible] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem('an_install_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isRunningStandalone()) return;
    if (isIosSafari()) {
      setIosEligible(true);
    }

    function onBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    function onAppInstalled() {
      setDeferredPrompt(null);
      setDismissed(true);
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (dismissed || isRunningStandalone() || (!deferredPrompt && !iosEligible)) {
    return null;
  }

  function handleDismiss() {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      sessionStorage.setItem('an_install_banner_dismissed', '1');
    } catch {
      // Ignore storage error in private mode
    }
  }

  async function handleInstallClick() {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        handleDismiss();
      }
      return;
    }
    setShowIosGuide((prev) => !prev);
  }

  return (
    <div className="lg:hidden bg-gradient-to-r from-[#064E3B] via-[#0B3B2E] to-[#991B1B] text-white px-3 py-2 border-b border-amber-300/30 no-print">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white p-1 shrink-0 flex items-center justify-center shadow-xs">
            <img
              src="/images/an-logo.png"
              alt="AN Electronic App"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold leading-tight truncate flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-blue-200 shrink-0" />
              <span>AN Electronic App</span>
            </div>
            <p className="text-[10px] text-blue-100 truncate">
              {iosEligible && !deferredPrompt
                ? 'Add to Home Screen for full app view'
                : 'Install for fast catalog & booking access'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleInstallClick()}
            className="inline-flex items-center gap-1 rounded-lg bg-white text-blue-700 hover:bg-blue-50 px-2.5 py-1.5 text-[11px] font-extrabold shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{deferredPrompt ? 'Install App' : 'Get App'}</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss app install banner"
            className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showIosGuide && iosEligible && (
        <div className="mt-2 rounded-lg bg-slate-950/35 px-3 py-2 text-[11px] text-blue-50 flex items-center gap-2">
          <Share className="w-4 h-4 shrink-0 text-white" />
          <span>
            Tap <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong> to
            launch AN Electronic in full App mode.
          </span>
        </div>
      )}
    </div>
  );
}
