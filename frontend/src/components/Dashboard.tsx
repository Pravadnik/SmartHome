import { useEffect, useState } from 'react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { Zap, Thermometer, Lock, Wifi, Eye, EyeOff, Settings2, X, Plus, ChevronUp, ChevronDown } from 'lucide-react'
import { FloorPlan } from './FloorPlan'
import { EnergyChart } from './EnergyChart'
import { ScenesList } from './ScenesList'
import { SchedulesPanel, NotificationsPanel, HistoryPanel } from './AdvancedFeatures'
import { RoomSection } from './RoomSection'
import { AddDeviceModal } from './AddDeviceModal'
import { PzemGlobalWidget } from './PzemGlobalWidget'
import { WeatherWidget as RealWeatherWidget } from './WeatherWidget'
import { useLang } from '../i18n/useTranslation'

// ── Widget config ─────────────────────────────────────────────────────────────

export type WidgetId =
  | 'clock' | 'weather' | 'quick' | 'stats'
  | 'floorplan' | 'rooms' | 'energy' | 'pzem'
  | 'scenes' | 'schedules' | 'notifications' | 'history'

interface WidgetConfig {
  id: WidgetId
  label?: string  // kept for backward-compat with localStorage, overridden by t() at render
  visible: boolean
}

// full-width widgets rendered separately from the 3-col top grid
const FULL_WIDTH: WidgetId[] = ['stats', 'floorplan', 'rooms', 'energy', 'pzem', 'scenes', 'schedules', 'notifications', 'history']

// Widget labels are translated in WidgetGroup using t()

const DEFAULT_ORDER: WidgetId[] = [
  'clock', 'weather', 'quick',
  'stats', 'floorplan', 'rooms', 'energy', 'pzem',
  'scenes', 'schedules', 'notifications', 'history',
]

function loadConfig(): WidgetConfig[] {
  try {
    const saved = localStorage.getItem('dashboard-widgets-v2')
    if (saved) {
      const parsed: WidgetConfig[] = JSON.parse(saved)
      // merge new widgets that weren't saved yet
      const ids = new Set(parsed.map(w => w.id))
      DEFAULT_ORDER.forEach(id => {
        if (!ids.has(id)) parsed.push({ id, visible: true })
      })
      return parsed
    }
  } catch { /* ignore */ }
  return DEFAULT_ORDER.map(id => ({ id, visible: true }))
}

function saveConfig(cfg: WidgetConfig[]) {
  localStorage.setItem('dashboard-widgets-v2', JSON.stringify(cfg))
}

// ── Small widgets (top grid) ──────────────────────────────────────────────────

function ClockWidget() {
  const { t } = useLang()
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const h = now.getHours()
  const isNight   = h < 6 || h >= 22
  const isEvening = h >= 18 && h < 22
  const greeting  = h < 6 ? t('goodNight') : h < 12 ? t('goodMorning') : h < 18 ? t('goodAfternoon') : t('goodEvening')
  const timeStr   = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
  const dateStr   = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })
  const bgClass   = isNight ? 'from-indigo-950 to-slate-900' : isEvening ? 'from-orange-950 to-slate-900' : 'from-blue-950 to-slate-900'

  return (
    <div className={`rounded-2xl p-5 border border-white/5 bg-gradient-to-br ${bgClass} flex flex-col justify-between min-h-[150px] relative overflow-hidden`}>
      {/* Background glow */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.03] to-transparent pointer-events-none" />
      <div className="flex items-start justify-between relative">
        <div>
          <p className="text-slate-400 text-xs mb-1.5 font-medium">{greeting}</p>
          <p className="text-5xl font-bold text-white tabular-nums tracking-tight">{timeStr}</p>
        </div>
        <span className="text-4xl drop-shadow-lg">{isNight ? '🌙' : isEvening ? '🌆' : '☀️'}</span>
      </div>
      <p className="text-slate-400 text-sm capitalize mt-4 relative">{dateStr}</p>
    </div>
  )
}

function WeatherWidget() {
  return <RealWeatherWidget />
}

function QuickActionsWidget() {
  const { t } = useLang()
  const { devices, toggleDevice, scenes, executeScene } = useSmartHomeStore()
  const allLights  = devices.filter(d => d.type === 'light')
  const anyLightOn = allLights.some(d => d.status)

  return (
    <div className="rounded-2xl p-4 border border-slate-700/60 bg-slate-800/80">
      <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-widest mb-3">{t('quickActions')}</p>
      <div className="grid grid-cols-2 gap-2">
        <QuickBtn icon="💡" label={anyLightOn ? t('allLightsOff') : t('allLightsOn')} active={anyLightOn}
          onClick={() => allLights.forEach(d => toggleDevice(d.id, !anyLightOn))} />
        {scenes.slice(0, 3).map(s => (
          <QuickBtn key={s.id} icon="🎬" label={s.name} active={false} onClick={() => executeScene(s.id)} />
        ))}
      </div>
    </div>
  )
}

