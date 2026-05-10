import { Home, Zap, Clapperboard, Clock, Settings } from 'lucide-react'
import { useLang } from '../i18n/useTranslation'

export type MobileTab = 'home' | 'energy' | 'scenes' | 'schedules' | 'settings'

interface Props {
  active: MobileTab
  onChange: (tab: MobileTab) => void
}

export function BottomNav({ active, onChange }: Props) {
  const { t } = useLang()

  const TABS: { id: MobileTab; label: string; icon: React.ReactNode }[] = [
    { id: 'home',      label: t('home'),     icon: <Home size={22} /> },
    { id: 'energy',    label: t('energy'),   icon: <Zap size={22} /> },
    { id: 'scenes',    label: t('scenes'),   icon: <Clapperboard size={22} /> },
    { id: 'schedules', label: t('schedule'), icon: <Clock size={22} /> },
    { id: 'settings',  label: t('settings'), icon: <Settings size={22} /> },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-slate-900/95 backdrop-blur-xl border-t border-slate-700/60 safe-area-bottom shadow-2xl shadow-black/40">
      <div className="flex">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`flex-1 flex flex-col items-center gap-1 py-2.5 relative transition-all duration-200 ${
              active === tab.id ? 'text-accent' : 'text-slate-500 active:text-slate-300'
            }`}
          >
            {/* Active background pill */}
            {active === tab.id && (
              <span className="absolute inset-x-2 top-1 bottom-1 bg-accent/10 rounded-xl" />
            )}

            <span className={`relative transition-all duration-200 ${active === tab.id ? 'scale-110' : ''}`}>
              {tab.icon}
            </span>
            <span className="text-[10px] font-medium leading-none relative">{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  )
}
