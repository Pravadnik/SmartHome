import { useEffect, useState } from 'react'
import { ArrowLeft, Users, Trash2, ShieldCheck, Shield, User, UserX, Crown } from 'lucide-react'
import client from '@services/api'
import { useAuth } from './AuthContext'
import { useLang } from '../i18n/useTranslation'

type Role = 'admin' | 'user' | 'guest'

interface AppUser {
  id: number
  name: string
  email: string
  role: Role
  created_at: string
}

interface Props { onBack: () => void }

export function UsersPage({ onBack }: Props) {
  const { t, lang } = useLang()
  const { user: me } = useAuth()
  const [users, setUsers] = useState<AppUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const ROLE_LABELS: Record<string, Record<Role, string>> = {
    ru: { admin: 'Администратор', user: 'Пользователь', guest: 'Гость' },
    kz: { admin: 'Әкімші', user: 'Пайдаланушы', guest: 'Қонақ' },
    uz: { admin: 'Administrator', user: 'Foydalanuvchi', guest: 'Mehmon' },
  }
  const roleLabel = (r: Role) => ROLE_LABELS[lang]?.[r] ?? r
  const ROLE_META: Record<Role, { label: string; color: string; icon: React.ReactNode }> = {
    admin: { label: roleLabel('admin'), color: 'text-yellow-400 bg-yellow-900/30 border-yellow-700', icon: <Crown size={13} /> },
    user:  { label: roleLabel('user'),  color: 'text-blue-400 bg-blue-900/30 border-blue-700',      icon: <Shield size={13} /> },
    guest: { label: roleLabel('guest'), color: 'text-slate-400 bg-slate-700/50 border-slate-600',   icon: <User size={13} /> },
  }

  async function load() {
    try {
      const r = await client.get('/admin/users')
      setUsers(r.data)
    } catch {
      setError(t('noAccessError'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function changeRole(id: number, role: Role) {
    try {
      const r = await client.put(`/admin/users/${id}/role`, { role })
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: r.data.user.role } : u))
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      alert(msg ?? t('errorChangingRole'))
    }
  }

  async function deleteUser(id: number) {
    try {
      await client.delete(`/admin/users/${id}`)
      setUsers(prev => prev.filter(u => u.id !== id))
    } catch (e: unknown) {
      const msg = (e as { response?: { data?: { error?: string } } })?.response?.data?.error
      alert(msg ?? t('errorDeletingUser'))
    }
  }

  function formatDate(s: string) {
    return new Date(s).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  return (
    <div className="min-h-screen bg-primary text-white pt-[52px]">
      {/* Header */}
      <div className="bg-slate-900/95 backdrop-blur-md border-b border-slate-700/60 fixed top-0 left-0 right-0 z-50">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            <ArrowLeft size={20} />
          </button>
          <Users size={20} className="text-accent" />
          <h1 className="text-lg font-bold flex-1">{t('usersTitle')}</h1>
          <span className="text-xs text-slate-400">{users.length} {t('accounts')}</span>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-6 pb-24 space-y-4">
        {/* Role legend */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <p className="text-xs text-slate-400 mb-3 font-medium uppercase tracking-wide">{t('accessLevels')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(Object.entries(ROLE_META) as [Role, typeof ROLE_META[Role]][]).map(([role, meta]) => (
              <div key={role} className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium ${meta.color}`}>
                {meta.icon}
                <div>
                  <p className="font-semibold">{meta.label}</p>
                  <p className="opacity-70 text-[10px]">
                    {role === 'admin' ? t('fullAccess') : role === 'user' ? t('management') : t('viewOnly')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {loading && (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && (
          <div className="p-4 bg-red-900/30 border border-red-700 rounded-xl text-red-300 text-sm flex items-center gap-2">
            <ShieldCheck size={18} /> {error}
          </div>
        )}

        {!loading && !error && users.map(u => (
          <UserCard
            key={u.id}
            user={u}
            isMe={u.id === (me as { id: number } | null)?.id}
            onChangeRole={role => changeRole(u.id, role)}
            onDelete={() => deleteUser(u.id)}
            formatDate={formatDate}
          />
        ))}

        {!loading && !error && users.length === 0 && (
          <div className="text-center py-16 text-slate-500">
            <UserX size={48} className="mx-auto mb-3 opacity-30" />
            <p>{t('noUsers')}</p>
          </div>
        )}
      </div>
    </div>
  )
}

// ── User card ─────────────────────────────────────────────────────────────────

function UserCard({ user, isMe, onChangeRole, onDelete, formatDate }: {
  user: AppUser
  isMe: boolean
  onChangeRole: (role: Role) => void
  onDelete: () => void
  formatDate: (s: string) => string
}) {
  const { t, lang } = useLang()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const ROLE_LABELS2: Record<string, Record<Role, string>> = {
    ru: { admin: 'Администратор', user: 'Пользователь', guest: 'Гость' },
    kz: { admin: 'Әкімші', user: 'Пайдаланушы', guest: 'Қонақ' },
    uz: { admin: 'Administrator', user: 'Foydalanuvchi', guest: 'Mehmon' },
  }
  const roleLabel = (r: Role) => ROLE_LABELS2[lang]?.[r] ?? r
  const ROLE_META_LOCAL: Record<Role, { label: string; color: string; icon: React.ReactNode }> = {
    admin: { label: roleLabel('admin'), color: 'text-yellow-400 bg-yellow-900/30 border-yellow-700', icon: <Crown size={13} /> },
    user:  { label: roleLabel('user'),  color: 'text-blue-400 bg-blue-900/30 border-blue-700',      icon: <Shield size={13} /> },
    guest: { label: roleLabel('guest'), color: 'text-slate-400 bg-slate-700/50 border-slate-600',   icon: <User size={13} /> },
  }
  const meta = ROLE_META_LOCAL[user.role]

  return (
    <div className={`bg-slate-800 rounded-xl border p-4 transition-all ${isMe ? 'border-accent/40' : 'border-slate-700'}`}>
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold shrink-0 ${
          user.role === 'admin' ? 'bg-yellow-900/50 text-yellow-300' :
          user.role === 'user'  ? 'bg-blue-900/50 text-blue-300' :
          'bg-slate-700 text-slate-300'
        }`}>
          {user.name.charAt(0).toUpperCase()}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-white truncate">{user.name}</span>
            {isMe && <span className="text-xs text-accent bg-accent/10 px-2 py-0.5 rounded-full">{t('youLabel')}</span>}
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${meta.color}`}>
              {meta.icon} {meta.label}
            </span>
          </div>
          <p className="text-sm text-slate-400 truncate mt-0.5">{user.email}</p>
          <p className="text-xs text-slate-500 mt-0.5">{t('registered')} {formatDate(user.created_at)}</p>
        </div>

        {/* Actions */}
        {!isMe && (
          <div className="flex items-center gap-2 shrink-0">
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <button onClick={() => setConfirmDelete(false)} className="px-2 py-1 text-xs bg-slate-700 rounded-lg text-slate-300">{t('no')}</button>
                <button onClick={onDelete} className="px-2 py-1 text-xs bg-red-600 rounded-lg text-white">{t('delete')}</button>
              </div>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-900/20 rounded-lg transition">
                <Trash2 size={16} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Role selector (not for self) */}
      {!isMe && (
        <div className="mt-3 pt-3 border-t border-slate-700">
          <p className="text-xs text-slate-500 mb-2">{t('changeRole')}</p>
          <div className="flex gap-2">
            {(['admin', 'user', 'guest'] as Role[]).map(role => {
              const m = ROLE_META_LOCAL[role]
              return (
                <button
                  key={role}
                  onClick={() => onChangeRole(role)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium border transition ${
                    user.role === role
                      ? m.color + ' ring-1 ring-current'
                      : 'bg-slate-700/50 border-slate-600 text-slate-400 hover:border-slate-500'
                  }`}
                >
                  {m.icon} {m.label}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
