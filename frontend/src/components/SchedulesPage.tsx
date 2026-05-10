import { useEffect, useState } from 'react'
import { ArrowLeft, Plus, Trash2, Clock, ToggleLeft, ToggleRight } from 'lucide-react'
import client from '@services/api'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { useLang } from '../i18n/useTranslation'

interface Schedule {
  id: number
  device_id: string
  device_name: string
  device_icon: string
  action: 'on' | 'off'
  time: string
  days: number[]
  enabled: boolean
}

// DAY_LABELS initialized inside component using t()
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]

interface Props { onBack: () => void }

export function SchedulesPage({ onBack }: Props) {
  const { t } = useLang()
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const { devices } = useSmartHomeStore()

  async function load() {
    try {
      const r = await client.get('/schedules')
      setSchedules(r.data)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function toggleEnabled(s: Schedule) {
    await client.put(`/schedules/${s.id}`, { enabled: !s.enabled })
    setSchedules(prev => prev.map(x => x.id === s.id ? { ...x, enabled: !x.enabled } : x))
  }

  async function deleteSchedule(id: number) {
    await client.delete(`/schedules/${id}`)
    setSchedules(prev => prev.filter(x => x.id !== id))
  }

  async function createSchedule(form: { device_id: string; action: 'on' | 'off'; time: string; days: number[] }) {
    const r = await client.post('/schedules', form)
    setSchedules(prev => [...prev, r.data])
    setShowForm(false)
  }

  return (
    <div className="min-h-screen bg-primary text-white pt-[52px]">
      {/* Header */}
      <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            <ArrowLeft size={20} />
          </button>
          <Clock size={20} className="text-accent" />
          <h1 className="text-lg font-bold flex-1">{t('schedulesTitle')}</h1>
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-3 py-1.5 bg-accent hover:bg-blue-500 text-white text-sm rounded-lg transition"
          >
            <Plus size={16} /><span className="hidden sm:inline">{t('newSchedule')}</span>
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 pb-24 space-y-3">
        {loading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && schedules.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <Clock size={48} className="mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">{t('noSchedules')}</p>
            <p className="text-sm mt-1">{t('noSchedulesHint')}</p>
          </div>
        )}

        {schedules.map(s => (
          <ScheduleCard
            key={s.id}
            schedule={s}
            onToggle={() => toggleEnabled(s)}
            onDelete={() => deleteSchedule(s.id)}
          />
        ))}
      </div>

      {showForm && (
        <CreateScheduleModal
          devices={devices}
          onClose={() => setShowForm(false)}
          onCreate={createSchedule}
        />
      )}
    </div>
  )
}

// ── Schedule card ─────────────────────────────────────────────────────────────

function ScheduleCard({ schedule: s, onToggle, onDelete }: {
  schedule: Schedule
  onToggle: () => void
  onDelete: () => void
}) {
  const { t } = useLang()
  const DAY_LABELS = [t('daySun'), t('dayMon'), t('dayTue'), t('dayWed'), t('dayThu'), t('dayFri'), t('daySat')]
  const [confirmDelete, setConfirmDelete] = useState(false)

  const isWeekdays = [1,2,3,4,5].every(d => s.days.includes(d)) && !s.days.includes(0) && !s.days.includes(6)
  const isWeekend  = [0,6].every(d => s.days.includes(d)) && s.days.length === 2
  const isEveryDay = s.days.length === 7

  const daysLabel = isEveryDay ? t('everyDay') : isWeekdays ? t('weekdays') : isWeekend ? t('weekend') :
    s.days.map(d => DAY_LABELS[d]).join(', ')

  return (
    <div className={`bg-slate-800 rounded-xl border p-4 flex items-center gap-4 transition-all ${s.enabled ? 'border-slate-700' : 'border-slate-700/50 opacity-60'}`}>
      {/* Time */}
      <div className="text-center min-w-[52px]">
        <p className={`text-2xl font-bold tabular-nums ${s.enabled ? 'text-white' : 'text-slate-500'}`}>{s.time}</p>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-lg">{s.device_icon ?? '⚙️'}</span>
          <span className="font-semibold text-white text-sm truncate">{s.device_name ?? s.device_id}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${s.action === 'on' ? 'bg-green-900/50 text-green-400' : 'bg-slate-700 text-slate-400'}`}>
            {s.action === 'on' ? t('turnOn') : t('turnOff')}
          </span>
        </div>
        <p className="text-xs text-slate-400 mt-0.5">{daysLabel}</p>
        <div className="flex gap-1 mt-1.5">
          {ALL_DAYS.map(d => (
            <span
              key={d}
              className={`text-[10px] w-5 h-5 flex items-center justify-center rounded font-medium ${
                s.days.includes(d) ? 'bg-accent text-white' : 'bg-slate-700 text-slate-500'
              }`}
            >
              {DAY_LABELS[d]}
            </span>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <button onClick={() => setConfirmDelete(false)} className="px-2 py-1 text-xs bg-slate-700 rounded-lg text-slate-300">{t('cancel')}</button>
            <button onClick={onDelete} className="px-2 py-1 text-xs bg-red-600 rounded-lg text-white">{t('delete')}</button>
          </div>
        ) : (
          <button onClick={() => setConfirmDelete(true)} className="p-1.5 text-slate-600 hover:text-red-400 transition">
            <Trash2 size={16} />
          </button>
        )}
        <button onClick={onToggle} className={s.enabled ? 'text-accent' : 'text-slate-500'}>
          {s.enabled ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
        </button>
      </div>
    </div>
  )
}

// ── Create modal ──────────────────────────────────────────────────────────────

function CreateScheduleModal({ devices, onClose, onCreate }: {
  devices: { id: string; name: string; icon?: string }[]
  onClose: () => void
  onCreate: (form: { device_id: string; action: 'on' | 'off'; time: string; days: number[] }) => Promise<void>
}) {
  const { t } = useLang()
  const DAY_LABELS = [t('daySun'), t('dayMon'), t('dayTue'), t('dayWed'), t('dayThu'), t('dayFri'), t('daySat')]
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? '')
  const [action, setAction] = useState<'on' | 'off'>('on')
  const [time, setTime] = useState('07:00')
  const [days, setDays] = useState<number[]>([0,1,2,3,4,5,6])
  const [saving, setSaving] = useState(false)

  function toggleDay(d: number) {
    setDays(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d].sort())
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!deviceId || days.length === 0) return
    setSaving(true)
    try { await onCreate({ device_id: deviceId, action, time, days }) }
    finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
          <h2 className="font-bold text-white">{t('newScheduleTitle')}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-xl">×</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Device */}
          <div>
            <label className="text-xs text-slate-400 mb-1.5 block">{t('device')}</label>
            <select
              value={deviceId}
              onChange={e => setDeviceId(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
            >
              {devices.map(d => (
                <option key={d.id} value={d.id}>{d.icon ?? '⚙️'} {d.name}</option>
              ))}
            </select>
          </div>

          {/* Action + Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">{t('action')}</label>
              <div className="flex rounded-lg overflow-hidden border border-slate-600">
                <button type="button" onClick={() => setAction('on')}
                  className={`flex-1 py-2 text-sm font-medium transition ${action === 'on' ? 'bg-green-700 text-white' : 'bg-slate-700 text-slate-400'}`}>
                  {t('turnOn')}
                </button>
                <button type="button" onClick={() => setAction('off')}
                  className={`flex-1 py-2 text-sm font-medium transition ${action === 'off' ? 'bg-slate-600 text-white' : 'bg-slate-700 text-slate-400'}`}>
                  {t('turnOff')}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">{t('time')}</label>
              <input
                type="time"
                value={time}
                onChange={e => setTime(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
              />
            </div>
          </div>

          {/* Days */}
          <div>
            <label className="text-xs text-slate-400 mb-1.5 block">{t('weekDays')}</label>
            <div className="flex gap-1.5">
              {ALL_DAYS.map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDay(d)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition ${
                    days.includes(d) ? 'bg-accent text-white' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'
                  }`}
                >
                  {DAY_LABELS[d]}
                </button>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={() => setDays([0,1,2,3,4,5,6])} className="text-xs text-accent hover:underline">{t('allDays')}</button>
              <button type="button" onClick={() => setDays([1,2,3,4,5])} className="text-xs text-slate-400 hover:underline">{t('weekdays')}</button>
              <button type="button" onClick={() => setDays([0,6])} className="text-xs text-slate-400 hover:underline">{t('weekend')}</button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || days.length === 0}
            className="w-full py-2.5 bg-accent hover:bg-blue-500 text-white font-medium rounded-xl transition disabled:opacity-50"
          >
            {saving ? t('creating2') : t('createSchedule')}
          </button>
        </form>
      </div>
    </div>
  )
}
