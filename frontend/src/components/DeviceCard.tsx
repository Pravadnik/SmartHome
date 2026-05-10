import { useState } from 'react'
import type { Device } from '@app-types/index'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { Thermometer, Zap, Lock, Unlock, Wifi, Trash2 } from 'lucide-react'
import { useLang } from '../i18n/useTranslation'

interface DeviceCardProps {
  device: Device
  onOpenProfile?: (id: string) => void
}

const DEVICE_ICONS: Record<string, string> = {
  light: '💡',
  thermostat: '❄️',
  lock: '🔒',
  camera: '📹',
  speaker: '🔊',
  plug: '🔌',
  sensor: '📊',
}

const DEVICE_GLOW: Record<string, string> = {
  light:      'shadow-yellow-500/20',
  thermostat: 'shadow-blue-500/20',
  lock:       'shadow-red-500/20',
  camera:     'shadow-purple-500/20',
  speaker:    'shadow-green-500/20',
  plug:       'shadow-orange-500/20',
  sensor:     'shadow-teal-500/20',
}

const DEVICE_COLORS: Record<string, string> = {
  light:      'from-yellow-500/20 to-orange-500/10 border-yellow-500/40',
  thermostat: 'from-blue-500/20 to-cyan-500/10 border-blue-500/40',
  lock:       'from-red-500/20 to-pink-500/10 border-red-500/40',
  camera:     'from-purple-500/20 to-violet-500/10 border-purple-500/40',
  speaker:    'from-green-500/20 to-emerald-500/10 border-green-500/40',
  plug:       'from-orange-500/20 to-amber-500/10 border-orange-500/40',
  sensor:     'from-teal-500/20 to-cyan-500/10 border-teal-500/40',
}

export const DeviceCard = ({ device, onOpenProfile }: DeviceCardProps) => {
  const { t } = useLang()
  const { toggleDevice, deleteDevice } = useSmartHomeStore()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const icon        = DEVICE_ICONS[device.type] ?? '⚙️'
  const activeColors = DEVICE_COLORS[device.type] ?? 'from-slate-500/20 to-slate-500/10 border-slate-500/40'
  const glowClass   = DEVICE_GLOW[device.type] ?? 'shadow-slate-500/20'

  if (confirmDelete) {
    return (
      <div className="rounded-2xl p-4 border border-red-800 bg-red-950/50 flex flex-col items-center justify-center gap-3 min-h-[150px] animate-fadeIn">
        <p className="text-white text-sm font-medium text-center">{t('confirmDeleteMsg')} «{device.name}»?</p>
        <div className="flex gap-2 w-full">
          <button
            onClick={() => setConfirmDelete(false)}
            className="flex-1 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs font-medium transition"
          >
            {t('cancel')}
          </button>
          <button
            onClick={() => deleteDevice(device.id)}
            className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition"
          >
            {t('delete')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`group rounded-2xl p-4 border transition-all duration-300 ${
        device.status
          ? `bg-gradient-to-br ${activeColors} shadow-lg ${glowClass} hover:scale-[1.02]`
          : 'bg-slate-800/60 border-slate-700/60 opacity-70 hover:opacity-90 hover:scale-[1.01]'
      }`}
    >
      {/* Top row */}
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl transition-all duration-300 ${
          device.status ? 'bg-white/10 scale-110' : 'bg-slate-700/50 grayscale opacity-60'
        }`}>
          {icon}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setConfirmDelete(true)}
            className="opacity-0 group-hover:opacity-100 active:opacity-100 p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-900/30 transition-all"
            title={t('delete')}
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => toggleDevice(device.id, !device.status)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-all duration-300 focus:outline-none ${
              device.status ? 'bg-accent shadow-sm shadow-accent/50' : 'bg-slate-600'
            }`}
            aria-label={device.status ? t('turnOff') : t('turnOn')}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-300 ${
                device.status ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Name + status */}
      <h3
        className="font-semibold text-white text-sm leading-tight mb-1 cursor-pointer hover:text-accent transition-colors truncate"
        onClick={() => onOpenProfile?.(device.id)}
      >{device.name}</h3>

      <div className="flex items-center gap-1.5 mb-3">
        <span className={`w-1.5 h-1.5 rounded-full ${device.status ? 'bg-accent animate-pulse' : 'bg-slate-600'}`} />
        <p className={`text-xs font-medium ${device.status ? 'text-accent' : 'text-slate-500'}`}>
          {device.status ? t('deviceOn') : t('deviceOff')}
        </p>
      </div>

      {/* Extra info */}
      <div className="space-y-1.5 border-t border-white/5 pt-3">
        {device.power !== undefined && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Zap size={11} className="text-yellow-400 shrink-0" />
            <span>{device.power} W</span>
          </div>
        )}
        {device.temperature !== undefined && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Thermometer size={11} className="text-red-400 shrink-0" />
            <span>{device.temperature}°C{device.humidity !== undefined ? ` · ${device.humidity}%` : ''}</span>
          </div>
        )}
        {device.type === 'lock' && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            {device.status ? <Lock size={11} className="text-red-400 shrink-0" /> : <Unlock size={11} className="text-green-400 shrink-0" />}
            <span>{device.status ? t('locked') : t('unlocked')}</span>
          </div>
        )}
        {device.type === 'camera' && (
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Wifi size={11} className={`shrink-0 ${device.status ? 'text-green-400' : 'text-slate-500'}`} />
            <span>{device.status ? t('recording') : t('noRecording')}</span>
          </div>
        )}
      </div>
    </div>
  )
}
