import { useEffect, useState, useCallback } from 'react'
import { Search, Filter, X, ChevronLeft, ChevronRight } from 'lucide-react'
import client from '@services/api'
import { useLang } from '../i18n/useTranslation'

interface HistoryItem {
  id: number
  name: string
  action: string
  triggered_by: string
  created_at: string
}

interface Props {
  onBack: () => void
}

const ACTION_COLORS: Record<string, string> = {
  turned_on:  'bg-green-900/40 text-green-400 border-green-800',
  turned_off: 'bg-slate-700 text-slate-400 border-slate-600',
  scene_run:  'bg-purple-900/40 text-purple-400 border-purple-800',
  locked:     'bg-blue-900/40 text-blue-400 border-blue-800',
  unlocked:   'bg-yellow-900/40 text-yellow-400 border-yellow-800',
  created:    'bg-accent/20 text-accent border-blue-800',
  deleted:    'bg-red-900/40 text-red-400 border-red-800',
}

const PAGE_SIZE = 20

export function HistoryPage({ onBack }: Props) {
  const { t } = useLang()

  function actionInfo(a: string) {
    const labelMap: Record<string, string> = {
      turned_on:  t('deviceOn'),
      turned_off: t('deviceOff'),
      scene_run:  t('histSceneRun'),
      locked:     t('locked'),
      unlocked:   t('unlocked'),
      created:    t('histCreated'),
      deleted:    t('histDeleted'),
    }
    return {
      label: labelMap[a] ?? a,
      color: ACTION_COLORS[a] ?? 'bg-slate-700 text-slate-300 border-slate-600',
    }
  }

  function triggerLabel(key: string) {
    const map: Record<string, string> = {
      user:      t('trigUser'),
      schedule:  t('trigSchedule'),
      websocket: t('trigWebsocket'),
      api:       t('trigApi'),
      scene:     t('trigScene'),
    }
    return map[key] ?? key
  }
  const [items, setItems] = useState<HistoryItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)

  const [search, setSearch] = useState('')
  const [action, setAction] = useState('all')
  const [triggeredBy, setTriggeredBy] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(0)

  const [showFilters, setShowFilters] = useState(false)

  const activeFiltersCount = [
    action !== 'all',
    triggeredBy !== 'all',
    dateFrom !== '',
    dateTo !== '',
  ].filter(Boolean).length

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search)            params.set('search', search)
      if (action !== 'all')  params.set('action', action)
      if (triggeredBy !== 'all') params.set('triggered_by', triggeredBy)
      if (dateFrom)          params.set('date_from', dateFrom)
      if (dateTo)            params.set('date_to', dateTo)
      params.set('limit',  String(PAGE_SIZE))
      params.set('offset', String(page * PAGE_SIZE))

      const res = await client.get(`/api/history?${params}`)
      setItems(res.data.rows ?? res.data)
      setTotal(res.data.total ?? res.data.length)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [search, action, triggeredBy, dateFrom, dateTo, page])

  useEffect(() => { load() }, [load])

  // Сброс страницы при смене фильтров
  useEffect(() => { setPage(0) }, [search, action, triggeredBy, dateFrom, dateTo])

  function clearFilters() {
    setAction('all')
    setTriggeredBy('all')
    setDateFrom('')
    setDateTo('')
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  function formatDate(s: string) {
    const d = new Date(s)
    return d.toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }


  return (
    <div className="min-h-screen bg-primary text-white pt-[52px]">
      {/* Header */}
      <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            ← {t('back')}
          </button>
          <div>
            <h1 className="text-xl font-bold text-white leading-none">{t('historyTitle')}</h1>
            <p className="text-xs text-slate-400 mt-0.5">{total} {t('records')}</p>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 pb-24 space-y-4">
        {/* Search + filter bar */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-9 pr-4 py-2.5 bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-accent text-sm"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
                <X size={14} />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`relative flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition ${
              showFilters || activeFiltersCount > 0
                ? 'bg-accent/20 border-accent text-white'
                : 'bg-slate-800 border-slate-600 text-slate-400 hover:text-white hover:border-slate-500'
            }`}
          >
            <Filter size={16} />
            {t('filters')}
            {activeFiltersCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-accent rounded-full text-white text-xs flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        {/* Expanded filters */}
        {showFilters && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t('filterAction')}</label>
                <select
                  value={action}
                  onChange={(e) => setAction(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-accent"
                >
                  <option value="all">{t('filterAll')}</option>
                  {Object.keys(ACTION_COLORS).map(k => (
                    <option key={k} value={k}>{actionInfo(k).label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t('filterSource')}</label>
                <select
                  value={triggeredBy}
                  onChange={(e) => setTriggeredBy(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-accent"
                >
                  <option value="all">{t('filterAll')}</option>
                  {(['user','schedule','websocket','api','scene'] as const).map(k => (
                    <option key={k} value={k}>{triggerLabel(k)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t('filterFrom')}</label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-accent"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">{t('filterTo')}</label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-accent"
                />
              </div>
            </div>
            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1.5 text-sm text-red-400 hover:text-red-300 transition"
              >
                <X size={14} /> {t('resetFilters')}
              </button>
            )}
          </div>
        )}

        {/* Desktop table */}
        <div className="hidden sm:block bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-3 border-b border-slate-700 text-xs text-slate-400 font-medium uppercase tracking-wide">
            <span>{t('deviceEvent')}</span>
            <span>{t('actionLabel')}</span>
            <span className="hidden md:block">{t('source')}</span>
            <span>{t('timeLabel')}</span>
          </div>
          {loading ? (
            <div className="py-16 text-center">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400 text-sm">{t('loading')}</p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <p className="text-4xl mb-3">📋</p>
              <p>{t('historyEmpty')}</p>
              {(search || activeFiltersCount > 0) && (
                <button onClick={() => { setSearch(''); clearFilters() }} className="mt-3 text-sm text-accent hover:text-blue-400">{t('resetAll')}</button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-700/60">
              {items.map((item) => {
                const info = actionInfo(item.action)
                return (
                  <div key={item.id} className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-3.5 items-center hover:bg-slate-700/30 transition">
                    <p className="text-sm text-white font-medium truncate">{item.name}</p>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs border font-medium whitespace-nowrap ${info.color}`}>{info.label}</span>
                    <span className="hidden md:block text-xs text-slate-400 whitespace-nowrap">{triggerLabel(item.triggered_by)}</span>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{formatDate(item.created_at)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Mobile cards */}
        <div className="sm:hidden space-y-2">
          {loading ? (
            <div className="py-16 text-center">
              <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-400 text-sm">{t('loading')}</p>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <p className="text-4xl mb-3">📋</p>
              <p>{t('historyEmpty')}</p>
            </div>
          ) : items.map((item) => {
            const info = actionInfo(item.action)
            return (
              <div key={item.id} className="bg-slate-800/80 rounded-2xl border border-slate-700/60 px-4 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-medium truncate">{item.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{formatDate(item.created_at)}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-xl text-xs border font-medium whitespace-nowrap ${info.color}`}>
                  {info.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-400 shrink-0">
              {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} {t('outOf')} {total}
            </p>
            <div className="flex gap-1">
              <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}
                className="p-2 rounded-lg bg-slate-800 border border-slate-600 text-slate-400 hover:text-white disabled:opacity-30 transition">
                <ChevronLeft size={16} />
              </button>
              {/* На мобиле показываем только текущую страницу */}
              <span className="sm:hidden px-3 py-2 rounded-lg bg-accent text-white text-sm font-medium">{page + 1} / {totalPages}</span>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const idx = totalPages <= 5 ? i : Math.max(0, Math.min(page - 2, totalPages - 5)) + i
                return (
                  <button key={idx} onClick={() => setPage(idx)}
                    className={`hidden sm:flex w-9 h-9 rounded-lg text-sm border transition items-center justify-center ${
                      idx === page ? 'bg-accent border-accent text-white' : 'bg-slate-800 border-slate-600 text-slate-400 hover:text-white'
                    }`}>
                    {idx + 1}
                  </button>
                )
              })}
              <button onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1}
                className="p-2 rounded-lg bg-slate-800 border border-slate-600 text-slate-400 hover:text-white disabled:opacity-30 transition">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
