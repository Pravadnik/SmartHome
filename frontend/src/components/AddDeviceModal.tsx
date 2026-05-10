import { useState } from 'react'
import { X, Check, Cpu, Radio } from 'lucide-react'
import client from '@services/api'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import type { Device, DeviceType } from '@app-types/index'
import { useLang } from '../i18n/useTranslation'


const ICON_PRESETS = ['💡', '❄️', '🔒', '📹', '🔊', '🔌', '📡', '🌡️', '💨', '🚿', '🪟', '🌿', '☀️', '🔥', '⚡', '🎵', '🖥️', '🚗']

interface Props {
  roomId?: string
  onClose: () => void
  onAdded?: (device: Device) => void
}

export function AddDeviceModal({ roomId, onClose, onAdded }: Props) {
  const { t } = useLang()
  const { addDevice, rooms } = useSmartHomeStore()

  const DEVICE_TYPES: { value: DeviceType; label: string; defaultIcon: string }[] = [
    { value: 'light',      label: t('dtLight'),      defaultIcon: '💡' },
    { value: 'thermostat', label: t('dtThermostat'), defaultIcon: '❄️' },
    { value: 'lock',       label: t('dtLock'),       defaultIcon: '🔒' },
    { value: 'camera',     label: t('dtCamera'),     defaultIcon: '📹' },
    { value: 'speaker',    label: t('dtSpeaker'),    defaultIcon: '🔊' },
    { value: 'plug',       label: t('dtPlug'),       defaultIcon: '🔌' },
    { value: 'sensor',     label: t('dtSensor'),     defaultIcon: '📡' },
  ]

  const FALLBACK_ROOMS = [
    { id: 'living-room', name: t('roomLivingRoom'), icon: '🛋️' },
    { id: 'bedroom',     name: t('roomBedroom'),    icon: '🛏️' },
    { id: 'kitchen',     name: t('roomKitchen'),    icon: '🍳' },
    { id: 'hallway',     name: t('roomHallway'),    icon: '🚪' },
    { id: 'bathroom',    name: t('roomBathroom'),   icon: '🚿' },
    { id: 'office',      name: t('roomOffice'),     icon: '💼' },
  ]

  const roomList = rooms.length > 0 ? rooms : FALLBACK_ROOMS

  const [name, setName]         = useState('')
  const [type, setType]         = useState<DeviceType>('light')
  const [room, setRoom]         = useState(roomId ?? roomList[0]?.id ?? 'living-room')
  const [icon, setIcon]         = useState('💡')
  const [power, setPower]       = useState('')
  const [status, setStatus]     = useState(false)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState('')
  const [customIcon, setCustomIcon] = useState(false)
  const [mqttTopic, setMqttTopic]   = useState('')
  const [showPzem, setShowPzem]     = useState(false)

  function handleTypeChange(t: DeviceType) {
    setType(t)
    const preset = DEVICE_TYPES.find(d => d.value === t)
    if (preset) setIcon(preset.defaultIcon)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError(t('nameRequired')); return }
    setSaving(true); setError('')
    try {
      const payload = {
        name: name.trim(),
        type,
        room,
        icon,
        status,
        power: power ? parseFloat(power) : undefined,
      }
      const res = await client.post('/devices', payload)
      const device: Device = res.data.data ?? res.data
      // Save MQTT topic if set
      if (mqttTopic.trim()) {
        await client.put(`/devices/${device.id}/mqtt`, { mqtt_topic: mqttTopic.trim() })
        device.mqttTopic = mqttTopic.trim()
      }
      addDevice(device)
      onAdded?.(device)
      onClose()
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg ?? t('errorAdding'))
    } finally {
      setSaving(false)
    }
  }

  const selectedType = DEVICE_TYPES.find(d => d.value === type)
  const selectedRoom = roomList.find(r => r.id === room)

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md flex flex-col max-h-[95vh] sm:max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700 shrink-0">
          <h2 className="font-bold text-white text-lg flex items-center gap-2">
            <Cpu size={18} className="text-accent" /> {t('addDeviceTitle')}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto p-4 space-y-4 flex-1">

            {/* Device type */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">{t('deviceType')}</label>
              <div className="grid grid-cols-7 gap-1.5">
                {DEVICE_TYPES.map(dt => (
                  <button
                    key={dt.value}
                    type="button"
                    onClick={() => handleTypeChange(dt.value)}
                    title={dt.label}
                    className={`flex flex-col items-center gap-0.5 py-2 rounded-lg border text-xs transition ${
                      type === dt.value
                        ? 'bg-accent/20 border-accent text-white'
                        : 'bg-slate-700/50 border-slate-600 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    <span className="text-lg">{dt.defaultIcon}</span>
                    <span className="leading-tight text-center text-[10px] truncate w-full px-0.5">{dt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="text-xs text-slate-400 mb-1 block">{t('sceneNameLabel')}</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder={`${t('namePlaceholderHint')}: ${selectedType?.label ?? t('deviceFallback')} ${t('roomFallback')} ${selectedRoom?.name ?? ''}`}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
              />
            </div>

            {/* Room */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">{t('roomRequired')}</label>
              <select
                value={room}
                onChange={e => setRoom(e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
              >
                {roomList.map(r => (
                  <option key={r.id} value={r.id}>{r.icon} {r.name}</option>
                ))}
              </select>
            </div>

            {/* Icon */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-slate-400">{t('icon')}</label>
                <button type="button" onClick={() => setCustomIcon(v => !v)} className="text-xs text-accent hover:underline">
                  {customIcon ? t('chooseFromList') : t('enterEmoji')}
                </button>
              </div>
              {customIcon ? (
                <input
                  value={icon}
                  onChange={e => setIcon(e.target.value)}
                  placeholder={t('iconPlaceholder')}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-2xl text-center focus:outline-none focus:border-accent"
                  maxLength={4}
                />
              ) : (
                <div className="grid grid-cols-9 gap-1">
                  {ICON_PRESETS.map(em => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setIcon(em)}
                      className={`text-xl py-1.5 rounded-lg border transition ${
                        icon === em ? 'bg-accent/20 border-accent' : 'bg-slate-700/50 border-slate-600 hover:border-slate-500'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Power (optional, only for relevant types) */}
            {(type === 'light' || type === 'plug' || type === 'speaker') && (
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">{t('powerWatt')}</label>
                <input
                  type="number"
                  value={power}
                  onChange={e => setPower(e.target.value)}
                  placeholder="Например: 60"
                  min="0"
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                />
              </div>
            )}

            {/* PZEM */}
            <div className="border border-slate-600 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPzem(v => !v)}
                className="w-full flex items-center justify-between px-4 py-3 bg-slate-700/50 hover:bg-slate-700 transition text-sm"
              >
                <span className="flex items-center gap-2 text-white font-medium">
                  <Radio size={15} className={mqttTopic ? 'text-green-400' : 'text-slate-400'} />
                  {t('pzemCounter')}
                  {mqttTopic && <span className="text-xs text-green-400 font-mono bg-green-900/20 px-1.5 py-0.5 rounded truncate max-w-[140px]">{mqttTopic}</span>}
                </span>
                <span className="text-slate-400 text-xs">{showPzem ? '▲' : '▼'}</span>
              </button>
              {showPzem && (
                <div className="px-4 py-3 space-y-2 bg-slate-800 border-t border-slate-600">
                  <label className="text-xs text-slate-400 block">{t('mqttTopic')}</label>
                  <input
                    value={mqttTopic}
                    onChange={e => setMqttTopic(e.target.value)}
                    placeholder="smarthome/pzem/kitchen"
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-accent"
                  />
                  <p className="text-xs text-slate-500">
                    {t('pzemDataFormat')}: <code className="text-slate-400">{'{"power":60,"voltage":220,"current":0.27}'}</code>
                  </p>
                </div>
              )}
            </div>

            {/* Initial status toggle */}
            <label className="flex items-center justify-between bg-slate-700/50 rounded-xl px-4 py-3 border border-slate-600 cursor-pointer select-none">
              <span className="text-sm text-white">{t('enableNow')}</span>
              <input type="checkbox" className="sr-only" checked={status} onChange={e => setStatus(e.target.checked)} />
              <div className={`w-10 h-5 rounded-full transition-colors shrink-0 flex items-center px-0.5 ${status ? 'bg-accent' : 'bg-slate-600'}`}>
                <div className={`w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${status ? 'translate-x-5' : 'translate-x-0'}`} />
              </div>
            </label>

            {/* Preview */}
            <div className="bg-slate-700/30 border border-slate-600 rounded-xl p-3 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0 ${status ? 'bg-accent/20' : 'bg-slate-700'}`}>
                {icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{name || t('deviceNamePlaceholder')}</p>
                <p className="text-xs text-slate-400">{selectedType?.label} · {selectedRoom?.icon} {selectedRoom?.name}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${status ? 'bg-green-900/50 text-green-400' : 'bg-slate-700 text-slate-400'}`}>
                {status ? t('deviceOn') : t('deviceOff')}
              </span>
            </div>

            {error && <p className="text-red-400 text-sm bg-red-900/20 rounded-lg px-3 py-2">{error}</p>}
          </div>

          <div className="flex gap-3 px-5 py-4 border-t border-slate-700 shrink-0">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-slate-700 text-slate-300 text-sm rounded-xl hover:bg-slate-600 transition">
              {t('cancel')}
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-accent text-white text-sm font-medium rounded-xl hover:bg-blue-500 transition disabled:opacity-50 flex items-center justify-center gap-2">
              <Check size={16} />
              {saving ? t('adding') : t('addDeviceBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
