import { useEffect, useState } from 'react'
import { ArrowLeft, BarChart3, Zap, TrendingUp, Clock } from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import client from '@services/api'
import { useLang } from '../i18n/useTranslation'

interface Analytics {
  totalWatts: number
  estimatedDayKwh: number
  estimatedMonthKwh: number
  topConsumers: { id: string; name: string; room: string; watts: number; icon: string; active: boolean }[]
  byRoom: { room: string; total: number; active: number }[]
  activityByDay: { day: string; on: number; off: number; scene: number }[]
  byHour: { hour: string; cnt: number }[]
  triggerRows: { triggered_by: string; cnt: number }[]
  hourlyPower: { hour: string; watts: number }[]
}

// ROOM_NAMES built inside each sub-component with t()

const TRIGGER_NAMES: Record<string, string> = {
  user: 'Вручную', schedule: 'Расписание', api: 'API', websocket: 'WebSocket',
  scene: 'Сцена', automation: 'Автоматизация',
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16']

const tooltipStyle = {
  contentStyle: { background: '#1e293b', border: '1px solid #334155', borderRadius: 8, fontSize: 12 },
  labelStyle: { color: '#e2e8f0' },
}

type Tab = 'power' | 'activity' | 'rooms' | 'consumers'

interface Props { onBack: () => void }

export function StatisticsPage({ onBack }: Props) {
  const { t } = useLang()
  const [data, setData]       = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab]         = useState<Tab>('power')

  useEffect(() => {
    client.get('/analytics')
      .then(r => setData(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'power',     label: t('statPower'),     icon: <Zap size={15} /> },
    { id: 'activity',  label: t('statActivity'),  icon: <TrendingUp size={15} /> },
    { id: 'rooms',     label: t('statRooms'),     icon: <BarChart3 size={15} /> },
    { id: 'consumers', label: t('statConsumers'), icon: <Clock size={15} /> },
  ]

  return (
    <div className="min-h-screen bg-primary text-white pt-[96px]">
      {/* Header */}
      <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            <ArrowLeft size={20} />
          </button>
          <BarChart3 size={20} className="text-accent" />
          <h1 className="text-lg font-bold flex-1">{t('analyticsTitle')}</h1>
        </div>

        {/* Tabs */}
        <div className="max-w-4xl mx-auto px-4 flex gap-1 pb-3 overflow-x-auto scrollbar-hide">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition shrink-0 ${
                tab === t.id ? 'bg-accent text-white' : 'text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 pb-24">
        {loading && (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {data && (
          <>
            {/* Summary cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <SummaryCard label={t('statNow')} value={`${data.totalWatts}`} unit="W" color="text-yellow-400" icon={<Zap size={18} />} />
              <SummaryCard label={t('statToday')} value={`${data.estimatedDayKwh}`} unit="kWh" color="text-blue-400" icon={<TrendingUp size={18} />} />
              <SummaryCard label={t('statMonth')} value={`${data.estimatedMonthKwh}`} unit="kWh" color="text-green-400" icon={<BarChart3 size={18} />} />
            </div>

            {/* Tab content */}
            {tab === 'power'     && <PowerTab data={data} />}
            {tab === 'activity'  && <ActivityTab data={data} />}
            {tab === 'rooms'     && <RoomsTab data={data} />}
            {tab === 'consumers' && <ConsumersTab data={data} />}
          </>
        )}
      </div>
    </div>
  )
}

// ── Summary card ──────────────────────────────────────────────────────────────

function SummaryCard({ label, value, unit, color, icon }: { label: string; value: string; unit: string; color: string; icon: React.ReactNode }) {
  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl px-4 py-3">
      <div className={`flex items-center gap-1.5 mb-1 ${color}`}>{icon}<span className="text-xs font-medium">{label}</span></div>
      <p className={`text-2xl font-bold ${color} leading-none`}>{value}</p>
      <p className="text-xs text-slate-500 mt-0.5">{unit}</p>
    </div>
  )
}

// ── Power tab ─────────────────────────────────────────────────────────────────

function PowerTab({ data }: { data: Analytics }) {
  const { t } = useLang()
  return (
    <div className="space-y-6">
      {/* Hourly power */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-4">{t('chartPower24')}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data.hourlyPower} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="pg1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="hour" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={3} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} unit="W" />
            <Tooltip {...tooltipStyle} formatter={(v) => [`${v} W`, t('statPower')]} />
            <Area type="monotone" dataKey="watts" stroke="#3b82f6" strokeWidth={2} fill="url(#pg1)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Activity by hour of day */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-1">{t('chartByHour')}</h3>
        <p className="text-xs text-slate-500 mb-4">{t('chartByHourDesc')}</p>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={data.byHour} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="hour" tick={{ fill: '#94a3b8', fontSize: 9 }} interval={3} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <Tooltip {...tooltipStyle} formatter={(v) => [`${v}`, t('on')]} />
            <Bar dataKey="cnt" fill="#f59e0b" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

// ── Activity tab ──────────────────────────────────────────────────────────────

function ActivityTab({ data }: { data: Analytics }) {
  const { t } = useLang()
  return (
    <div className="space-y-6">
      {/* Activity by day (last 30 days) */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-1">{t('chartActivity30')}</h3>
        <p className="text-xs text-slate-500 mb-4">{t('chartActivity30Desc')}</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={data.activityByDay} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 9 }} interval={4} />
            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
            <Tooltip {...tooltipStyle} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
            <Bar dataKey="on"    name={t('on')}    fill="#10b981" radius={[2,2,0,0]} stackId="a" />
            <Bar dataKey="off"   name={t('off2')}  fill="#64748b" radius={[0,0,0,0]} stackId="a" />
            <Bar dataKey="scene" name={t('scenes')} fill="#8b5cf6" radius={[2,2,0,0]} stackId="a" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Trigger pie */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-1">{t('chartWhoControls')}</h3>
        <p className="text-xs text-slate-500 mb-4">{t('chartWhoControlsDesc')}</p>
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="w-full sm:w-40 shrink-0" style={{ height: 160 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data.triggerRows.map(r => ({ name: TRIGGER_NAMES[r.triggered_by] ?? r.triggered_by, value: r.cnt }))}
                  cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                  {data.triggerRows.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 w-full">
            {data.triggerRows.map((r, i) => {
              const total = data.triggerRows.reduce((s, x) => s + x.cnt, 0)
              const pct = total ? Math.round((r.cnt / total) * 100) : 0
              return (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                  <span className="text-xs text-slate-300 flex-1">{TRIGGER_NAMES[r.triggered_by] ?? r.triggered_by}</span>
                  <span className="text-xs text-slate-500">{r.cnt} ({pct}%)</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Rooms tab ─────────────────────────────────────────────────────────────────

function RoomsTab({ data }: { data: Analytics }) {
  const { t } = useLang()
  const ROOM_NAMES: Record<string, string> = {
    'living-room': t('roomLivingRoom'), bedroom: t('roomBedroom'), kitchen: t('roomKitchen'),
    hallway: t('roomHallway'), bathroom: t('roomBathroom'), office: t('roomOffice'),
  }
  const roomData = data.byRoom
    .filter(r => r.total > 0)
    .map(r => ({ ...r, name: ROOM_NAMES[r.room] ?? r.room }))
    .sort((a, b) => b.active - a.active)

  return (
    <div className="space-y-6">
      {/* Bar chart */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-1">{t('chartRooms')}</h3>
        <p className="text-xs text-slate-500 mb-4">{t('chartRoomsDesc')}</p>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={roomData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" horizontal={false} />
            <XAxis type="number" tick={{ fill: '#94a3b8', fontSize: 10 }} unit="W" />
            <YAxis type="category" dataKey="name" tick={{ fill: '#e2e8f0', fontSize: 12 }} width={72} />
            <Tooltip {...tooltipStyle} formatter={(v) => [`${v} W`]} />
            <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
            <Bar dataKey="total"  name={t('installed')} fill="#334155" radius={[0,3,3,0]} />
            <Bar dataKey="active" name={t('active')}    fill="#3b82f6" radius={[0,3,3,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Room cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {roomData.map((r, i) => (
          <div key={i} className="bg-slate-800 border border-slate-700 rounded-xl p-3">
            <p className="text-sm font-semibold text-white">{r.name}</p>
            <p className="text-xl font-bold text-blue-400 mt-1">{r.active} <span className="text-xs font-normal text-slate-400">W</span></p>
            <div className="mt-2 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all"
                style={{ width: r.total > 0 ? `${Math.min((r.active / r.total) * 100, 100)}%` : '0%' }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1">{t('outOf')} {r.total} W</p>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Consumers tab ─────────────────────────────────────────────────────────────

function ConsumersTab({ data }: { data: Analytics }) {
  const { t } = useLang()
  const ROOM_NAMES: Record<string, string> = {
    'living-room': t('roomLivingRoom'), bedroom: t('roomBedroom'), kitchen: t('roomKitchen'),
    hallway: t('roomHallway'), bathroom: t('roomBathroom'), office: t('roomOffice'),
  }
  const radarData = data.byRoom
    .filter(r => r.total > 0)
    .map(r => ({ subject: ROOM_NAMES[r.room] ?? r.room, A: r.active, fullMark: r.total }))

  return (
    <div className="space-y-6">
      {/* Top consumers list */}
      <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
        <h3 className="font-bold text-white mb-4">{t('chartTop')}</h3>
        <div className="space-y-2">
          {data.topConsumers.map((d, i) => {
            const maxWatts = data.topConsumers[0]?.watts || 1
            return (
              <div key={d.id} className="flex items-center gap-3">
                <span className="text-xs text-slate-500 w-4 shrink-0">#{i + 1}</span>
                <span className="text-lg shrink-0">{d.icon ?? '⚙️'}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className={`text-sm font-medium truncate ${d.active ? 'text-white' : 'text-slate-400'}`}>{d.name}</span>
                    <span className={`text-sm font-bold shrink-0 ml-2 ${d.active ? 'text-yellow-400' : 'text-slate-500'}`}>{d.watts} W</span>
                  </div>
                  <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${d.active ? 'bg-yellow-500' : 'bg-slate-600'}`}
                      style={{ width: `${(d.watts / maxWatts) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{ROOM_NAMES[d.room] ?? d.room} · {d.active ? t('working') : t('offState')}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Radar by room */}
      {radarData.length >= 3 && (
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-5">
          <h3 className="font-bold text-white mb-4">{t('chartRadar')}</h3>
          <ResponsiveContainer width="100%" height={220}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#334155" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <Radar name={t('active')} dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
              <Tooltip {...tooltipStyle} formatter={(v) => [`${v} W`]} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
