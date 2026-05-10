import { useEffect, useState } from 'react'
import { Radio, Settings, X, Check, Zap } from 'lucide-react'
import client from '@services/api'
import { useSocket } from '@hooks/useSocket'
import { notifyPzemUpdate } from './Dashboard'
import { useLang } from '../i18n/useTranslation'

interface PzemReading {
  power?: number
  voltage?: number
  currentA?: number
  energyKwh?: number
  frequency?: number
  powerFactor?: number
  ts?: number
}

export function PzemGlobalWidget() {
  const { t } = useLang()
  const [reading, setReading]     = useState<PzemReading>({})
  const [topic, setTopic]         = useState('')
  const [savedTopic, setSavedTopic] = useState('')
  const [editTopic, setEditTopic] = useState(false)
  const [saving, setSaving]       = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const { socket } = useSocket()

  useEffect(() => {
    client.get('/settings/pzem_global_topic')
      .then(r => { if (r.data.value) { setSavedTopic(r.data.value); setTopic(r.data.value) } })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!socket) return
    socket.on('pzem:global', (data: PzemReading) => {
      setReading(data)
      setLastUpdate(new Date())
      notifyPzemUpdate(data)
    })
    return () => { socket.off('pzem:global') }
  }, [socket])

  async function saveTopic() {
    setSaving(true)
    try {
      await client.put('/settings/pzem_global_topic', { value: topic.trim() })
      setSavedTopic(topic.trim())
      setEditTopic(false)
    } finally {
      setSaving(false)
    }
  }

  const hasData = reading.power !== undefined || reading.voltage !== undefined

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Radio size={16} className={hasData ? 'text-green-400 animate-pulse' : 'text-slate-500'} />
          <h3 className="font-bold text-white text-sm">{t('pzemMain')}</h3>
          {lastUpdate && (
            <span className="text-xs text-slate-500">
              {lastUpdate.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          )}
        </div>
        {!editTopic ? (
          <button
            onClick={() => setEditTopic(true)}
            className="p-1.5 rounded-lg hover:bg-slate-700 text-slate-500 hover:text-white transition"
            title={t('pzemConfigureTopic')}
          >
            <Settings size={14} />
          </button>
        ) : (
          <div className="flex gap-1">
            <button onClick={() => { setEditTopic(false); setTopic(savedTopic) }} className="p-1.5 rounded-lg bg-slate-700 text-slate-400 hover:text-white transition">
              <X size={14} />
            </button>
            <button onClick={saveTopic} disabled={saving} className="p-1.5 rounded-lg bg-accent text-white hover:bg-blue-500 transition disabled:opacity-50">
              <Check size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Topic input */}
      {editTopic && (
        <div className="mb-3 space-y-1">
          <input
            value={topic}
            onChange={e => setTopic(e.target.value)}
            placeholder="smarthome/pzem/main"
            className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-1.5 text-white text-xs font-mono focus:outline-none focus:border-accent"
          />
          <p className="text-xs text-slate-500">{t('pzemTopicDesc')}</p>
        </div>
      )}

      {/* No topic configured */}
      {!savedTopic && !editTopic && (
        <div className="text-center py-4 text-slate-500">
          <Radio size={28} className="mx-auto mb-2 opacity-30" />
          <p className="text-xs">{t('pzemNoTopic')}</p>
          <button onClick={() => setEditTopic(true)} className="mt-2 text-xs text-accent hover:underline">
            {t('pzemConfigure')}
          </button>
        </div>
      )}

      {/* Live readings */}
      {savedTopic && !editTopic && (
        <>
          {!hasData && (
            <div className="text-center py-3 text-slate-500 text-xs">
              <p>{t('pzemWaiting')} <span className="font-mono text-slate-400">{savedTopic}</span></p>
            </div>
          )}
          {hasData && (
            <div className="grid grid-cols-3 gap-2">
              {reading.power !== undefined && (
                <Tile label={t('pzemPower')} value={`${reading.power}`} unit="W" color="text-yellow-400 bg-yellow-900/20 border-yellow-800/40" />
              )}
              {reading.voltage !== undefined && (
                <Tile label={t('pzemVoltage')} value={`${reading.voltage}`} unit="V" color="text-blue-400 bg-blue-900/20 border-blue-800/40" />
              )}
              {reading.currentA !== undefined && (
                <Tile label={t('pzemCurrent')} value={`${reading.currentA}`} unit="A" color="text-orange-400 bg-orange-900/20 border-orange-800/40" />
              )}
              {reading.energyKwh !== undefined && (
                <Tile label={t('pzemEnergy')} value={`${reading.energyKwh}`} unit="kWh" color="text-green-400 bg-green-900/20 border-green-800/40" />
              )}
              {reading.frequency !== undefined && (
                <Tile label={t('pzemFrequency')} value={`${reading.frequency}`} unit="Hz" color="text-purple-400 bg-purple-900/20 border-purple-800/40" />
              )}
              {reading.powerFactor !== undefined && (
                <Tile label="cos φ" value={`${reading.powerFactor}`} unit="" color="text-slate-300 bg-slate-700/40 border-slate-600" />
              )}
            </div>
          )}

          {/* Power bar */}
          {reading.power !== undefined && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>0 W</span>
                <span className="flex items-center gap-1 text-yellow-400 font-medium">
                  <Zap size={11} /> {reading.power} W
                </span>
                <span>5000 W</span>
              </div>
              <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((reading.power / 5000) * 100, 100)}%` }}
                />
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function Tile({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) {
  return (
    <div className={`rounded-lg border p-2 text-center ${color}`}>
      <p className="font-bold text-base leading-none">{value} <span className="text-xs font-normal opacity-80">{unit}</span></p>
      <p className="text-xs opacity-70 mt-0.5">{label}</p>
    </div>
  )
}
