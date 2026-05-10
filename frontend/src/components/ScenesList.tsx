import { useState } from 'react'
import { Edit2, Trash2, Plus, X, Check, Zap } from 'lucide-react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import client from '@services/api'
import type { Scene } from '@app-types/index'
import { useLang } from '../i18n/useTranslation'

// ── Scene form ────────────────────────────────────────────────────────────────

interface SceneDevice {
  deviceId: string
  action: boolean
  value?: number
}

interface FormState {
  name: string
  description: string
  devices: SceneDevice[]
}

function emptyForm(): FormState {
  return { name: '', description: '', devices: [] }
}

function sceneToForm(s: Scene): FormState {
  return {
    name: s.name,
    description: s.description,
    devices: s.devices.map(d => ({ deviceId: d.deviceId, action: d.action, value: d.value })),
  }
}

function SceneModal({ scene, onClose, onSaved }: {
  scene: Scene | null   // null = create mode
  onClose: () => void
  onSaved: (s: Scene) => void
}) {
  const { t } = useLang()
  const { devices } = useSmartHomeStore()
  const [form, setForm] = useState<FormState>(scene ? sceneToForm(scene) : emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function setField<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm(prev => ({ ...prev, [k]: v }))
  }

  function addDevice(deviceId: string) {
    if (form.devices.find(d => d.deviceId === deviceId)) return
    setForm(prev => ({ ...prev, devices: [...prev.devices, { deviceId, action: true }] }))
  }

  function removeDevice(deviceId: string) {
    setForm(prev => ({ ...prev, devices: prev.devices.filter(d => d.deviceId !== deviceId) }))
  }

  function toggleAction(deviceId: string) {
    setForm(prev => ({
      ...prev,
      devices: prev.devices.map(d => d.deviceId === deviceId ? { ...d, action: !d.action } : d),
    }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError(t('errorNameRequired')); return }
    if (form.devices.length === 0) { setError(t('errorNoDevices')); return }
    setSaving(true)
    setError('')
    try {
      const payload = { name: form.name.trim(), description: form.description.trim(), devices: form.devices }
      const res = scene
        ? await client.put(`/scenes/${scene.id}`, payload)
        : await client.post('/scenes', payload)
      onSaved(res.data.data)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg ? `${t('error')}: ${msg}` : t('errorSaving'))
    } finally {
      setSaving(false)
    }
  }

  const availableDevices = devices.filter(d => !form.devices.find(fd => fd.deviceId === d.id))

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700 shrink-0">
          <h2 className="font-bold text-white text-lg">
            {scene ? t('editScene') : t('createScene')}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto p-5 space-y-4 flex-1">
            {/* Name */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">{t('sceneNameLabel')}</label>
              <input
                value={form.name}
                onChange={e => setField('name', e.target.value)}
                placeholder={t('sceneNamePlaceholder')}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
              />
            </div>

            {/* Description */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">{t('sceneDesc')}</label>
              <input
                value={form.description}
                onChange={e => setField('description', e.target.value)}
                placeholder={t('sceneDescPlaceholder')}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
              />
            </div>

            {/* Selected devices */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">
                {t('sceneDevices')} ({form.devices.length})
              </label>
              {form.devices.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4 bg-slate-700/30 rounded-xl border border-dashed border-slate-600">
                  {t('chooseBelow')}
                </p>
              ) : (
                <div className="space-y-2">
                  {form.devices.map(fd => {
                    const dev = devices.find(d => d.id === fd.deviceId)
                    return (
                      <div key={fd.deviceId} className="flex items-center gap-3 bg-slate-700 rounded-xl p-3 border border-slate-600">
                        <span className="text-xl shrink-0">{dev?.icon ?? '⚙️'}</span>
                        <span className="flex-1 text-sm text-white font-medium truncate">{dev?.name ?? fd.deviceId}</span>
                        {/* Action toggle */}
                        <button
                          type="button"
                          onClick={() => toggleAction(fd.deviceId)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                            fd.action ? 'bg-green-700/60 text-green-300' : 'bg-slate-600 text-slate-400'
                          }`}
                        >
                          {fd.action ? t('turnOn') : t('turnOff')}
                        </button>
                        <button type="button" onClick={() => removeDevice(fd.deviceId)} className="text-slate-500 hover:text-red-400 transition">
                          <X size={15} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Available devices to add */}
            {availableDevices.length > 0 && (
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">{t('addDeviceToScene')}</label>
                <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                  {availableDevices.map(d => (
                    <button
                      type="button"
                      key={d.id}
                      onClick={() => addDevice(d.id)}
                      className="flex items-center gap-2 px-3 py-2 bg-slate-700/50 hover:bg-slate-700 border border-slate-600 hover:border-accent rounded-xl text-left transition"
                    >
                      <span className="text-base">{d.icon ?? '⚙️'}</span>
                      <span className="text-xs text-slate-300 truncate">{d.name}</span>
                      <Plus size={12} className="text-slate-500 shrink-0 ml-auto" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {error && <p className="text-red-400 text-sm bg-red-900/20 rounded-lg px-3 py-2">{error}</p>}
          </div>

          {/* Footer */}
          <div className="flex gap-3 px-5 py-4 border-t border-slate-700 shrink-0">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-slate-700 text-slate-300 text-sm rounded-xl hover:bg-slate-600 transition">
              {t('cancel')}
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-accent text-white text-sm font-medium rounded-xl hover:bg-blue-500 transition disabled:opacity-50 flex items-center justify-center gap-2">
              <Check size={16} />
              {saving ? t('saving3') : scene ? t('save') : t('creating')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Scene card ────────────────────────────────────────────────────────────────

function SceneCard({ scene, onEdit, onDelete }: {
  scene: Scene
  onEdit: () => void
  onDelete: () => void
}) {
  const { t } = useLang()
  const { executeScene, devices } = useSmartHomeStore()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [running, setRunning] = useState(false)

  async function handleRun() {
    setRunning(true)
    executeScene(scene.id)
    setTimeout(() => setRunning(false), 1500)
  }

  return (
    <div className={`rounded-2xl border p-4 transition-all duration-200 ${
      scene.active
        ? 'bg-accent/10 border-accent/40 shadow-lg shadow-accent/10'
        : 'bg-slate-800/80 border-slate-700/60 hover:border-slate-600'
    }`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-2.5 flex-1 min-w-0">
          <div className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center text-lg ${
            scene.active ? 'bg-accent/20' : 'bg-slate-700/60'
          }`}>🎬</div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-white truncate text-sm">{scene.name}</h4>
              {scene.active && <span className="text-[10px] text-accent animate-pulse font-medium">{t('sceneRunning')}</span>}
            </div>
            {scene.description && <p className="text-xs text-slate-400 mt-0.5 truncate">{scene.description}</p>}
          </div>
        </div>

        <div className="flex gap-1 shrink-0">
          <button onClick={onEdit} className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-600 text-slate-400 hover:text-white transition" title={t('edit')}>
            <Edit2 size={14} />
          </button>
          {!confirmDelete ? (
            <button onClick={() => setConfirmDelete(true)} className="p-1.5 rounded-lg bg-slate-700/60 hover:bg-red-900/50 text-slate-400 hover:text-red-400 transition" title={t('delete')}>
              <Trash2 size={14} />
            </button>
          ) : (
            <div className="flex gap-1">
              <button onClick={() => setConfirmDelete(false)} className="px-2 py-1 text-xs bg-slate-700 rounded-lg text-slate-300">{t('no')}</button>
              <button onClick={onDelete} className="px-2 py-1 text-xs bg-red-600 rounded-lg text-white">{t('yes')}</button>
            </div>
          )}
        </div>
      </div>

      {/* Devices preview */}
      <div className="flex flex-wrap gap-1.5 mb-3 min-h-[24px]">
        {scene.devices.map(sd => {
          const dev = devices.find(d => d.id === sd.deviceId)
          return (
            <span key={sd.deviceId} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border font-medium ${
              sd.action ? 'bg-green-900/30 border-green-800/60 text-green-400' : 'bg-slate-700/60 border-slate-600/60 text-slate-400'
            }`}>
              <span>{dev?.icon ?? '⚙️'}</span>
              <span className="max-w-[70px] truncate">{dev?.name ?? sd.deviceId}</span>
            </span>
          )
        })}
        {scene.devices.length === 0 && <span className="text-xs text-slate-500">{t('noDevices')}</span>}
      </div>

      {/* Run button */}
      <button
        onClick={handleRun}
        disabled={running}
        className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all ${
          running
            ? 'bg-accent/40 text-white/70 cursor-not-allowed'
            : 'bg-accent hover:bg-blue-500 text-white active:scale-95'
        }`}
      >
        <Zap size={14} />
        {running ? t('running') : t('runScene')}
      </button>
    </div>
  )
}

// ── Main ScenesList ───────────────────────────────────────────────────────────

export const ScenesList = () => {
  const { t } = useLang()
  const { scenes, addScene, updateScene, deleteScene } = useSmartHomeStore()
  const [modalScene, setModalScene] = useState<Scene | null | 'new'>()   // null=closed, 'new'=create, Scene=edit

  function handleSaved(saved: Scene) {
    const exists = scenes.find(s => s.id === saved.id)
    exists ? updateScene(saved.id, saved) : addScene(saved)
    setModalScene(undefined)
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-xl">🎬</div>
          <div>
            <h3 className="text-lg font-bold text-white leading-tight">{t('scenesTitle')}</h3>
            <p className="text-xs text-slate-500">{scenes.length} сцен</p>
          </div>
        </div>
        <button
          onClick={() => setModalScene('new')}
          className="flex items-center gap-2 px-3 py-2 bg-accent hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition"
        >
          <Plus size={16} /> {t('newScene')}
        </button>
      </div>

      {scenes.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          <span className="text-6xl block mb-4">🎬</span>
          <p className="font-semibold text-white">{t('noScenes')}</p>
          <p className="text-sm mt-1 text-slate-500">{t('noScenesHint')}</p>
          <button
            onClick={() => setModalScene('new')}
            className="mt-5 px-5 py-2.5 bg-accent text-white text-sm font-medium rounded-xl hover:bg-blue-500 transition"
          >
            {t('newScene')}
          </button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {scenes.map(scene => (
            <SceneCard
              key={scene.id}
              scene={scene}
              onEdit={() => setModalScene(scene)}
              onDelete={() => deleteScene(scene.id)}
            />
          ))}
        </div>
      )}

      {modalScene !== undefined && (
        <SceneModal
          scene={modalScene === 'new' ? null : modalScene}
          onClose={() => setModalScene(undefined)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
