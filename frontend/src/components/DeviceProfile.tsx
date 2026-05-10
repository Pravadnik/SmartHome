import { useEffect, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Zap, Thermometer, Lock, Unlock, Wifi, Power, ToggleLeft, ToggleRight, Trash2, ArrowLeft, Pencil, Check, X, Radio } from 'lucide-react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import client from '@services/api'
import type { Device } from '@app-types/index'
import { useLang } from '../i18n/useTranslation'

interface Stats {
  onCount: number
  offCount: number
  todayKwh: number
  totalEvents: number
}
interface HourlyPoint { hour: string; watts: number }
interface HistoryItem { action: string; triggered_by: string; created_at: string }

interface ProfileData {
  device: Device
  stats: Stats
  hourly: HourlyPoint[]
  history: HistoryItem[]
}

interface Props {
  deviceId: string
  onClose: () => void
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  turned_on:  { label: 'Включено',      color: 'text-green-400' },
  turned_off: { label: 'Выключено',     color: 'text-slate-400' },
  scene_run:  { label: 'Сцена',         color: 'text-purple-400' },
  locked:     { label: 'Заблокировано', color: 'text-blue-400' },
  unlocked:   { label: 'Разблокировано',color: 'text-yellow-400' },
}

const TRIGGER_LABELS: Record<string, string> = {
  user: 'Пользователь', schedule: 'Расписание', websocket: 'WS', api: 'API', scene: 'Сцена',
}

