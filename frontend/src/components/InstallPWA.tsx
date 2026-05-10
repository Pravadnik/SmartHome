import { useEffect, useState } from 'react'
import { Download, X, Smartphone } from 'lucide-react'
import { useLang } from '../i18n/useTranslation'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallPWA() {
  const { t } = useLang()
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)
  const [installed, setInstalled] = useState(false)
  const [showIOSHint, setShowIOSHint] = useState(false)

  useEffect(() => {
    // Auto-reload when new service worker takes control
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload()
      })
    }

    // Already installed (standalone mode)
    if (window.matchMedia('(display-mode: standalone)').matches) {
      setInstalled(true)
      return
    }

    const saved = localStorage.getItem('pwa-install-dismissed')
    if (saved) { setDismissed(true); return }

    const handler = (e: Event) => {
      e.preventDefault()
      setPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', handler)

    // iOS detection
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent)
    const isSafari = /safari/i.test(navigator.userAgent) && !/chrome/i.test(navigator.userAgent)
    if (isIOS && isSafari) setShowIOSHint(true)

    window.addEventListener('appinstalled', () => setInstalled(true))

    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  function handleInstall() {
    if (!prompt) return
    prompt.prompt()
    prompt.userChoice.then((result) => {
      if (result.outcome === 'accepted') setInstalled(true)
      setPrompt(null)
    })
  }

  function handleDismiss() {
    setDismissed(true)
    localStorage.setItem('pwa-install-dismissed', '1')
  }

  if (installed || dismissed || (!prompt && !showIOSHint)) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 max-w-sm mx-auto">
      <div className="bg-slate-800 border border-slate-600 rounded-2xl shadow-2xl p-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center shrink-0">
            <Smartphone size={24} className="text-accent" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-sm">{t('pwaInstall')}</p>
            {showIOSHint ? (
              <p className="text-slate-400 text-xs mt-0.5">
                {t('pwaIosHint1')} <span className="text-white">⎋ {t('pwaIosShare')}</span> → {t('pwaIosHint2')}
              </p>
            ) : (
              <p className="text-slate-400 text-xs mt-0.5">
                {t('pwaAddToHome')}
              </p>
            )}
          </div>
          <button onClick={handleDismiss} className="text-slate-500 hover:text-white p-1 transition">
            <X size={16} />
          </button>
        </div>

        {!showIOSHint && prompt && (
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleDismiss}
              className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm transition"
            >
              {t('pwaLater')}
            </button>
            <button
              onClick={handleInstall}
              className="flex-1 py-2 rounded-lg bg-accent hover:bg-blue-500 text-white text-sm font-medium transition flex items-center justify-center gap-1.5"
            >
              <Download size={15} />
              {t('pwaInstallBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