function QuickBtn({ icon, label, active, onClick }: { icon: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all active:scale-95 ${
      active ? 'bg-accent/20 border-accent/40 text-white shadow-sm shadow-accent/20' : 'bg-slate-700/40 border-slate-600/60 text-slate-300 hover:bg-slate-700 hover:border-slate-500'
    }`}>
      <span className="text-base shrink-0">{icon}</span>
      <span className="truncate text-xs font-medium">{label}</span>
    </button>
  )
}

interface PzemLive { power?: number; voltage?: number; currentA?: number; energyKwh?: number }

// Singleton PZEM live state shared across components in the same render
let _pzemLive: PzemLive = {}
let _pzemListeners: Array<(d: PzemLive) => void> = []

export function notifyPzemUpdate(d: PzemLive) {
  _pzemLive = d
  _pzemListeners.forEach(fn => fn(d))
}

function usePzemLive(): PzemLive {
  const [data, setData] = useState<PzemLive>(_pzemLive)
  useEffect(() => {
    _pzemListeners.push(setData)
    return () => { _pzemListeners = _pzemListeners.filter(fn => fn !== setData) }
  }, [])
  return data
}

function StatsWidget() {
  const { t } = useLang()
  const { devices } = useSmartHomeStore()
  const pzem = usePzemLive()

  const activeCount  = devices.filter(d => d.status).length
  const totalCount   = devices.length
  const devicesPower = devices.filter(d => d.status && d.power).reduce((s, d) => s + (d.power ?? 0), 0)

  // Use real PZEM reading if available, fallback to sum of device.power
  const livePower   = pzem.power   !== undefined ? pzem.power   : devicesPower
  const liveVoltage = pzem.voltage !== undefined ? pzem.voltage : null
  const liveEnergy  = pzem.energyKwh !== undefined ? pzem.energyKwh : null
  const fromPzem    = pzem.power !== undefined

  const thermostat  = devices.find(d => d.type === 'thermostat' && d.status)
  const locksLocked = devices.filter(d => d.type === 'lock' && d.status).length
  const locksTotal  = devices.filter(d => d.type === 'lock').length

  const stats = [
    {
      icon: <Wifi size={18} className={activeCount > 0 ? 'text-green-400' : 'text-slate-500'} />,
      label: t('online2'), value: `${activeCount}/${totalCount}`, sub: t('devices'),
    },
    {
      icon: <Zap size={18} className={fromPzem ? 'text-green-400' : 'text-yellow-400'} />,
      label: fromPzem ? t('pzemLoad') : t('power'),
      value: `${livePower}`,
      sub: liveVoltage ? `${liveVoltage} V · ${liveEnergy ?? '—'} kWh` : t('wattNow'),
    },
    {
      icon: <Thermometer size={18} className="text-blue-400" />,
      label: t('temperature'),
      value: thermostat?.temperature !== undefined ? `${thermostat.temperature}°C` : '—',
      sub: thermostat ? `${thermostat.humidity ?? '—'}%` : t('noData'),
    },
    {
      icon: <Lock size={18} className={locksLocked > 0 ? 'text-accent' : 'text-green-400'} />,
      label: t('locks'),
      value: locksLocked > 0 ? t('locked') : t('unlocked'),
      sub: `${locksLocked}/${locksTotal} ${t('locked')}`,
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {stats.map((s, i) => (
        <div key={i} className="bg-slate-800/80 rounded-2xl border border-slate-700/60 px-4 py-3.5 flex items-center gap-3 hover:bg-slate-800 transition-colors">
          <div className="w-9 h-9 rounded-xl bg-slate-700/60 flex items-center justify-center shrink-0">
            {s.icon}
          </div>
          <div className="min-w-0">
            <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wide truncate">{s.label}</p>
            <p className="text-base font-bold text-white leading-tight mt-0.5">{s.value}</p>
            <p className="text-[11px] text-slate-500 mt-0.5">{s.sub}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// ── Full-width widget renderer ────────────────────────────────────────────────

interface FullWidgetProps {
  id: WidgetId
  onAddRoom: () => void
  onOpenProfile: (id: string) => void
  filterRoom?: string | null
}

function FullWidget({ id, onAddRoom, onOpenProfile, filterRoom }: FullWidgetProps) {
  const { rooms } = useSmartHomeStore()
  const visibleRooms = filterRoom ? rooms.filter(r => r.id === filterRoom) : rooms
  const [showAddDevice, setShowAddDevice] = useState(false)
  const { t } = useLang()

  switch (id) {
    case 'stats':
      return <StatsWidget />
    case 'floorplan':
      return <FloorPlan />
    case 'rooms':
      return (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-white">{t('roomsTitle')}</h2>
            <div className="flex gap-2">
              <button onClick={() => setShowAddDevice(true)} className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-lg transition border border-slate-600">
                <Plus size={16} /> {t('deviceBtn')}
              </button>
              <button onClick={onAddRoom} className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition">
                <Plus size={16} /> {t('roomBtn')}
              </button>
            </div>
          </div>
          {visibleRooms.map(room => <RoomSection key={room.id} room={room} onOpenProfile={onOpenProfile} />)}
          {showAddDevice && <AddDeviceModal onClose={() => setShowAddDevice(false)} />}
        </div>
      )
    case 'energy':
      return (
        <div>
          <h2 className="text-2xl font-bold text-white mb-6">{t('energyTitle')}</h2>
          <EnergyChart />
        </div>
      )
    case 'pzem':
      return <PzemGlobalWidget />
    case 'scenes':
      return <ScenesList />
    case 'schedules':
      return <SchedulesPanel />
    case 'notifications':
      return <NotificationsPanel />
    case 'history':
      return <HistoryPanel />
    default:
      return null
  }
}

// ── Customize modal ───────────────────────────────────────────────────────────

function CustomizeModal({ config, onSave, onClose }: {
  config: WidgetConfig[]
  onSave: (cfg: WidgetConfig[]) => void
  onClose: () => void
}) {
  const { t } = useLang()
  const [local, setLocal] = useState<WidgetConfig[]>([...config])

  function toggleVisible(idx: number) {
    setLocal(prev => prev.map((w, i) => i === idx ? { ...w, visible: !w.visible } : w))
  }

  function moveUp(idx: number) {
    if (idx === 0) return
    setLocal(prev => {
      const next = [...prev]
      ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
      return next
    })
  }

  function moveDown(idx: number) {
    setLocal(prev => {
      if (idx >= prev.length - 1) return prev
      const next = [...prev]
      ;[next[idx], next[idx + 1]] = [next[idx + 1], next[idx]]
      return next
    })
  }

  const smallWidgets = local.filter(w => !FULL_WIDTH.includes(w.id))
  const fullWidgets  = local.filter(w =>  FULL_WIDTH.includes(w.id))

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-sm max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700 shrink-0">
          <h2 className="font-bold text-white flex items-center gap-2">
            <Settings2 size={18} className="text-accent" /> {t('configureDashboard')}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={20} /></button>
        </div>

        <div className="overflow-y-auto p-4 space-y-5 flex-1">

          <WidgetGroup
            label={t('topWidgets')}
            items={smallWidgets}
            allItems={local}
            onToggle={toggleVisible}
            onMoveUp={moveUp}
            onMoveDown={moveDown}
          />

          <WidgetGroup
            label={t('fullWidgets')}
            items={fullWidgets}
            allItems={local}
            onToggle={toggleVisible}
            onMoveUp={moveUp}
            onMoveDown={moveDown}
          />
        </div>

        <div className="flex gap-3 px-5 py-4 border-t border-slate-700 shrink-0">
          <button onClick={onClose} className="flex-1 py-2 bg-slate-700 text-slate-300 text-sm rounded-xl hover:bg-slate-600 transition">{t('cancel')}</button>
          <button onClick={() => { onSave(local); onClose() }} className="flex-1 py-2 bg-accent text-white text-sm rounded-xl hover:bg-blue-500 transition">{t('save')}</button>
        </div>
      </div>
    </div>
  )
}

function WidgetGroup({ label, items, allItems, onToggle, onMoveUp, onMoveDown }: {
  label: string
  items: WidgetConfig[]
  allItems: WidgetConfig[]
  onToggle: (globalIdx: number) => void
  onMoveUp: (globalIdx: number) => void
  onMoveDown: (globalIdx: number) => void
}) {
  const { t } = useLang()
  const widgetLabels: Record<WidgetId, string> = {
    clock:         `🕐 ${t('widgetClock')}`,
    weather:       `🌤 ${t('widgetWeather')}`,
    quick:         `⚡ ${t('widgetQuick')}`,
    stats:         `📊 ${t('widgetStats')}`,
    floorplan:     `🏠 ${t('widgetFloorplan')}`,
    rooms:         `🏘️ ${t('widgetRooms')}`,
    energy:        `⚡ ${t('widgetEnergy')}`,
    pzem:          `🔌 ${t('widgetPzem')}`,
    scenes:        `🎬 ${t('widgetScenes')}`,
    schedules:     `⏰ ${t('widgetSchedules')}`,
    notifications: `🔔 ${t('widgetNotifications')}`,
    history:       `📋 ${t('widgetHistory')}`,
  }
  return (
    <div>
      <p className="text-[11px] text-slate-500 uppercase tracking-wider font-medium mb-2">{label}</p>
      <div className="space-y-1.5">
        {items.map((w, localIdx) => {
          const globalIdx = allItems.findIndex(x => x.id === w.id)
          const isFirst = localIdx === 0
          const isLast  = localIdx === items.length - 1
          return (
            <div
              key={w.id}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border transition-all ${
                w.visible ? 'bg-slate-700 border-slate-600' : 'bg-slate-800 border-slate-700 opacity-50'
              }`}
            >
              {/* Move buttons */}
              <div className="flex flex-col gap-0.5 shrink-0">
                <button
                  onClick={() => onMoveUp(globalIdx)}
                  disabled={isFirst}
                  className="p-0.5 rounded hover:bg-slate-600 text-slate-400 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed transition"
                >
                  <ChevronUp size={14} />
                </button>
                <button
                  onClick={() => onMoveDown(globalIdx)}
                  disabled={isLast}
                  className="p-0.5 rounded hover:bg-slate-600 text-slate-400 hover:text-white disabled:opacity-20 disabled:cursor-not-allowed transition"
                >
                  <ChevronDown size={14} />
                </button>
              </div>

              <span className="flex-1 text-sm font-medium text-white">{widgetLabels[w.id] ?? w.label}</span>

              {/* Visible toggle */}
              <button
                onClick={() => onToggle(globalIdx)}
                className={`p-1.5 rounded-lg transition ${w.visible ? 'text-accent hover:bg-slate-600' : 'text-slate-500 hover:bg-slate-700'}`}
                title={w.visible ? t('hide') : t('show')}
              >
                {w.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── Main Dashboard ────────────────────────────────────────────────────────────

interface DashboardProps {
  onAddRoom: () => void
  onOpenProfile: (id: string) => void
  filterRoom?: string | null
}

export const Dashboard = ({ onAddRoom, onOpenProfile, filterRoom }: DashboardProps) => {
  const { t } = useLang()
  const [config, setConfig] = useState<WidgetConfig[]>(loadConfig)
  const [showCustomize, setShowCustomize] = useState(false)

  function handleSave(cfg: WidgetConfig[]) {
    setConfig(cfg)
    saveConfig(cfg)
  }

  const smallVisible = config.filter(w => !FULL_WIDTH.includes(w.id) && w.visible)
  const fullVisible  = config.filter(w =>  FULL_WIDTH.includes(w.id) && w.visible)

  // На мобиле при выборе комнаты — показываем только виджет rooms
  const effectiveFull = filterRoom
    ? fullVisible.filter(w => w.id === 'rooms')
    : fullVisible

  return (
    <div className="space-y-8">
      {/* Customize button — только на десктопе */}
      <div className="hidden md:flex justify-end -mb-4">
        <button
          onClick={() => setShowCustomize(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition"
        >
          <Settings2 size={14} /> {t('customizeDashboard')}
        </button>
      </div>

      {/* Small top widgets — скрываем при фильтре по комнате */}
      {!filterRoom && smallVisible.length > 0 && (
        <div className={`grid gap-4 ${
          smallVisible.length === 1 ? 'grid-cols-1' :
          smallVisible.length === 2 ? 'grid-cols-1 sm:grid-cols-2' :
          'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}>
          {smallVisible.map(w => (
            <div key={w.id}>
              {w.id === 'clock'   && <ClockWidget />}
              {w.id === 'weather' && <WeatherWidget />}
              {w.id === 'quick'   && <QuickActionsWidget />}
            </div>
          ))}
        </div>
      )}

      {/* Full-width sections in user order */}
      {effectiveFull.map(w => (
        <div key={w.id}>
          <FullWidget id={w.id} onAddRoom={onAddRoom} onOpenProfile={onOpenProfile} filterRoom={filterRoom} />
        </div>
      ))}

      {showCustomize && (
        <CustomizeModal config={config} onSave={handleSave} onClose={() => setShowCustomize(false)} />
      )}
    </div>
  )
}

export { StatsWidget as StatsRow }
