import { useState, useEffect } from 'react'
import { Plus, X, RefreshCw, Clock, Bell, Activity } from 'lucide-react'
import client from '@services/api'
import { useLang } from '../i18n/useTranslation'

// ─── Types ───────────────────────────────────────────────────────────────────

interface Schedule {
  id: number
  name: string
  time: string
  enabled: boolean
  scene_name?: string
  last_executed_at?: string
}

interface Notification {
  id: number
  title: string
  message: string
  type: 'success' | 'info' | 'warning' | 'error'
  is_read: boolean
  created_at: string
}

interface HistoryItem {
  id: number
  name: string
  action: string
  triggered_by: string
  created_at: string
}

const TYPE_ICON: Record<string, string> = {
  success: '✅',
  info: 'ℹ️',
  warning: '⚠️',
  error: '❌',
}

// ─── SchedulesPanel ───────────────────────────────────────────────────────────

export function SchedulesPanel() {
  const { t } = useLang()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState({ name: '', time: '08:00', enabled: true })

  useEffect(() => {
    client.get('/schedules')
      .then((r) => setSchedules(r.data))
      .catch(() => {/* endpoint not yet implemented — show empty */})
  }, [])

  function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const entry: Schedule = { id: Date.now(), ...formData }
    setSchedules((prev) => [...prev, entry])
    setFormData({ name: '', time: '08:00', enabled: true })
    setShowForm(false)
  }

  return (
    <div className="bg-secondary rounded-xl border border-slate-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <Clock size={18} className="text-accent" /> {t('schedulesTitle')}
        </h3>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent hover:bg-blue-500 text-white text-xs font-medium transition"
        >
          {showForm ? <X size={14} /> : <Plus size={14} />}
          {showForm ? t('cancel') : t('addDevice').replace('+ ', '')}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="mb-4 p-4 bg-slate-800 rounded-lg space-y-3">
          <input
            type="text"
            placeholder={t('scheduleName')}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm placeholder-slate-400 focus:outline-none focus:border-accent"
          />
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white text-sm focus:outline-none focus:border-accent"
          />
          <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.enabled}
              onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
              className="accent-accent"
            />
            {t('active')}
          </label>
          <button
            type="submit"
            className="w-full py-2 bg-green-600 hover:bg-green-500 text-white rounded-lg text-sm font-medium transition"
          >
            {t('saveBtn')}
          </button>
        </form>
      )}

      <div className="space-y-2">
        {schedules.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">{t('noSchedules')}</p>
        ) : (
          schedules.map((s) => (
            <div key={s.id} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg border border-slate-700">
              <div>
                <p className="text-white text-sm font-medium">{s.name}</p>
                <p className="text-accent text-xs">{s.time}</p>
                {s.scene_name && <p className="text-slate-400 text-xs">{t('sceneLabel')}: {s.scene_name}</p>}
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                s.enabled ? 'bg-green-900/50 text-green-400' : 'bg-slate-700 text-slate-400'
              }`}>
                {s.enabled ? t('deviceOn') : t('deviceOff')}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ─── NotificationsPanel ───────────────────────────────────────────────────────

export function NotificationsPanel() {
  const { t } = useLang()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const unreadCount = notifications.filter((n) => !n.is_read).length

  useEffect(() => {
    load()
    const id = setInterval(load, 15000)
    return () => clearInterval(id)
  }, [])

  function load() {
    client.get('/notifications')
      .then((r) => setNotifications(r.data))
      .catch(() => {/* not yet implemented */})
  }

  function markRead(id: number) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    )
  }

  return (
    <div className="bg-secondary rounded-xl border border-slate-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <Bell size={18} className="text-accent" /> {t('notificationsTitle')}
          {unreadCount > 0 && (
            <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </h3>
      </div>

      <div className="space-y-2 max-h-64 overflow-y-auto">
        {notifications.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">{t('noNotifications')}</p>
        ) : (
          notifications.slice(0, 10).map((n) => (
            <div
              key={n.id}
              onClick={() => !n.is_read && markRead(n.id)}
              className={`flex gap-3 p-3 rounded-lg border transition cursor-pointer ${
                !n.is_read
                  ? 'bg-accent/10 border-accent/30 hover:bg-accent/15'
                  : 'bg-slate-800 border-slate-700 opacity-60'
              }`}
            >
              <span className="text-lg">{TYPE_ICON[n.type] ?? 'ℹ️'}</span>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium">{n.title}</p>
                <p className="text-slate-400 text-xs truncate">{n.message}</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  {new Date(n.created_at).toLocaleTimeString('ru')}
                </p>
              </div>
              {!n.is_read && <div className="w-2 h-2 rounded-full bg-accent mt-1.5 flex-shrink-0" />}
            </div>
          ))
        )}
      </div>
    </div>
  )
}

// ─── HistoryPanel ─────────────────────────────────────────────────────────────

export function HistoryPanel() {
  const { t } = useLang()
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  function load() {
    setLoading(true)
    client.get('/history')
      .then((r) => setHistory(r.data.rows ?? r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  return (
    <div className="bg-secondary rounded-xl border border-slate-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-white font-semibold flex items-center gap-2">
          <Activity size={18} className="text-accent" /> {t('historyTitle')}
        </h3>
        <button
          onClick={load}
          className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {loading ? (
          <p className="text-slate-500 text-sm text-center py-6">{t('loading')}</p>
        ) : history.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-6">{t('historyEmpty')}</p>
        ) : (
          history.slice(0, 20).map((item, idx) => (
            <div key={item.id ?? idx} className="flex gap-3 p-3 bg-slate-800 rounded-lg border border-slate-700">
              <span className="text-base">
                {item.action === 'turned_on' ? '🔛' : item.triggered_by === 'scene' ? '🎬' : '🔳'}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-white text-sm font-medium truncate">{item.name}</p>
                  <span className={`text-xs px-1.5 py-0.5 rounded font-medium flex-shrink-0 ${
                    item.action === 'turned_on'
                      ? 'bg-green-900/50 text-green-400'
                      : 'bg-slate-700 text-slate-400'
                  }`}>
                    {item.action === 'turned_on' ? t('actionOn') : t('actionOff')}
                  </span>
                </div>
                <p className="text-slate-500 text-xs">
                  {new Date(item.created_at).toLocaleString('ru')}
                  {item.triggered_by && ` · ${item.triggered_by}`}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
