import { useState } from 'react'
import { useAuth } from './AuthContext'
import { User, Lock, Bell, Palette, Shield, ChevronRight, Check, Eye, EyeOff, Users } from 'lucide-react'
import client from '@services/api'
import { useTheme } from '@hooks/useTheme'
import { useLang } from '../i18n/useTranslation'

interface Props {
  onBack: () => void
  onOpenExport?: () => void
  onOpenUsers?: () => void
}

type Section = 'profile' | 'password' | 'notifications' | 'appearance' | 'security'

// Theme labels are determined inside AppearanceSection using t()
const THEME_IDS = [
  { id: 'dark',  preview: 'from-slate-900 to-slate-800' },
  { id: 'light', preview: 'from-slate-100 to-white' },
]

export function SettingsPage({ onBack, onOpenExport, onOpenUsers }: Props) {
  const { t } = useLang()
  const { user } = useAuth()
  const [activeSection, setActiveSection] = useState<Section>('profile')

  const nav: { id: Section; label: string; icon: React.ReactNode }[] = [
    { id: 'profile',       label: t('profile'),       icon: <User size={18} /> },
    { id: 'password',      label: t('passwordSection'), icon: <Lock size={18} /> },
    { id: 'notifications', label: t('notifications'), icon: <Bell size={18} /> },
    { id: 'appearance',    label: t('appearance'),    icon: <Palette size={18} /> },
    { id: 'security',      label: t('security'),      icon: <Shield size={18} /> },
  ]

  return (
    <div className="min-h-screen bg-primary text-white pt-[52px]">
      {/* Header */}
      <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition"
          >
            ← {t('back')}
          </button>
          <h1 className="text-xl font-bold text-white">{t('settings')}</h1>
        </div>
      </div>

      {/* Mobile nav — горизонтальный скролл */}
      <div className="md:hidden flex gap-2 px-4 py-3 overflow-x-auto scrollbar-hide border-b border-slate-700/60 bg-slate-900/95 backdrop-blur-md sticky top-[52px] z-40">
        {nav.map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveSection(item.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition shrink-0 ${
              activeSection === item.id
                ? 'bg-accent text-white'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 md:flex gap-6">
        {/* Sidebar — только десктоп */}
        <aside className="hidden md:block w-56 shrink-0">
          <nav className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            {nav.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveSection(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-sm transition border-b border-slate-700 last:border-0 ${
                  activeSection === item.id
                    ? 'bg-accent/20 text-white'
                    : 'text-slate-400 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                <ChevronRight size={14} className="opacity-40" />
              </button>
            ))}
          </nav>

          {/* Export button */}
          {onOpenExport && (
            <button
              onClick={onOpenExport}
              className="mt-3 w-full flex items-center gap-2 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 border border-slate-600 rounded-xl text-slate-300 text-sm transition"
            >
              <span>📥</span> {t('exportData')}
            </button>
          )}

          {/* Admin: users management */}
          {onOpenUsers && user?.role === 'admin' && (
            <button
              onClick={onOpenUsers}
              className="mt-2 w-full flex items-center gap-2 px-4 py-2.5 bg-yellow-900/30 hover:bg-yellow-900/50 border border-yellow-700/50 rounded-xl text-yellow-300 text-sm transition"
            >
              <Users size={16} /> {t('usersManagement')}
            </button>
          )}

          {/* Claim admin if no admin exists */}
          {user?.role !== 'admin' && (
            <ClaimAdminButton />
          )}

          {/* User card */}
          {user && (
            <div className="mt-4 bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
              <div className="w-14 h-14 rounded-full bg-accent flex items-center justify-center text-white text-2xl font-bold mx-auto mb-2">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <p className="text-white font-semibold text-sm">{user.name}</p>
              <p className="text-slate-400 text-xs mt-0.5">{user.email}</p>
              <span className="inline-block mt-2 px-2 py-0.5 bg-accent/20 text-accent text-xs rounded-full capitalize">
                {user.role}
              </span>
            </div>
          )}
        </aside>

        {/* Content */}
        <div className="flex-1 min-w-0">
          {activeSection === 'profile'       && <ProfileSection />}
          {activeSection === 'password'      && <PasswordSection />}
          {activeSection === 'notifications' && <NotificationsSection />}
          {activeSection === 'appearance'    && <AppearanceSection />}
          {activeSection === 'security'      && <SecuritySection />}
        </div>
      </div>
    </div>
  )
}

// ── Sections ─────────────────────────────────────────────────────────────────

function SectionCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700">
      <div className="px-6 py-4 border-b border-slate-700">
        <h2 className="font-bold text-white">{title}</h2>
      </div>
      <div className="p-6">{children}</div>
    </div>
  )
}

function SaveButton({ saving, saved, onClick }: { saving: boolean; saved: boolean; onClick?: () => void }) {
  const { t } = useLang()
  return (
    <button
      type={onClick ? 'button' : 'submit'}
      onClick={onClick}
      disabled={saving}
      className="flex items-center gap-2 px-5 py-2 bg-accent hover:bg-blue-500 disabled:bg-slate-600 text-white text-sm font-medium rounded-lg transition"
    >
      {saved ? <><Check size={16} /> {t('saved')}</> : saving ? t('saving2') : t('saveBtn')}
    </button>
  )
}

function ProfileSection() {
  const { t } = useLang()
  const { user } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true); setSaved(false); setError('')
    try {
      await client.put('/api/auth/profile', { name, email })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } }
      setError(e?.response?.data?.error ?? t('errorSaving'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SectionCard title={t('userProfile')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-red-400 text-sm bg-red-900/30 border border-red-800 rounded-lg px-3 py-2">{error}</p>
        )}
        <div>
          <label className="block text-sm text-slate-400 mb-1.5">{t('name')}</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-accent text-sm"
          />
        </div>
        <div>
          <label className="block text-sm text-slate-400 mb-1.5">{t('email')}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-accent text-sm"
          />
        </div>
        <div className="pt-1 flex justify-end">
          <SaveButton saving={saving} saved={saved} />
        </div>
      </form>
    </SectionCard>
  )
}

