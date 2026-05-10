import { useEffect, useState } from 'react'
import { useLang } from '../i18n/useTranslation'
import {
  AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { Zap, TrendingUp, TrendingDown } from 'lucide-react'
import client from '@services/api'

interface HourlyPoint { hour: string; watts: number }
interface DailyPoint  { day: string;  kwh: number  }
interface DevicePoint { name: string; room: string; watts: number; icon: string }

interface EnergyData {
  totalPower: number
  byRoom: Record<string, number>
  hourly: HourlyPoint[]
  daily: DailyPoint[]
  byDevice: DevicePoint[]
}

// ROOM_NAMES built inside component with t()

type Tab = 'hourly' | 'daily'

export function EnergyChart() {
  const { t } = useLang()
  const ROOM_NAMES: Record<string, string> = {
    'living-room': t('roomLivingRoom'),
    bedroom:       t('roomBedroom'),
    kitchen:       t('roomKitchen'),
    hallway:       t('roomHallway'),
    bathroom:      t('roomBathroom'),
    office:        t('roomOffice'),
  }
  const [data, setData] = useState<EnergyData | null>(null)
  const [tab, setTab] = useState<Tab>('hourly')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    client.get('/energy')
      .then((r) => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-6 animate-pulse">
        <div className="h-5 bg-slate-700 rounded w-40 mb-4" />
        <div className="h-48 bg-slate-700 rounded" />
      </div>
    )
  }

  if (!data) return null

  const todayKwh = data.daily[data.daily.length - 1]?.kwh ?? 0
  const yesterdayKwh = data.daily[data.daily.length - 2]?.kwh ?? 0
  const trend = todayKwh - yesterdayKwh
  const trendPct = yesterdayKwh ? Math.abs(Math.round((trend / yesterdayKwh) * 100)) : 0

  const roomEntries = Object.entries(data.byRoom).filter(([, w]) => w > 0)
  const maxRoomPower = Math.max(...roomEntries.map(([, w]) => w), 1)

  return (
    <div className="space-y-4">
      {/* Top stat cards */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label={t('energyNow')}
          value={`${data.totalPower} W`}
          icon={<Zap size={18} className="text-yellow-400" />}
          sub={t('energyTotal')}
        />
        <StatCard
          label={t('energyToday')}
          value={`${todayKwh} kWh`}
          icon={trend >= 0
            ? <TrendingUp size={18} className="text-red-400" />
            : <TrendingDown size={18} className="text-green-400" />}
          sub={`${trend >= 0 ? '+' : '−'}${trendPct}% ${t('energyYesterday')}`}
          subColor={trend >= 0 ? 'text-red-400' : 'text-green-400'}
        />
        <StatCard
          label={t('energyWeek')}
          value={`${data.daily.reduce((s, d) => +(s + d.kwh).toFixed(2), 0)} kWh`}
          icon={<Zap size={18} className="text-blue-400" />}
          sub={t('energy7days')}
        />
        <StatCard
          label={t('energyDevices')}
          value={String(data.byDevice.filter((d) => d.watts > 0).length)}
          icon={<Zap size={18} className="text-accent" />}
          sub={t('energyActive')}
        />
      </div>

      {/* Основной график */}
      <div className="bg-slate-800/80 rounded-2xl border border-slate-700/60 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-white text-sm">{t('energyConsumption')}</h3>
          <div className="flex gap-1 bg-slate-700/80 rounded-xl p-1">
            <TabBtn active={tab === 'hourly'} onClick={() => setTab('hourly')}>{t('energy24h')}</TabBtn>
            <TabBtn active={tab === 'daily'}  onClick={() => setTab('daily')}>{t('energy7dTab')}</TabBtn>
          </div>
        </div>

        <ResponsiveContainer width="100%" height={180}>
          {tab === 'hourly' ? (
            <AreaChart data={data.hourly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="hour" tick={{ fill: '#94a3b8', fontSize: 11 }} interval={3} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit=" W" />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#e2e8f0' }}
                itemStyle={{ color: '#3b82f6' }}
                formatter={(v) => [`${v} W`, t('powerLabel')]}
              />
              <Area type="monotone" dataKey="watts" stroke="#3b82f6" strokeWidth={2} fill="url(#energyGrad)" />
            </AreaChart>
          ) : (
            <BarChart data={data.daily} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="day" tick={{ fill: '#94a3b8', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} unit=" kWh" />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                labelStyle={{ color: '#e2e8f0' }}
                itemStyle={{ color: '#10b981' }}
                formatter={(v) => [`${v} kWh`, t('energyLabel')]}
              />
              <Bar dataKey="kwh" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* По комнатам + топ устройств */}
      <div className="grid sm:grid-cols-2 gap-3">
        {/* По комнатам */}
        <div className="bg-slate-800/80 rounded-2xl border border-slate-700/60 p-4">
          <h3 className="font-bold text-white text-sm mb-3">{t('byRooms')}</h3>
          {roomEntries.length === 0 ? (
            <p className="text-slate-400 text-sm">{t('noActiveDevices')}</p>
          ) : (
            <div className="space-y-3">
              {roomEntries.sort(([,a],[,b]) => b - a).map(([room, watts]) => (
                <div key={room}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-300">{ROOM_NAMES[room] ?? room}</span>
                    <span className="text-white font-medium">{watts} W</span>
                  </div>
                  <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full transition-all"
                      style={{ width: `${(watts / maxRoomPower) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Топ устройств */}
        <div className="bg-slate-800/80 rounded-2xl border border-slate-700/60 p-4">
          <h3 className="font-bold text-white text-sm mb-3">{t('topDevices')}</h3>
          {data.byDevice.length === 0 ? (
            <p className="text-slate-400 text-sm">{t('noData')}</p>
          ) : (
            <div className="space-y-2">
              {data.byDevice.slice(0, 5).map((d, i) => (
                <div key={i} className="flex items-center gap-3 py-1">
                  <span className="text-lg w-7 text-center">{d.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white truncate">{d.name}</p>
                    <p className="text-xs text-slate-400">{ROOM_NAMES[d.room] ?? d.room}</p>
                  </div>
                  <span className={`text-sm font-semibold ${d.watts > 0 ? 'text-yellow-400' : 'text-slate-500'}`}>
                    {d.watts > 0 ? `${d.watts} W` : t('offState')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCard({ label, value, icon, sub, subColor = 'text-slate-400' }: {
  label: string; value: string; icon: React.ReactNode; sub: string; subColor?: string
}) {
  return (
    <div className="bg-slate-800/80 rounded-2xl border border-slate-700/60 p-3.5">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide">{label}</p>
        <div className="w-7 h-7 rounded-lg bg-slate-700/60 flex items-center justify-center">{icon}</div>
      </div>
      <p className="text-lg font-bold text-white leading-none">{value}</p>
      <p className={`text-[11px] mt-1 ${subColor}`}>{sub}</p>
    </div>
  )
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded text-xs font-medium transition ${
        active ? 'bg-accent text-white' : 'text-slate-400 hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}
