import { useState } from 'react'
import type { Room } from '@app-types/index'
import { DeviceCard } from './DeviceCard'
import { AddDeviceModal } from './AddDeviceModal'
import { ChevronDown, Plus } from 'lucide-react'
import { useLang } from '../i18n/useTranslation'

interface RoomSectionProps {
  room: Room
  onOpenProfile?: (id: string) => void
}

export const RoomSection = ({ room, onOpenProfile }: RoomSectionProps) => {
  const { t } = useLang()
  const [expanded, setExpanded] = useState(true)
  const [showAddDevice, setShowAddDevice] = useState(false)
  const activeCount = room.devices.filter((d) => d.status).length

  return (
    <section className="mb-5">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-3 flex-1 px-4 py-3 bg-slate-800/80 hover:bg-slate-700/80 rounded-2xl transition-all border border-slate-700/60 hover:border-slate-600"
        >
          {/* Room icon with glow when active */}
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-all ${
            activeCount > 0 ? 'bg-accent/20 ring-1 ring-accent/40' : 'bg-slate-700/60'
          }`}>
            {room.icon}
          </div>

          <div className="flex-1 text-left min-w-0">
            <h2 className="text-base font-bold text-white leading-tight truncate">{room.name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {activeCount > 0 ? `${activeCount} ${t('someOn')}` : t('allOff')}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              activeCount > 0 ? 'bg-accent/20 text-accent' : 'bg-slate-700 text-slate-400'
            }`}>{room.devices.length}</span>
            <ChevronDown
              size={18}
              className={`text-slate-400 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            />
          </div>
        </button>

        <button
          onClick={(e) => { e.stopPropagation(); setShowAddDevice(true) }}
          className="w-[52px] h-[52px] flex items-center justify-center bg-slate-800/80 hover:bg-accent border border-slate-700/60 hover:border-accent rounded-2xl text-slate-400 hover:text-white transition-all"
          title={t('addDeviceToRoom')}
        >
          <Plus size={20} />
        </button>
      </div>

      {expanded && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 mt-3 animate-fadeIn">
          {room.devices.map((device) => (
            <DeviceCard key={device.id} device={device} onOpenProfile={onOpenProfile} />
          ))}

          <button
            onClick={() => setShowAddDevice(true)}
            className="rounded-2xl border-2 border-dashed border-slate-700 hover:border-accent/60 hover:bg-accent/5 text-slate-600 hover:text-accent transition-all flex flex-col items-center justify-center gap-2 min-h-[130px]"
          >
            <div className="w-9 h-9 rounded-xl border-2 border-dashed border-current flex items-center justify-center">
              <Plus size={18} />
            </div>
            <span className="text-xs font-medium">{t('addPlaceholder')}</span>
          </button>
        </div>
      )}

      {showAddDevice && (
        <AddDeviceModal roomId={room.id} onClose={() => setShowAddDevice(false)} />
      )}
    </section>
  )
}