function PasswordSection() {
  const { t } = useLang()
  const [current, setCurrent] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (newPwd !== confirm) { setError(t('passwordMismatch')); return }
    if (newPwd.length < 6)  { setError(t('minPasswordLength')); return }
    setSaving(true); setSaved(false); setError('')
    try {
      await client.put('/api/auth/password', { currentPassword: current, newPassword: newPwd })
      setSaved(true)
      setCurrent(''); setNewPwd(''); setConfirm('')
      setTimeout(() => setSaved(false), 3000)
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } }
      setError(e?.response?.data?.error ?? t('errorChangingPassword'))
    } finally {
      setSaving(false)
    }
  }

  const inputClass = "w-full px-3 py-2.5 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-accent text-sm pr-10"

  return (
    <SectionCard title={t('changePassword')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-red-400 text-sm bg-red-900/30 border border-red-800 rounded-lg px-3 py-2">{error}</p>
        )}
        <div>
          <label className="block text-sm text-slate-400 mb-1.5">{t('currentPassword')}</label>
          <div className="relative">
            <input type={showCurrent ? 'text' : 'password'} value={current} onChange={(e) => setCurrent(e.target.value)} className={inputClass} required />
            <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
              {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm text-slate-400 mb-1.5">{t('newPassword')}</label>
          <div className="relative">
            <input type={showNew ? 'text' : 'password'} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} className={inputClass} required />
            <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white">
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {newPwd && (
            <div className="mt-2 flex gap-1">
              {[1,2,3,4].map((i) => (
                <div key={i} className={`h-1 flex-1 rounded-full transition ${
                  newPwd.length >= i * 3
                    ? newPwd.length >= 10 ? 'bg-green-500' : newPwd.length >= 6 ? 'bg-yellow-500' : 'bg-red-500'
                    : 'bg-slate-600'
                }`} />
              ))}
            </div>
          )}
        </div>
        <div>
          <label className="block text-sm text-slate-400 mb-1.5">{t('confirmNewPassword')}</label>
          <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={`${inputClass} ${confirm && confirm !== newPwd ? 'border-red-500' : ''}`} required />
        </div>
        <div className="pt-1 flex justify-end">
          <SaveButton saving={saving} saved={saved} />
        </div>
      </form>
    </SectionCard>
  )
}

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${value ? 'bg-accent' : 'bg-slate-600'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${value ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  )
}

function NotificationsSection() {
  const { t } = useLang()
  const [settings, setSettings] = useState({
    deviceAlerts:  true,
    sceneExec:     true,
    securityAlerts: true,
    energyReports: false,
    emailDigest:   false,
  })
  const [saved, setSaved] = useState(false)

  function set(key: keyof typeof settings, val: boolean) {
    setSettings((s) => ({ ...s, [key]: val }))
    setSaved(false)
  }

  const rows: { key: keyof typeof settings; label: string; desc: string }[] = [
    { key: 'deviceAlerts',   label: t('deviceStatus'),    desc: t('deviceStatusDesc') },
    { key: 'sceneExec',      label: t('sceneExec'),       desc: t('sceneExecDesc') },
    { key: 'securityAlerts', label: t('securityAlerts'),  desc: t('securityAlertsDesc') },
    { key: 'energyReports',  label: t('energyReports'),   desc: t('energyReportsDesc') },
    { key: 'emailDigest',    label: t('emailDigest'),     desc: t('emailDigestDesc') },
  ]

  return (
    <SectionCard title={t('notifications')}>
      <div className="space-y-4">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center justify-between py-2 border-b border-slate-700 last:border-0">
            <div>
              <p className="text-sm text-white font-medium">{row.label}</p>
              <p className="text-xs text-slate-400">{row.desc}</p>
            </div>
            <Toggle value={settings[row.key]} onChange={(v) => set(row.key, v)} />
          </div>
        ))}
        <div className="flex justify-end pt-2">
          <SaveButton saving={false} saved={saved} onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 3000) }} />
        </div>
      </div>
    </SectionCard>
  )
}

