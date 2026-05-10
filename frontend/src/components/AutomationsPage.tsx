import { useEffect, useState } from 'react'
import { ArrowLeft, Plus, Trash2, Zap, ToggleLeft, ToggleRight, Edit2, X, Check } from 'lucide-react'
import client from '@services/api'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { useLang } from '../i18n/useTranslation'

interface Automation {
  id: number
  name: string
  enabled: boolean
  trigger_type: string
  trigger_device_id: string | null
  trigger_condition: string
  trigger_value: string
  action_type: string
  action_target_id: string | null
  action_value: string | null
  last_triggered: string | null
  created_at: string
}

interface FormState {
  name: string
  trigger_type: string
  trigger_device_id: string
  trigger_condition: string
  trigger_value: string
  action_type: string
  action_target_id: string
  action_value: string
}

function emptyForm(): FormState {
  return {
    name: '',
    trigger_type: 'device_status',
    trigger_device_id: '',
    trigger_condition: 'is',
    trigger_value: '1',
    action_type: 'device_toggle',
    action_target_id: '',
    action_value: '1',
  }
}

function automationToForm(a: Automation): FormState {
  return {
    name: a.name,
    trigger_type: a.trigger_type,
    trigger_device_id: a.trigger_device_id ?? '',
    trigger_condition: a.trigger_condition,
    trigger_value: a.trigger_value,
    action_type: a.action_type,
    action_target_id: a.action_target_id ?? '',
    action_value: a.action_value ?? '',
  }
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function AutomationModal({ automation, onClose, onSaved }: {
  automation: Automation | null
  onClose: () => void
  onSaved: (a: Automation) => void
}) {
  const { t } = useLang()
  const { devices, scenes } = useSmartHomeStore()
  const [form, setForm] = useState<FormState>(automation ? automationToForm(automation) : emptyForm())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm(prev => ({ ...prev, [k]: v }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { setError(t('errorNameRequired2')); return }
    if (form.trigger_type === 'device_status' && !form.trigger_device_id) { setError(t('errorTriggerDevice')); return }
    if ((form.action_type === 'device_toggle' || form.action_type === 'scene_run') && !form.action_target_id) {
      setError(t('errorActionTarget')); return
    }
    setSaving(true); setError('')
    try {
      const payload = { ...form, trigger_device_id: form.trigger_device_id || null, action_target_id: form.action_target_id || null }
      const res = automation
        ? await client.put(`/automations/${automation.id}`, payload)
        : await client.post('/automations', payload)
      onSaved(res.data)
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      setError(msg ?? t('errorSaving'))
    } finally {
      setSaving(false)
    }
  }

  const triggerDevice = devices.find(d => d.id === form.trigger_device_id)

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700 shrink-0">
          <h2 className="font-bold text-white text-lg flex items-center gap-2">
            <Zap size={18} className="text-accent" />
            {automation ? t('editRule') : t('newAutomation')}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={20} /></button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="overflow-y-auto p-5 space-y-5 flex-1">
            {/* Name */}
            <div>
              <label className="text-xs text-slate-400 mb-1.5 block">{t('sceneNameLabel')}</label>
              <input
                value={form.name}
                onChange={e => set('name', e.target.value)}
                placeholder={`${t('namePlaceholderHint')} ${t('automationNameExample')}`}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
              />
            </div>

            {/* TRIGGER */}
            <div className="bg-slate-700/40 rounded-xl p-4 space-y-3 border border-slate-600">
              <p className="text-xs font-semibold text-accent uppercase tracking-wide">{t('triggerSection')}</p>

              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">{t('triggerType')}</label>
                <select
                  value={form.trigger_type}
                  onChange={e => set('trigger_type', e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                >
                  <option value="device_status">{t('triggerDeviceStatus')}</option>
                </select>
              </div>

              {form.trigger_type === 'device_status' && (
                <>
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">{t('triggerDevice')}</label>
                    <select
                      value={form.trigger_device_id}
                      onChange={e => set('trigger_device_id', e.target.value)}
                      className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                    >
                      <option value="">{t('selectOption')}</option>
                      {devices.map(d => (
                        <option key={d.id} value={d.id}>{d.icon ?? '⚙️'} {d.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 mb-1.5 block">{t('condition')}</label>
                      <select
                        value={form.trigger_condition}
                        onChange={e => set('trigger_condition', e.target.value)}
                        className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                      >
                        <option value="is">{t('conditionEquals')}</option>
                        <option value="is_not">{t('conditionNotEquals')}</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 mb-1.5 block">{t('value')}</label>
                      <select
                        value={form.trigger_value}
                        onChange={e => set('trigger_value', e.target.value)}
                        className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                      >
                        <option value="1">{t('valueOn')}</option>
                        <option value="0">{t('valueOff')}</option>
                      </select>
                    </div>
                  </div>

                  {triggerDevice && (
                    <p className="text-xs text-slate-400 bg-slate-700 rounded-lg px-3 py-2">
                      → <strong className="text-white">{triggerDevice.name}</strong>: {form.trigger_condition === 'is' ? t('conditionEquals') : t('conditionNotEquals')}{' '}
                      <strong className="text-white">{form.trigger_value === '1' ? t('valueOn') : t('valueOff')}</strong>
                    </p>
                  )}
                </>
              )}
            </div>

            {/* ACTION */}
            <div className="bg-slate-700/40 rounded-xl p-4 space-y-3 border border-slate-600">
              <p className="text-xs font-semibold text-green-400 uppercase tracking-wide">{t('actionSection')}</p>

              <div>
                <label className="text-xs text-slate-400 mb-1.5 block">{t('actionType')}</label>
                <select
                  value={form.action_type}
                  onChange={e => set('action_type', e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                >
                  <option value="device_toggle">{t('actionToggleDevice')}</option>
                  <option value="scene_run">{t('actionRunScene')}</option>
                  <option value="notification">{t('actionNotification')}</option>
                </select>
              </div>

              {form.action_type === 'device_toggle' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">{t('triggerDevice')}</label>
                    <select
                      value={form.action_target_id}
                      onChange={e => set('action_target_id', e.target.value)}
                      className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                    >
                      <option value="">{t('selectOption')}</option>
                      {devices.map(d => (
                        <option key={d.id} value={d.id}>{d.icon ?? '⚙️'} {d.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-400 mb-1.5 block">{t('action')}</label>
                    <select
                      value={form.action_value}
                      onChange={e => set('action_value', e.target.value)}
                      className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                    >
                      <option value="1">{t('turnOn')}</option>
                      <option value="0">{t('turnOff')}</option>
                    </select>
                  </div>
                </div>
              )}

              {form.action_type === 'scene_run' && (
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">{t('scenes')}</label>
                  <select
                    value={form.action_target_id}
                    onChange={e => set('action_target_id', e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                  >
                    <option value="">{t('selectOption')}</option>
                    {scenes.map(s => (
                      <option key={s.id} value={s.id}>🎬 {s.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {form.action_type === 'notification' && (
                <div>
                  <label className="text-xs text-slate-400 mb-1.5 block">{t('notificationText')}</label>
                  <input
                    value={form.action_value}
                    onChange={e => set('action_value', e.target.value)}
                    placeholder={t('notificationPlaceholder')}
                    className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-accent"
                  />
                </div>
              )}
            </div>

            {error && <p className="text-red-400 text-sm bg-red-900/20 rounded-lg px-3 py-2">{error}</p>}
          </div>

          <div className="flex gap-3 px-5 py-4 border-t border-slate-700 shrink-0">
            <button type="button" onClick={onClose} className="flex-1 py-2.5 bg-slate-700 text-slate-300 text-sm rounded-xl hover:bg-slate-600 transition">
              {t('cancel')}
            </button>
            <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-accent text-white text-sm font-medium rounded-xl hover:bg-blue-500 transition disabled:opacity-50 flex items-center justify-center gap-2">
              <Check size={16} />
              {saving ? t('saving3') : automation ? t('save') : t('creating')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Card ──────────────────────────────────────────────────────────────────────

function AutomationCard({ automation, devices, scenes, onEdit, onDelete, onToggle }: {
  automation: Automation
  devices: { id: string; name: string; icon?: string }[]
  scenes: { id: string; name: string }[]
  onEdit: () => void
  onDelete: () => void
  onToggle: () => void
}) {
  const { t } = useLang()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const triggerDevice = devices.find(d => d.id === automation.trigger_device_id)
  const actionDevice  = devices.find(d => d.id === automation.action_target_id)
  const actionScene   = scenes.find(s => s.id === automation.action_target_id)

  function triggerText() {
    if (automation.trigger_type === 'device_status' && triggerDevice) {
      const cond = automation.trigger_condition === 'is' ? t('conditionEquals') : t('conditionNotEquals')
      const val  = automation.trigger_value === '1' ? t('valueOn') : t('valueOff')
      return `${triggerDevice.icon ?? '⚙️'} ${triggerDevice.name} ${cond} ${val}`
    }
    return automation.trigger_type
  }

  function actionText() {
    if (automation.action_type === 'device_toggle' && actionDevice) {
      const v = automation.action_value === '1' ? t('turnOn') : t('turnOff')
      return `${actionDevice.icon ?? '⚙️'} ${v} ${actionDevice.name}`
    }
    if (automation.action_type === 'scene_run' && actionScene) return `🎬 ${t('runScene')} «${actionScene.name}»`
    if (automation.action_type === 'notification') return `🔔 ${t('notification')}: ${automation.action_value}`
    return automation.action_type
  }

  function formatDate(s: string) {
    return new Date(s).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className={`bg-slate-800 rounded-xl border p-4 transition-all ${automation.enabled ? 'border-slate-700' : 'border-slate-700/50 opacity-60'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Zap size={15} className={automation.enabled ? 'text-accent' : 'text-slate-500'} />
            <span className="font-semibold text-white truncate">{automation.name}</span>
            {!automation.enabled && <span className="text-xs text-slate-500 bg-slate-700 px-2 py-0.5 rounded-full">{t('disabled')}</span>}
          </div>

          {/* Trigger → Action */}
          <div className="mt-2 space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 w-10 shrink-0">{t('conditionIf')}</span>
              <span className="bg-blue-900/40 border border-blue-800/50 text-blue-300 px-2 py-0.5 rounded-lg truncate">{triggerText()}</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 w-10 shrink-0">{t('conditionThen')}</span>
              <span className="bg-green-900/40 border border-green-800/50 text-green-300 px-2 py-0.5 rounded-lg truncate">{actionText()}</span>
            </div>
          </div>

          {automation.last_triggered && (
            <p className="text-xs text-slate-500 mt-1.5">{t('lastTriggered')} {formatDate(automation.last_triggered)}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Toggle enable */}
          <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-slate-700 transition text-slate-400 hover:text-white" title={automation.enabled ? t('turnOff') : t('turnOn')}>
            {automation.enabled ? <ToggleRight size={18} className="text-accent" /> : <ToggleLeft size={18} />}
          </button>
          <button onClick={onEdit} className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-400 hover:text-white transition">
            <Edit2 size={14} />
          </button>
          {confirmDelete ? (
            <div className="flex gap-1">
              <button onClick={() => setConfirmDelete(false)} className="px-2 py-1 text-xs bg-slate-700 rounded-lg text-slate-300">{t('no')}</button>
              <button onClick={onDelete} className="px-2 py-1 text-xs bg-red-600 rounded-lg text-white">{t('yes')}</button>
            </div>
          ) : (
            <button onClick={() => setConfirmDelete(true)} className="p-1.5 rounded-lg bg-slate-700 hover:bg-red-900/50 text-slate-400 hover:text-red-400 transition">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

interface Props { onBack: () => void }

export function AutomationsPage({ onBack }: Props) {
  const { t } = useLang()
  const { devices, scenes } = useSmartHomeStore()
  const [automations, setAutomations] = useState<Automation[]>([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState<Automation | null | 'new'>()

  useEffect(() => {
    client.get('/automations')
      .then(r => setAutomations(r.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  function handleSaved(saved: Automation) {
    setAutomations(prev => {
      const exists = prev.find(a => a.id === saved.id)
      return exists ? prev.map(a => a.id === saved.id ? saved : a) : [saved, ...prev]
    })
    setModal(undefined)
  }

  async function handleDelete(id: number) {
    await client.delete(`/automations/${id}`)
    setAutomations(prev => prev.filter(a => a.id !== id))
  }

  async function handleToggle(a: Automation) {
    const res = await client.put(`/automations/${a.id}`, { enabled: !a.enabled })
    setAutomations(prev => prev.map(x => x.id === a.id ? res.data : x))
  }

  const enabled  = automations.filter(a => a.enabled)
  const disabled = automations.filter(a => !a.enabled)

  return (
    <div className="min-h-screen bg-primary text-white pt-[52px]">
      {/* Header */}
      <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            <ArrowLeft size={20} />
          </button>
          <Zap size={20} className="text-accent" />
          <h1 className="text-lg font-bold flex-1">{t('automationsTitle')}</h1>
          <button
            onClick={() => setModal('new')}
            className="flex items-center gap-2 px-3 py-1.5 bg-accent hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition"
          >
            <Plus size={16} /><span className="hidden sm:inline">{t('newRule')}</span>
          </button>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 pb-24 space-y-6">
        {/* Info */}
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 text-sm text-slate-400">
          <p className="font-medium text-white mb-1">{t('howItWorks')}</p>
          {t('howItWorksDesc')}
        </div>

        {loading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && automations.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <Zap size={48} className="mx-auto mb-3 opacity-20" />
            <p className="font-medium">{t('noRules')}</p>
            <p className="text-sm mt-1">{t('noRulesHint')}</p>
          </div>
        )}

        {enabled.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">{t('activeAutomations')} ({enabled.length})</p>
            {enabled.map(a => (
              <AutomationCard key={a.id} automation={a} devices={devices} scenes={scenes}
                onEdit={() => setModal(a)} onDelete={() => handleDelete(a.id)} onToggle={() => handleToggle(a)} />
            ))}
          </div>
        )}

        {disabled.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs text-slate-400 font-semibold uppercase tracking-wide">{t('disabledAutomations')} ({disabled.length})</p>
            {disabled.map(a => (
              <AutomationCard key={a.id} automation={a} devices={devices} scenes={scenes}
                onEdit={() => setModal(a)} onDelete={() => handleDelete(a.id)} onToggle={() => handleToggle(a)} />
            ))}
          </div>
        )}
      </div>

      {modal !== undefined && (
        <AutomationModal
          automation={modal === 'new' ? null : modal}
          onClose={() => setModal(undefined)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
