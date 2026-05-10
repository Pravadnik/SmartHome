import { useState, useEffect, useRef, useCallback } from 'react'
import { Search, X, Zap, Home, Clapperboard, Clock } from 'lucide-react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { useLang } from '../i18n/useTranslation'

interface SearchResult {
  id: string
  type: 'device' | 'room' | 'scene' | 'action'
  title: string
  subtitle: string
  icon: string
  action: () => void
}

interface Props {
  onOpenSettings: () => void
  onOpenHistory: () => void
}

export function GlobalSearch({ onOpenSettings, onOpenHistory }: Props) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const { devices, rooms, scenes, toggleDevice, executeScene } = useSmartHomeStore()

  // Ctrl+K / Cmd+K открывает поиск
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((v) => !v)
      }
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50)
    else setQuery('')
  }, [open])

  const buildResults = useCallback((): SearchResult[] => {
    const q = query.toLowerCase().trim()
    const results: SearchResult[] = []

    if (!q) {
      // Быстрые действия без запроса
      results.push(
        { id: 'settings', type: 'action', title: t('settings'), subtitle: t('settingsSubtitle'), icon: '⚙️', action: () => { setOpen(false); onOpenSettings() } },
        { id: 'history',  type: 'action', title: t('history'),  subtitle: t('historySubtitle'),  icon: '📋', action: () => { setOpen(false); onOpenHistory() } },
      )
      // Последние устройства
      devices.slice(0, 4).forEach((d) => results.push({
        id: `d-${d.id}`, type: 'device',
        title: d.name, subtitle: d.status ? t('deviceOnHint') : t('deviceOffHint'),
        icon: d.icon ?? '⚙️',
        action: () => { toggleDevice(d.id, !d.status); setOpen(false) },
      }))
      return results
    }

    // Устройства
    devices.filter((d) => d.name.toLowerCase().includes(q) || d.type.toLowerCase().includes(q))
      .forEach((d) => results.push({
        id: `d-${d.id}`, type: 'device',
        title: d.name,
        subtitle: `${d.status ? `🟢 ${t('deviceOn')}` : `⚫ ${t('deviceOff')}`} · ${d.type}`,
        icon: d.icon ?? '⚙️',
        action: () => { toggleDevice(d.id, !d.status); setOpen(false) },
      }))

    // Комнаты
    rooms.filter((r) => r.name.toLowerCase().includes(q))
      .forEach((r) => results.push({
        id: `r-${r.id}`, type: 'room',
        title: r.name,
        subtitle: `${r.devices.length} ${t('devices')} · ${r.devices.filter((d) => d.status).length} ${t('deviceOn')}`,
        icon: r.icon ?? '🏠',
        action: () => setOpen(false),
      }))

    // Сцены
    scenes.filter((s) => s.name.toLowerCase().includes(q) || s.description?.toLowerCase().includes(q))
      .forEach((s) => results.push({
        id: `s-${s.id}`, type: 'scene',
        title: s.name,
        subtitle: s.description || t('clickToRun'),
        icon: '🎬',
        action: () => { executeScene(s.id); setOpen(false) },
      }))

    // Быстрые действия при совпадении
    if ('настройки'.includes(q) || 'settings'.includes(q))
      results.push({ id: 'settings', type: 'action', title: t('settings'), subtitle: t('settingsSubtitle'), icon: '⚙️', action: () => { setOpen(false); onOpenSettings() } })
    if ('история'.includes(q) || 'history'.includes(q))
      results.push({ id: 'history', type: 'action', title: t('history'), subtitle: t('historySubtitle'), icon: '📋', action: () => { setOpen(false); onOpenHistory() } })

    return results
  }, [query, devices, rooms, scenes, toggleDevice, executeScene, onOpenSettings, onOpenHistory])

  const results = buildResults()

  const TYPE_LABELS: Record<string, string> = {
    device: t('typeDevice'),
    room:   t('typeRoom'),
    scene:  t('typeScene'),
    action: t('typeAction'),
  }
  const TYPE_ICONS: Record<string, React.ReactNode> = {
    device: <Zap size={11} />,
    room:   <Home size={11} />,
    scene:  <Clapperboard size={11} />,
    action: <Clock size={11} />,
  }
  const TYPE_COLORS: Record<string, string> = {
    device: 'bg-yellow-900/40 text-yellow-400',
    room:   'bg-blue-900/40 text-blue-400',
    scene:  'bg-purple-900/40 text-purple-400',
    action: 'bg-slate-700 text-slate-400',
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-slate-400 hover:text-white text-sm transition"
        title={`${t('searchBtn')} (Ctrl+K)`}
      >
        <Search size={15} />
        <span className="hidden sm:inline">{t('searchBtn')}</span>
        <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 bg-slate-700 border border-slate-600 rounded text-xs text-slate-500">
          ⌘K
        </kbd>
      </button>
    )
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[10vh] px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />

      {/* Panel */}
      <div className="relative w-full max-w-xl bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden">
        {/* Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-700">
          <Search size={18} className="text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder2')}
            className="flex-1 bg-transparent text-white placeholder-slate-500 text-base focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-slate-500 hover:text-white">
              <X size={16} />
            </button>
          )}
          <kbd className="hidden sm:flex px-2 py-1 bg-slate-800 border border-slate-700 rounded text-xs text-slate-500">
            Esc
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto">
          {results.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <p className="text-3xl mb-2">🔍</p>
              <p>{t('nothingFound')}</p>
            </div>
          ) : (
            <>
              {!query && (
                <p className="px-4 pt-3 pb-1 text-xs text-slate-500 font-medium uppercase tracking-wide">
                  {t('quickActionsLabel')}
                </p>
              )}
              <ul className="py-1">
                {results.map((r) => (
                  <li key={r.id}>
                    <button
                      onClick={r.action}
                      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-800 active:bg-slate-700 transition text-left"
                    >
                      <span className="text-xl w-8 text-center shrink-0">{r.icon}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white font-medium truncate">{r.title}</p>
                        <p className="text-xs text-slate-400 truncate">{r.subtitle}</p>
                      </div>
                      <span className={`shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium ${TYPE_COLORS[r.type]}`}>
                        {TYPE_ICONS[r.type]}
                        {TYPE_LABELS[r.type]}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2 border-t border-slate-800 flex items-center gap-3 text-xs text-slate-600">
          <span>{t('selectHint')}</span>
          <span>{t('closeHint')}</span>
          <span className="ml-auto">{results.length} {t('resultCount')}</span>
        </div>
      </div>
    </div>
  )
}
