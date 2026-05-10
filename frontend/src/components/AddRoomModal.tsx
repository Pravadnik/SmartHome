import { useState } from 'react'
import { X } from 'lucide-react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { useLang } from '../i18n/useTranslation'

interface Props {
  onClose: () => void
}

const ROOM_ICONS = ['🛋️', '🛏️', '🍳', '🚪', '🚿', '💼', '🏠', '🌿', '🎮', '📚', '🏋️', '🧺']

export function AddRoomModal({ onClose }: Props) {
  const { t } = useLang()
  const { addRoom } = useSmartHomeStore()
  const [name, setName] = useState('')
  const [icon, setIcon] = useState('🏠')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const id = name.trim().toLowerCase().replace(/\s+/g, '-') + '-' + Date.now()
    addRoom({ id, name: name.trim(), icon, devices: [] })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-slate-800 rounded-2xl border border-slate-700 shadow-2xl w-full max-w-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-700">
          <h2 className="text-white font-bold text-lg">{t('addRoomTitle')}</h2>
          <button onClick={onClose} className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm text-slate-400 mb-1.5">{t('roomName')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('roomNamePlaceholder')}
              required
              autoFocus
              className="w-full px-3 py-2.5 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-accent text-sm"
            />
          </div>

          <div>
            <label className="block text-sm text-slate-400 mb-1.5">{t('roomIcon')}</label>
            <div className="grid grid-cols-6 gap-2">
              {ROOM_ICONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`text-2xl p-2 rounded-lg border transition ${
                    icon === ic
                      ? 'bg-accent/20 border-accent'
                      : 'bg-slate-700 border-slate-600 hover:border-slate-500'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-medium transition"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-lg bg-accent hover:bg-blue-500 text-white text-sm font-medium transition"
            >
              {t('createRoom')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
