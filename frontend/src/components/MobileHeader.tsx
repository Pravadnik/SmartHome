import { Bell, Plus, User, Wifi, WifiOff } from 'lucide-react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { useAuth } from './AuthContext'

interface Props {
  activeRoom: string | null          // null = все комнаты
  onRoomChange: (id: string | null) => void
  onAddRoom: () => void
  onOpenNotifications: () => void
  onOpenProfile: () => void
  unreadNotifications: number
}

export function MobileHeader({
  activeRoom,
  onRoomChange,
  onAddRoom,
  onOpenNotifications,
  onOpenProfile,
  unreadNotifications,
}: Props) {
  const { rooms, connected, devices } = useSmartHomeStore()
  const { user } = useAuth()

  const activeDevices = devices.filter(d => d.status).length

  return (
    <div className="fixed top-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-xl border-b border-slate-700/60 shadow-lg shadow-black/20">
      {/* Top row: logo + status + actions */}
      <div className="flex items-center gap-2 px-3 pt-2.5 pb-2">
        {/* Logo + status */}
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-accent/20 border border-accent/30 flex items-center justify-center text-base shrink-0">
            ⌂
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white leading-none">SmartHome</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              {connected
                ? <Wifi size={10} className="text-green-400" />
                : <WifiOff size={10} className="text-red-400" />}
              <span className={`text-[10px] font-medium ${connected ? 'text-green-400' : 'text-red-400'}`}>
                {connected ? `В сети · ${activeDevices} активных` : 'Нет связи'}
              </span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Notifications */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-xl hover:bg-slate-700/60 text-slate-400 hover:text-white transition"
          >
            <Bell size={20} />
            {unreadNotifications > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          {/* Add room */}
          <button
            onClick={onAddRoom}
            className="p-2 rounded-xl hover:bg-slate-700/60 text-slate-400 hover:text-white transition"
          >
            <Plus size={20} />
          </button>

          {/* Profile avatar */}
          <button
            onClick={onOpenProfile}
            className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center text-white text-sm font-bold shrink-0 hover:bg-blue-500 transition"
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : <User size={16} />}
          </button>
        </div>
      </div>

      {/* Room selector — horizontal scroll */}
      <div className="flex gap-2 px-3 pb-2.5 overflow-x-auto scrollbar-hide">
        {/* "Все" */}
        <button
          onClick={() => onRoomChange(null)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
            activeRoom === null
              ? 'bg-accent text-white shadow-sm shadow-accent/30'
              : 'bg-slate-800 text-slate-400 border border-slate-700/60 hover:text-white'
          }`}
        >
          🏠 Все
        </button>

        {rooms.map(room => {
          const active = room.devices.filter(d => d.status).length
          return (
            <button
              key={room.id}
              onClick={() => onRoomChange(room.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all shrink-0 ${
                activeRoom === room.id
                  ? 'bg-accent text-white shadow-sm shadow-accent/30'
                  : 'bg-slate-800 text-slate-400 border border-slate-700/60 hover:text-white'
              }`}
            >
              <span>{room.icon}</span>
              <span>{room.name}</span>
              {active > 0 && (
                <span className={`w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center ${
                  activeRoom === room.id ? 'bg-white/30 text-white' : 'bg-accent/20 text-accent'
                }`}>
                  {active}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