function AppearanceSection() {
  const { t } = useLang()
  const { theme, toggle } = useTheme()
  const [compact, setCompact] = useState(false)
  const [animations, setAnimations] = useState(true)
  const [saved, setSaved] = useState(false)

  return (
    <div className="space-y-4">
      <SectionCard title={t('theme')}>
        <div className="grid grid-cols-2 gap-3">
          {THEME_IDS.map((th) => (
            <button
              key={th.id}
              onClick={() => { if (th.id !== theme) toggle() }}
              className={`relative rounded-xl overflow-hidden border-2 transition ${
                theme === th.id ? 'border-accent' : 'border-slate-600 hover:border-slate-500'
              }`}
            >
              <div className={`h-16 bg-gradient-to-br ${th.preview}`} />
              <div className="px-3 py-2 bg-slate-700 flex items-center justify-between">
                <span className="text-sm text-white">{th.id === 'dark' ? t('darkThemeLabel') : t('lightThemeLabel')}</span>
                {theme === th.id && <Check size={14} className="text-accent" />}
              </div>
            </button>
          ))}
        </div>
      </SectionCard>

      <SectionCard title={t('interface')}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white font-medium">{t('compactMode')}</p>
              <p className="text-xs text-slate-400">{t('compactModeDesc')}</p>
            </div>
            <Toggle value={compact} onChange={setCompact} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-white font-medium">{t('animations')}</p>
              <p className="text-xs text-slate-400">{t('animationsDesc')}</p>
            </div>
            <Toggle value={animations} onChange={setAnimations} />
          </div>
          <div className="flex justify-end pt-2">
            <SaveButton saving={false} saved={saved} onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 3000) }} />
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

function SecuritySection() {
  const { t } = useLang()
  const [twoFactor, setTwoFactor] = useState(false)
  const [sessionTimeout, setSessionTimeout] = useState('24h')
  const [saved, setSaved] = useState(false)

  const sessions = [
    { device: 'Yandex Browser — Windows', location: t('currentSession'), active: true },
    { device: 'Chrome — Android',         location: 'Вчера, 14:32',     active: false },
  ]

  return (
    <div className="space-y-4">
      <SectionCard title={t('twoFactor')}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white font-medium">{t('twoFactor')}</p>
            <p className="text-xs text-slate-400 mt-0.5">{t('twoFactorDesc')}</p>
          </div>
          <Toggle value={twoFactor} onChange={setTwoFactor} />
        </div>
        {twoFactor && (
          <p className="mt-3 text-xs text-yellow-400 bg-yellow-900/30 border border-yellow-800 rounded-lg px-3 py-2">
            {t('twoFactorWip')}
          </p>
        )}
      </SectionCard>

      <SectionCard title={t('sessionTimeout')}>
        <div className="space-y-3">
          <p className="text-sm text-slate-400">{t('sessionTimeoutDesc')}</p>
          <div className="flex gap-2">
            {['1h', '8h', '24h', '7d'].map((opt) => (
              <button
                key={opt}
                onClick={() => setSessionTimeout(opt)}
                className={`px-4 py-2 rounded-lg text-sm border transition ${
                  sessionTimeout === opt
                    ? 'bg-accent/20 border-accent text-white'
                    : 'bg-slate-700 border-slate-600 text-slate-400 hover:border-slate-500'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          <div className="flex justify-end pt-1">
            <SaveButton saving={false} saved={saved} onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 3000) }} />
          </div>
        </div>
      </SectionCard>

      <SectionCard title={t('activeSessions')}>
        <div className="space-y-3">
          {sessions.map((s, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-slate-700 last:border-0">
              <div>
                <p className="text-sm text-white">{s.device}</p>
                <p className="text-xs text-slate-400">{s.location}</p>
              </div>
              {s.active ? (
                <span className="px-2 py-0.5 bg-green-900/40 text-green-400 text-xs rounded-full">{t('activeSession')}</span>
              ) : (
                <button className="text-xs text-red-400 hover:text-red-300 transition">{t('endSession')}</button>
              )}
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}

// ── Claim admin ───────────────────────────────────────────────────────────────

function ClaimAdminButton() {
  const { t } = useLang()
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function claim() {
    setLoading(true)
    try {
      const res = await client.post('/auth/claim-admin', {}, {
        headers: { Authorization: `Bearer ${token}` },
      })
      // Update stored user and token, then reload
      localStorage.setItem('authToken', res.data.token)
      localStorage.setItem('authUser', JSON.stringify(res.data.user))
      setDone(true)
      setTimeout(() => window.location.reload(), 800)
    } catch {
      alert(t('adminExists'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={claim}
      disabled={loading || done}
      className="mt-2 w-full flex items-center gap-2 px-4 py-2.5 bg-orange-900/30 hover:bg-orange-900/50 border border-orange-700/50 rounded-xl text-orange-300 text-sm transition disabled:opacity-50"
      title={t('claimAdminTitle')}
    >
      <Shield size={16} /> {done ? t('claimAdminDone') : loading ? t('claimAdminLoading') : t('claimAdmin')}
    </button>
  )
}
