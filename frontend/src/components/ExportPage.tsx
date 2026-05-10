import { useState } from 'react'
import { ArrowLeft, Download, FileJson, FileText, CheckSquare, Square } from 'lucide-react'
import { useLang } from '../i18n/useTranslation'

interface Props { onBack: () => void }

type Section = 'history' | 'devices' | 'scenes' | 'schedules'
type Format  = 'json' | 'csv'

export function ExportPage({ onBack }: Props) {
  const { t } = useLang()
  const SECTIONS: { id: Section; label: string; icon: string; desc: string }[] = [
    { id: 'history',   label: t('exportHistory'),   icon: '📋', desc: t('exportHistoryDesc') },
    { id: 'devices',   label: t('exportDevices'),   icon: '💡', desc: t('exportDevicesDesc') },
    { id: 'scenes',    label: t('exportScenes'),    icon: '🎬', desc: t('exportScenesDesc') },
    { id: 'schedules', label: t('exportSchedules'), icon: '⏰', desc: t('exportSchedulesDesc') },
  ]
  const [selected, setSelected] = useState<Set<Section>>(new Set(['history', 'devices', 'scenes', 'schedules']))
  const [format, setFormat] = useState<Format>('json')
  const [loading, setLoading] = useState(false)

  function toggleSection(id: Section) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function selectAll()   { setSelected(new Set(SECTIONS.map(s => s.id))) }
  function selectNone()  { setSelected(new Set()) }

  async function doExport() {
    if (selected.size === 0) return
    setLoading(true)
    try {
      const token = localStorage.getItem('token') ?? ''
      const sections = Array.from(selected).join(',')
      const url = `/api/export?format=${format}&sections=${sections}`
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error('Export failed')

      const blob = await res.blob()
      const ext  = format === 'json' ? 'json' : 'csv'
      const name = selected.size === 1
        ? `smarthome-${Array.from(selected)[0]}.${ext}`
        : `smarthome-export.${ext}`

      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = name
      link.click()
      URL.revokeObjectURL(link.href)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-primary text-white pt-[52px]">
      {/* Header */}
      <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            <ArrowLeft size={20} />
          </button>
          <Download size={20} className="text-accent" />
          <h1 className="text-lg font-bold flex-1">{t('exportTitle')}</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 pb-24 space-y-6">

        {/* Format */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
          <h2 className="font-bold text-white mb-3">{t('fileFormat')}</h2>
          <div className="grid grid-cols-2 gap-3">
            <FormatCard
              id="json"
              active={format === 'json'}
              icon={<FileJson size={28} className="text-yellow-400" />}
              label="JSON"
              desc={t('jsonDesc')}
              onClick={() => setFormat('json')}
            />
            <FormatCard
              id="csv"
              active={format === 'csv'}
              icon={<FileText size={28} className="text-green-400" />}
              label="CSV"
              desc={t('csvDesc')}
              onClick={() => setFormat('csv')}
            />
          </div>
        </div>

        {/* Sections */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-white">{t('whatToExport')}</h2>
            <div className="flex gap-3 text-xs text-accent">
              <button onClick={selectAll}  className="hover:underline">{t('selectAll')}</button>
              <button onClick={selectNone} className="hover:underline text-slate-400">{t('reset')}</button>
            </div>
          </div>
          <div className="space-y-2">
            {SECTIONS.map(s => (
              <button
                key={s.id}
                onClick={() => toggleSection(s.id)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                  selected.has(s.id)
                    ? 'bg-accent/10 border-accent/40'
                    : 'bg-slate-700/30 border-slate-700 hover:border-slate-500'
                }`}
              >
                {selected.has(s.id)
                  ? <CheckSquare size={18} className="text-accent shrink-0" />
                  : <Square      size={18} className="text-slate-500 shrink-0" />
                }
                <span className="text-xl shrink-0">{s.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${selected.has(s.id) ? 'text-white' : 'text-slate-400'}`}>{s.label}</p>
                  <p className="text-xs text-slate-500">{s.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Summary + button */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-white font-medium">{t('readyToExport')}</p>
              <p className="text-slate-400 text-sm mt-0.5">
                {selected.size === 0
                  ? t('selectAtLeastOne')
                  : `${selected.size} ${pluralSection(selected.size)} · ${format.toUpperCase()}`
                }
              </p>
            </div>
            <span className="text-3xl">{format === 'json' ? '📄' : '📊'}</span>
          </div>

          <button
            onClick={doExport}
            disabled={selected.size === 0 || loading}
            className="w-full flex items-center justify-center gap-2 py-3 bg-accent hover:bg-blue-500 text-white font-semibold rounded-xl transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download size={18} />
            {loading ? t('exporting') : `${t('download')} ${format.toUpperCase()}`}
          </button>
        </div>

      </div>
    </div>
  )
}

function FormatCard({ active, icon, label, desc, onClick }: {
  id: string; active: boolean; icon: React.ReactNode; label: string; desc: string; onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-2 p-4 rounded-xl border text-center transition-all ${
        active
          ? 'bg-accent/10 border-accent/50 ring-1 ring-accent/30'
          : 'bg-slate-700/30 border-slate-700 hover:border-slate-500'
      }`}
    >
      {icon}
      <p className={`font-bold text-sm ${active ? 'text-white' : 'text-slate-400'}`}>{label}</p>
      <p className="text-xs text-slate-500 leading-snug">{desc}</p>
    </button>
  )
}

function pluralSection(_n: number) {
  return ''
}
