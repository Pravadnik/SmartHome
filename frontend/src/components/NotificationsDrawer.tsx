import { useEffect, useRef, useState } from 'react'
import { Bell, X, CheckCheck, Trash2 } from 'lucide-react'
import client from '@services/api'
import { useLang } from '../i18n/useTranslation'

export interface AppNotification {
  id: number
  title: string
  message: string
  type: 'info' | 'success' | 'warning' | 'error'
  is_read: boolean
  created_at: string
}

const TYPE_ICON: Record<string, string> = {
  info: 'ℹ️', success: '✅', warning: '⚠️', error: '🔴',
}
const TYPE_COLOR: Record<string, string> = {
  info: 'border-blue-500/30 bg-blue-500/5',
  success: 'border-green-500/30 bg-green-500/5',
  warning: 'border-yellow-500/30 bg-yellow-500/5',
  error: 'border-red-500/30 bg-red-500/5',
}

export function useNotifications(newNotification: AppNotification | null) {
  const [notifications, setNotifications] = useState<AppNotification[]>([])
  const [open, setOpen] = useState(false)
  const unread = notifications.filter(n => !n.is_read).length

  useEffect(() => {
    client.get('/notifications').then(r => setNotifications(r.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (!newNotification) return
    setNotifications(prev => {
      const exists = prev.find(n => n.id === newNotification.id)
      return exists ? prev : [newNotification, ...prev]
    })
  }, [newNotification])

  async function markRead(id: number) {
    await client.put(`/notifications/${id}/read`).catch(() => {})
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
  }

  async function markAllRead() {
    await client.put('/notifications/read-all').catch(() => {})
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
  }

  async function deleteOne(id: number) {
    await client.delete(`/notifications/${id}`).catch(() => {})
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  async function clearAll() {
    await client.delete('/notifications').catch(() => {})
    setNotifications([])
  }

  return { notifications, unread, open, setOpen, markRead, markAllRead, deleteOne, clearAll }
}

export function NotificationBell({ unread, onClick }: { unread: number; onClick: () => void }) {
  const { t } = useLang()
  return (
    <button
      onClick={onClick}
      className="relative p-2 hover:bg-slate-700 rounded-lg transition-colors text-slate-400 hover:text-white"
      title={t('notificationsTitle')}
    >
      <Bell size={18} />
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
          {unread > 99 ? '99+' : unread}
        </span>
      )}
    </button>
  )
}

export function NotificationsDrawer({ notifications, unread, open, onClose, onMarkRead, onMarkAllRead, onDelete, onClearAll }: {
  notifications: AppNotification[]
  unread: number
  open: boolean
  onClose: () => void
  onMarkRead: (id: number) => void
  onMarkAllRead: () => void
  onDelete: (id: number) => void
  onClearAll: () => void
}) {
  const { t } = useLang()
  const drawerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleClick(e: MouseEvent) {
      if (drawerRef.current && !drawerRef.current.contains(e.target as Node)) onClose()
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open, onClose])

  if (!open) return null

  function formatTime(s: string) {
    const d = new Date(s)
    const now = new Date()
    const diffMin = Math.floor((now.getTime() - d.getTime()) / 60000)
    if (diffMin < 1) return t('justNow')
    if (diffMin < 60) return `${diffMin} ${t('minAgo')}`
    if (diffMin < 1440) return `${Math.floor(diffMin / 60)} ${t('hAgo')}`
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
  }

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm" />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className="fixed top-0 right-0 h-full w-full max-w-sm z-50 bg-slate-900 border-l border-slate-700 flex flex-col shadow-2xl animate-slide-in-right"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 shrink-0">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-accent" />
            <h2 className="font-bold text-white">{t('notificationsTitle')}</h2>
            {unread > 0 && (
              <span className="px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">{unread}</span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {unread > 0 && (
              <button onClick={onMarkAllRead} className="flex items-center gap-1 px-2 py-1 text-xs text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition" title={t('markAllRead')}>
                <CheckCheck size={14} /> {t('markAllRead')}
              </button>
            )}
            {notifications.length > 0 && (
              <button onClick={onClearAll} className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-slate-700 rounded-lg transition" title={t('clearAll')}>
                <Trash2 size={14} />
              </button>
            )}
            <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 gap-3">
              <Bell size={40} className="opacity-20" />
              <p className="text-sm">{t('noNotifications')}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && onMarkRead(n.id)}
                  className={`group flex gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-slate-800 ${!n.is_read ? 'bg-slate-800/50' : ''}`}
                >
                  <span className="text-xl shrink-0 mt-0.5">{TYPE_ICON[n.type] ?? 'ℹ️'}</span>
                  <div className={`flex-1 min-w-0 pl-2 border-l-2 ${!n.is_read ? TYPE_COLOR[n.type] ?? '' : 'border-slate-700'}`}>
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-sm font-medium leading-snug ${n.is_read ? 'text-slate-400' : 'text-white'}`}>{n.title}</p>
                      <button
                        onClick={(e) => { e.stopPropagation(); onDelete(n.id) }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-600 hover:text-red-400 shrink-0 transition"
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">{n.message}</p>
                    <p className="text-xs text-slate-600 mt-1">{formatTime(n.created_at)}</p>
                  </div>
                  {!n.is_read && <div className="w-2 h-2 rounded-full bg-accent shrink-0 mt-1.5" />}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
