import { useState } from 'react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { useAuth } from './AuthContext'
import { LogOut, Settings, ClipboardList, Clock, Sun, Moon, Zap, BarChart3, Menu, X } from 'lucide-react'
import { GlobalSearch } from './GlobalSearch'
import { NotificationBell } from './NotificationsDrawer'
import { useTheme } from '@hooks/useTheme'
import { useLang } from '../i18n/useTranslation'
import type { Lang } from '../i18n/translations'

interface Props {
  onOpenSettings?: () => void
  onOpenHistory?: () => void
  onOpenSchedules?: () => void
  onOpenNotifications?: () => void
  onOpenAutomations?: () => void
  onOpenStatistics?: () => void
  unreadNotifications?: number
}

export const Header = ({ onOpenSettings, onOpenHistory, onOpenSchedules, onOpenNotifications, onOpenAutomations, onOpenStatistics, unreadNotifications = 0 }: Props) => {
  const { connected } = useSmartHomeStore()
  const { user, logout } = useAuth()
  const { isDark, toggle } = useTheme()
  const { lang, setLang, t } = useLang()
  const [menuOpen, setMenuOpen] = useState(false)

  const LANGS: { id: Lang; label: string }[] = [
    { id: 'ru', label: 'RU' },
    { id: 'kz', label: 'KZ' },
    { id: 'uz', label: 'UZ' },
  ]

  return (
    <header className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50 shadow-lg shadow-black/20">
      <div className="max-w-7xl mx-auto px-3 py-2.5 flex items-center gap-2">

        {/* Logo */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-accent/20 border border-accent/30 flex items-center justify-center text-lg">
            ⌂
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-bold text-white leading-none tracking-wide">SmartHome</h1>
            <p className="text-[10px] text-slate-500 mt-0.5">{t('appSubtitle')}</p>
          </div>
          <h1 className="sm:hidden text-sm font-bold text-white">SmartHome</h1>
        </div>

        {/* Search — grows to fill space */}
        <div className="flex-1 min-w-0">
          <GlobalSearch
            onOpenSettings={onOpenSettings ?? (() => {})}
            onOpenHistory={onOpenHistory ?? (() => {})}
          />
        </div>

        {/* Desktop right side */}
        <div className="hidden md:flex items-center gap-1.5 shrink-0">
          {/* Online status */}
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border ${
            connected
              ? 'bg-green-950/60 border-green-800/60 text-green-400'
              : 'bg-red-950/60 border-red-800/60 text-red-400'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
            <span>{connected ? t('online') : t('offline')}</span>
          </div>

          {/* Language switcher */}
          <div className="flex items-center bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
            {LANGS.map(l => (
              <button key={l.id} onClick={() => setLang(l.id)}
                className={`px-2 py-1 text-xs font-semibold transition-colors ${lang === l.id ? 'bg-accent text-white' : 'text-slate-400 hover:text-white'}`}>
                {l.label}
              </button>
            ))}
          </div>

          {/* Theme */}
          <button onClick={toggle} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white" title={isDark ? t('lightTheme') : t('darkTheme')}>
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <NotificationBell unread={unreadNotifications} onClick={() => onOpenNotifications?.()} />
          <button onClick={onOpenHistory} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white" title={t('history')}><ClipboardList size={18} /></button>
          <button onClick={onOpenSchedules} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white" title={t('schedules')}><Clock size={18} /></button>
          <button onClick={onOpenAutomations} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white" title={t('automations')}><Zap size={18} /></button>
          <button onClick={onOpenStatistics} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white" title={t('statistics')}><BarChart3 size={18} /></button>
          <button onClick={onOpenSettings} className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white" title={t('settings')}><Settings size={18} /></button>

          {user && (
            <div className="flex items-center gap-2 pl-2 border-l border-slate-700 ml-1">
              <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-white text-sm font-bold shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-white leading-none">{user.name}</p>
                <p className="text-xs text-slate-400 capitalize">{user.role}</p>
              </div>
            </div>
          )}
          <button onClick={logout} className="p-2 hover:bg-red-900/40 hover:text-red-400 transition-colors text-slate-400 rounded-lg" title={t('logout')}><LogOut size={18} /></button>
        </div>

        {/* Mobile: online dot + menu button */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`} />
          <button onClick={() => setMenuOpen(v => !v)} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown menu */}
      {menuOpen && (
        <div className="md:hidden fixed inset-0 top-0 z-40" onClick={() => setMenuOpen(false)} />
      )}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-700 bg-slate-900 px-4 py-3 space-y-3 relative z-50">
          {/* User info */}
          {user && (
            <div className="flex items-center gap-3 pb-3 border-b border-slate-700">
              <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-white font-bold">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{user.name}</p>
                <p className="text-xs text-slate-400 capitalize">{user.role}</p>
              </div>
            </div>
          )}

          {/* Language */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">{t('language')}</span>
            <div className="flex items-center bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
              {LANGS.map(l => (
                <button key={l.id} onClick={() => setLang(l.id)}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors ${lang === l.id ? 'bg-accent text-white' : 'text-slate-400'}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">{isDark ? t('darkTheme') : t('lightTheme')}</span>
            <button onClick={toggle} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300">
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            <MobileMenuBtn icon={<ClipboardList size={16} />} label={t('history')} onClick={() => { onOpenHistory?.(); setMenuOpen(false) }} />
            <MobileMenuBtn icon={<Zap size={16} />} label={t('automations')} onClick={() => { onOpenAutomations?.(); setMenuOpen(false) }} />
            <MobileMenuBtn icon={<BarChart3 size={16} />} label={t('statistics')} onClick={() => { onOpenStatistics?.(); setMenuOpen(false) }} />
            <MobileMenuBtn icon={<Settings size={16} />} label={t('settings')} onClick={() => { onOpenSettings?.(); setMenuOpen(false) }} />
            <MobileMenuBtn icon={<LogOut size={16} />} label={t('logout')} onClick={logout} danger />
          </div>
        </div>
      )}
    </header>
  )
}

function MobileMenuBtn({ icon, label, onClick, danger }: { icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 py-2 rounded-xl text-xs font-medium transition ${
      danger ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
    }`}>
      {icon}
      <span>{label}</span>
    </button>
  )
}