export function DeviceProfile({ deviceId, onClose }: Props) {
  const { t } = useLang()
  const [data, setData] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editForm, setEditForm] = useState({ name: '', icon: '', power: '', room: '' })
  const { toggleDevice, deleteDevice, updateDevice, devices, rooms } = useSmartHomeStore()

  // Следим за live-обновлениями устройства из store
  const liveDevice = devices.find((d) => d.id === deviceId)

  useEffect(() => {
    client.get(`/devices/${deviceId}/stats`)
      .then((r) => setData(r.data))
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [deviceId])

  if (loading) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!data) return null

  const device = liveDevice ?? data.device
  const { stats, hourly, history } = data

  const hasEnergy = device.type === 'light' || device.type === 'plug' || device.type === 'thermostat'

  function handleDelete() {
    deleteDevice(device.id)
    onClose()
  }

  function startEdit() {
    setEditForm({
      name: device.name,
      icon: device.icon ?? '',
      power: device.power !== undefined ? String(device.power) : '',
      room: device.room,
    })
    setEditing(true)
  }

  async function saveEdit() {
    setSaving(true)
    try {
      const payload: Partial<Device> & { icon?: string } = {
        name: editForm.name.trim() || device.name,
        room: editForm.room || device.room,
        icon: editForm.icon.trim() || undefined,
        power: editForm.power === 'null' ? undefined : editForm.power !== '' ? Number(editForm.power) : undefined,
      }
      const res = await client.put(`/devices/${device.id}`, payload)
      updateDevice(device.id, res.data.data)
      setEditing(false)
    } catch {
      // keep form open on error
    } finally {
      setSaving(false)
    }
  }

  function formatDate(s: string) {
    return new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  const DEVICE_COLORS: Record<string, string> = {
    light: 'from-yellow-900/40 to-slate-900',
    thermostat: 'from-blue-900/40 to-slate-900',
    lock: 'from-red-900/40 to-slate-900',
    camera: 'from-purple-900/40 to-slate-900',
    plug: 'from-orange-900/40 to-slate-900',
    speaker: 'from-green-900/40 to-slate-900',
    sensor: 'from-teal-900/40 to-slate-900',
  }
  const gradientClass = device.status ? (DEVICE_COLORS[device.type] ?? 'from-slate-800 to-slate-900') : 'from-slate-900 to-slate-900'

  return (
    <div className="min-h-screen bg-primary text-white">
      {/* Header */}
      <div className={`bg-gradient-to-b ${gradientClass} border-b border-slate-700 sticky top-0 z-50 transition-all duration-500`}>
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onClose} className="p-2 hover:bg-slate-700/50 rounded-lg text-slate-400 hover:text-white transition">
            <ArrowLeft size={20} />
          </button>
          <span className="text-2xl">{device.icon ?? '⚙️'}</span>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold text-white leading-none truncate">{device.name}</h1>
            <p className="text-xs text-slate-400 mt-0.5 capitalize">{device.type}</p>
          </div>
          {/* Toggle */}
          <button
            onClick={() => toggleDevice(device.id, !device.status)}
            className={`p-2 rounded-xl transition ${device.status ? 'text-accent' : 'text-slate-500'}`}
          >
            {device.status ? <ToggleRight size={32} /> : <ToggleLeft size={32} />}
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {/* Status card */}
        <div className={`rounded-xl p-5 border transition-all ${device.status ? 'bg-slate-800 border-accent/30' : 'bg-slate-800 border-slate-700'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${device.status ? 'bg-green-400 animate-pulse' : 'bg-slate-600'}`} />
              <span className={`font-semibold ${device.status ? 'text-green-400' : 'text-slate-400'}`}>
                {device.status ? t('deviceOn') : t('deviceOff')}
              </span>
            </div>
            <Power size={20} className={device.status ? 'text-accent' : 'text-slate-600'} />
          </div>

          {/* Device-specific info */}
          <div className="mt-4 grid grid-cols-2 gap-3">
            {device.power !== undefined && (
              <InfoCell icon={<Zap size={16} className="text-yellow-400" />} label={t('powerLabel')} value={`${device.status ? device.power : 0} W`} />
            )}
            {device.temperature !== undefined && (
              <InfoCell icon={<Thermometer size={16} className="text-blue-400" />} label={t('temperature')} value={`${device.temperature}°C`} />
            )}
            {device.humidity !== undefined && (
              <InfoCell icon={<span className="text-cyan-400 text-sm">💧</span>} label={t('humidity')} value={`${device.humidity}%`} />
            )}
            {device.type === 'lock' && (
              <InfoCell
                icon={device.status ? <Lock size={16} className="text-red-400" /> : <Unlock size={16} className="text-green-400" />}
                label={t('locks')}
                value={device.status ? t('locked') : t('unlocked')}
              />
            )}
            {device.type === 'camera' && (
              <InfoCell icon={<Wifi size={16} className={device.status ? 'text-green-400' : 'text-slate-500'} />} label={t('recording')} value={device.status ? t('active') : t('no')} />
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <StatMini label={t('onCount')} value={String(stats.onCount)} color="text-green-400" />
          <StatMini label={t('offCount')} value={String(stats.offCount)} color="text-slate-400" />
          <StatMini label={t('today')} value={`${stats.todayKwh} kWh`} color="text-yellow-400" />
        </div>

        {/* Energy chart */}
        {hasEnergy && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
            <h3 className="font-bold text-white mb-4">⚡ {t('consumption24h')}</h3>
            <ResponsiveContainer width="100%" height={160}>
              <AreaChart data={hourly} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="devGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="hour" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={3} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} unit="W" />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  labelStyle={{ color: '#e2e8f0' }}
                  formatter={(v) => [`${v} W`, t('powerLabel')]}
                />
                <Area type="monotone" dataKey="watts" stroke="#3b82f6" strokeWidth={2} fill="url(#devGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <div className="bg-slate-800 rounded-xl border border-slate-700">
            <div className="px-5 py-3 border-b border-slate-700">
              <h3 className="font-bold text-white">{t('deviceHistory')}</h3>
            </div>
            <div className="divide-y divide-slate-700/60">
              {history.slice(0, 10).map((h, i) => {
                const info = ACTION_LABELS[h.action] ?? { label: h.action, color: 'text-slate-400' }
                return (
                  <div key={i} className="flex items-center justify-between px-5 py-2.5">
                    <span className={`text-sm font-medium ${info.color}`}>{info.label}</span>
                    <span className="text-xs text-slate-500">{TRIGGER_LABELS[h.triggered_by] ?? h.triggered_by}</span>
                    <span className="text-xs text-slate-500">{formatDate(h.created_at)}</span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Edit form */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-white">{t('editDevice')}</h3>
            {!editing ? (
              <button onClick={startEdit} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm rounded-lg transition">
                <Pencil size={14} /> {t('changeDevice')}
              </button>
            ) : (
              <div className="flex gap-2">
                <button onClick={() => setEditing(false)} className="p-1.5 rounded-lg bg-slate-700 text-slate-400 hover:text-white transition"><X size={16} /></button>
                <button onClick={saveEdit} disabled={saving} className="flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-blue-500 text-white text-sm rounded-lg transition disabled:opacity-50">
                  <Check size={14} /> {saving ? t('saving2') : t('save')}
                </button>
              </div>
            )}
          </div>

          {editing ? (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">{t('name')}</label>
                <input
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">{t('icon')} (emoji)</label>
                  <input
                    value={editForm.icon}
                    onChange={(e) => setEditForm({ ...editForm, icon: e.target.value })}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                    placeholder="💡"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400 mb-1 block">{t('powerLabel')} (W)</label>
                  <div className="relative">
                    <input
                      type={editForm.power === 'null' ? 'text' : 'number'}
                      value={editForm.power === 'null' ? '' : editForm.power}
                      onChange={(e) => setEditForm({ ...editForm, power: e.target.value })}
                      disabled={editForm.power === 'null'}
                      className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 pr-16 text-white text-sm focus:outline-none focus:border-accent disabled:opacity-40"
                      placeholder={editForm.power === 'null' ? t('noDataValue') : '0'}
                      min={0}
                    />
                    <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex gap-1">
                      {editForm.power === 'null' ? (
                        <button
                          type="button"
                          onClick={() => setEditForm({ ...editForm, power: '' })}
                          className="px-2 py-0.5 text-xs bg-accent/20 text-accent rounded hover:bg-accent/30 transition"
                        >
                          {t('setPower')}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditForm({ ...editForm, power: 'null' })}
                          className="px-2 py-0.5 text-xs bg-red-900/40 text-red-400 rounded hover:bg-red-900/60 transition"
                        >
                          {t('resetPower')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">{t('roomRequired')}</label>
                <select
                  value={editForm.room}
                  onChange={(e) => setEditForm({ ...editForm, room: e.target.value })}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                >
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>{r.icon} {r.name}</option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-y-2 text-sm">
              <span className="text-slate-400">{t('name')}</span><span className="text-white">{device.name}</span>
              <span className="text-slate-400">{t('icon')}</span><span className="text-white">{device.icon ?? '—'}</span>
              {device.power !== undefined && <><span className="text-slate-400">{t('powerLabel')}</span><span className="text-white">{device.power} W</span></>}
              <span className="text-slate-400">{t('roomRequired')}</span><span className="text-white">{rooms.find(r => r.id === device.room)?.name ?? device.room}</span>
            </div>
          )}
        </div>

        {/* PZEM block */}
        <PzemBlock device={device} onUpdate={d => updateDevice(d.id, d)} />

        {/* Danger zone */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
          <h3 className="font-bold text-white mb-3">{t('deviceControl')}</h3>
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="flex items-center gap-2 px-4 py-2 bg-red-900/30 hover:bg-red-900/50 border border-red-800 text-red-400 text-sm rounded-lg transition"
            >
              <Trash2 size={15} /> {t('deleteDevice')}
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <p className="text-sm text-slate-300 flex-1">{t('confirmDeleteMsg')} «{device.name}»?</p>
              <button onClick={() => setConfirmDelete(false)} className="px-3 py-1.5 bg-slate-700 text-slate-300 text-sm rounded-lg">{t('cancel')}</button>
              <button onClick={handleDelete} className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white text-sm rounded-lg transition">{t('delete')}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function InfoCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-sm font-semibold text-white">{value}</p>
      </div>
    </div>
  )
}

function StatMini({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="bg-slate-700/50 rounded-xl p-3 text-center border border-slate-700">
      <p className={`text-xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-slate-400 mt-0.5">{label}</p>
    </div>
  )
}

// ── PZEM block ────────────────────────────────────────────────────────────────

function PzemBlock({ device, onUpdate }: { device: Device; onUpdate: (d: Device) => void }) {
  const { t } = useLang()
  const [topic, setTopic]     = useState(device.mqttTopic ?? '')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving]   = useState(false)

  const hasPzem = device.voltage !== undefined || device.currentA !== undefined || device.energyKwh !== undefined

  async function saveTopic() {
    setSaving(true)
    try {
      const res = await client.put(`/devices/${device.id}/mqtt`, { mqtt_topic: topic.trim() || null })
      onUpdate(res.data.device)
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-white flex items-center gap-2">
          <Radio size={16} className="text-green-400" /> {t('pzemCounter')}
        </h3>
        {!editing ? (
          <button onClick={() => setEditing(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm rounded-lg transition">
            <Pencil size={13} /> {t('pzemSetup')}
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => { setEditing(false); setTopic(device.mqttTopic ?? '') }} className="p-1.5 rounded-lg bg-slate-700 text-slate-400 hover:text-white transition"><X size={15} /></button>
            <button onClick={saveTopic} disabled={saving} className="flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-blue-500 text-white text-sm rounded-lg transition disabled:opacity-50">
              <Check size={13} /> {saving ? t('saving2') : t('save')}
            </button>
          </div>
        )}
      </div>

      {/* Live данные счётчика */}
      {hasPzem && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          {device.power !== undefined && (
            <div className="bg-yellow-900/20 border border-yellow-800/40 rounded-lg p-2.5 text-center">
              <p className="text-yellow-400 font-bold text-lg">{device.power} <span className="text-xs font-normal">W</span></p>
              <p className="text-xs text-slate-400 mt-0.5">{t('powerLabel')}</p>
            </div>
          )}
          {device.voltage !== undefined && (
            <div className="bg-blue-900/20 border border-blue-800/40 rounded-lg p-2.5 text-center">
              <p className="text-blue-400 font-bold text-lg">{device.voltage} <span className="text-xs font-normal">V</span></p>
              <p className="text-xs text-slate-400 mt-0.5">{t('voltageLabel')}</p>
            </div>
          )}
          {device.currentA !== undefined && (
            <div className="bg-orange-900/20 border border-orange-800/40 rounded-lg p-2.5 text-center">
              <p className="text-orange-400 font-bold text-lg">{device.currentA} <span className="text-xs font-normal">A</span></p>
              <p className="text-xs text-slate-400 mt-0.5">{t('currentLabel')}</p>
            </div>
          )}
          {device.energyKwh !== undefined && (
            <div className="bg-green-900/20 border border-green-800/40 rounded-lg p-2.5 text-center">
              <p className="text-green-400 font-bold text-lg">{device.energyKwh} <span className="text-xs font-normal">kWh</span></p>
              <p className="text-xs text-slate-400 mt-0.5">{t('energyLabel')}</p>
            </div>
          )}
          {device.frequency !== undefined && (
            <div className="bg-purple-900/20 border border-purple-800/40 rounded-lg p-2.5 text-center">
              <p className="text-purple-400 font-bold text-lg">{device.frequency} <span className="text-xs font-normal">Hz</span></p>
              <p className="text-xs text-slate-400 mt-0.5">{t('frequencyLabel')}</p>
            </div>
          )}
          {device.powerFactor !== undefined && (
            <div className="bg-slate-700/40 border border-slate-600 rounded-lg p-2.5 text-center">
              <p className="text-slate-300 font-bold text-lg">{device.powerFactor}</p>
              <p className="text-xs text-slate-400 mt-0.5">{t('powerFactorLabel')}</p>
            </div>
          )}
        </div>
      )}

      {/* MQTT топик */}
      {editing ? (
        <div className="space-y-2">
          <label className="text-xs text-slate-400 block">{t('pzemTopicLabel')}</label>
          <input
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="smarthome/pzem/kitchen"
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-accent"
          />
          <p className="text-xs text-slate-500">
            {t('pzemDataFormat')}: <code className="text-slate-400">{'{"power":60,"voltage":220,"current":0.27,"energy":1.5}'}</code><br />
            Tasmota: <code className="text-slate-400">{'{"PZEM004T":{"Voltage":220,"Current":0.27,"Power":60}}'}</code>
          </p>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm">
          <Radio size={13} className={device.mqttTopic ? 'text-green-400' : 'text-slate-500'} />
          {device.mqttTopic ? (
            <span className="font-mono text-green-300 text-xs bg-green-900/20 border border-green-800/30 px-2 py-1 rounded">{device.mqttTopic}</span>
          ) : (
            <span className="text-slate-500 text-xs">{t('pzemNotConfigured')}</span>
          )}
        </div>
      )}
    </div>
  )
}
