import { useState } from 'react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import type { Device } from '@app-types/index'
import { useLang } from '../i18n/useTranslation'

// ── Layout definition ─────────────────────────────────────────────────────────

interface RoomLayout {
  id: string
  name: string
  x: number; y: number; w: number; h: number
  color: string
}

// ROOMS layout built inside component with t()

// Позиции устройств внутри комнаты (в % от размера комнаты)
const DEVICE_POSITIONS: Record<string, { dx: number; dy: number }[]> = {
  'living-room': [{ dx: 25, dy: 30 }, { dx: 70, dy: 60 }],
  bedroom:       [{ dx: 30, dy: 40 }, { dx: 70, dy: 35 }],
  kitchen:       [{ dx: 50, dy: 50 }, { dx: 75, dy: 25 }],
  hallway:       [{ dx: 30, dy: 40 }, { dx: 65, dy: 55 }],
  bathroom:      [{ dx: 50, dy: 50 }],
  office:        [{ dx: 50, dy: 50 }],
}

// ── Component ─────────────────────────────────────────────────────────────────

export function FloorPlan() {
  const { t } = useLang()
  const { devices, toggleDevice } = useSmartHomeStore()
  const [selected, setSelected] = useState<Device | null>(null)
  const [hoveredRoom, setHoveredRoom] = useState<string | null>(null)

  const ROOMS: RoomLayout[] = [
    { id: 'living-room', name: t('roomLivingRoom'), x: 0,   y: 0,   w: 42, h: 45, color: '#1e3a5f' },
    { id: 'bedroom',     name: t('roomBedroom'),    x: 42,  y: 0,   w: 32, h: 45, color: '#1a3a2a' },
    { id: 'office',      name: t('roomOffice'),     x: 74,  y: 0,   w: 26, h: 45, color: '#2a1a3a' },
    { id: 'kitchen',     name: t('roomKitchen'),    x: 0,   y: 45,  w: 36, h: 35, color: '#3a2a1a' },
    { id: 'bathroom',    name: t('roomBathroom'),   x: 36,  y: 45,  w: 22, h: 35, color: '#1a2a3a' },
    { id: 'hallway',     name: t('roomHallway'),    x: 58,  y: 45,  w: 42, h: 35, color: '#2a2a1a' },
  ]

  const W = 100
  const H = 80

  function getDevicesInRoom(roomId: string) {
    return devices.filter((d) => d.room === roomId)
  }

  return (
    <div className="bg-slate-800 rounded-xl border border-slate-700 p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-white">🏠 {t('floorPlanTitle')}</h3>
        <p className="text-xs text-slate-400">{t('floorPlanHint')}</p>
      </div>

      <div className="relative w-full" style={{ paddingBottom: `${(H / W) * 100}%` }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 w-full h-full"
          style={{ background: '#0f172a', borderRadius: 8 }}
        >
          {/* Outer walls */}
          <rect x={0.5} y={0.5} width={W - 1} height={H - 1} fill="none" stroke="#334155" strokeWidth={0.8} rx={1} />

          {/* Rooms */}
          {ROOMS.map((room) => {
            const roomDevices = getDevicesInRoom(room.id)
            const activeCount = roomDevices.filter((d) => d.status).length
            const isHovered = hoveredRoom === room.id

            return (
              <g key={room.id}>
                {/* Room fill */}
                <rect
                  x={room.x + 0.3}
                  y={room.y + 0.3}
                  width={room.w - 0.6}
                  height={room.h - 0.6}
                  fill={activeCount > 0 ? room.color : '#1e293b'}
                  stroke={isHovered ? '#3b82f6' : '#334155'}
                  strokeWidth={isHovered ? 0.5 : 0.3}
                  rx={0.5}
                  style={{ transition: 'fill 0.3s' }}
                  onMouseEnter={() => setHoveredRoom(room.id)}
                  onMouseLeave={() => setHoveredRoom(null)}
                />

                {/* Room name */}
                <text
                  x={room.x + room.w / 2}
                  y={room.y + 4.5}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize={2.2}
                  fontFamily="system-ui"
                >
                  {room.name}
                </text>

                {/* Active count badge */}
                {activeCount > 0 && (
                  <g>
                    <circle cx={room.x + room.w - 3} cy={room.y + 3} r={2} fill="#3b82f6" />
                    <text x={room.x + room.w - 3} y={room.y + 3.7} textAnchor="middle" fill="white" fontSize={1.8} fontFamily="system-ui">
                      {activeCount}
                    </text>
                  </g>
                )}

                {/* Devices */}
                {roomDevices.map((device, i) => {
                  const positions = DEVICE_POSITIONS[room.id] ?? []
                  const pos = positions[i] ?? { dx: 50, dy: 60 }
                  const dx = room.x + (pos.dx / 100) * room.w
                  const dy = room.y + (pos.dy / 100) * room.h
                  const isOn = device.status
                  const isSelected = selected?.id === device.id

                  return (
                    <g
                      key={device.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelected(selected?.id === device.id ? null : device)}
                    >
                      {/* Glow when on */}
                      {isOn && (
                        <circle cx={dx} cy={dy} r={3.5} fill="#3b82f6" opacity={0.2} />
                      )}
                      {/* Device circle */}
                      <circle
                        cx={dx} cy={dy} r={2.4}
                        fill={isOn ? '#3b82f6' : '#334155'}
                        stroke={isSelected ? '#60a5fa' : isOn ? '#60a5fa' : '#475569'}
                        strokeWidth={isSelected ? 0.6 : 0.3}
                        style={{ transition: 'all 0.2s' }}
                      />
                      {/* Device icon */}
                      <text x={dx} y={dy + 0.8} textAnchor="middle" fontSize={2.4} fontFamily="system-ui">
                        {device.icon ?? '⚙️'}
                      </text>
                    </g>
                  )
                })}
              </g>
            )
          })}

          {/* Door openings */}
          <line x1={20} y1={45} x2={25} y2={45} stroke="#0f172a" strokeWidth={0.8} />
          <line x1={48} y1={45} x2={53} y2={45} stroke="#0f172a" strokeWidth={0.8} />
          <line x1={68} y1={45} x2={73} y2={45} stroke="#0f172a" strokeWidth={0.8} />
        </svg>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-accent inline-block" /> {t('deviceOn')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-slate-600 inline-block" /> {t('deviceOff')}
        </span>
        <span className="ml-auto">{devices.filter((d) => d.status).length} {t('activeDevicesCount')}</span>
      </div>

      {/* Selected device panel */}
      {selected && (
        <DevicePopup
          device={selected}
          onToggle={() => { toggleDevice(selected.id, !selected.status) }}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}

// ── Device popup ──────────────────────────────────────────────────────────────

function DevicePopup({ device, onToggle, onClose }: {
  device: Device
  onToggle: () => void
  onClose: () => void
}) {
  const roomName = useSmartHomeStore((s) => s.rooms.find((r) => r.id === device.room)?.name ?? device.room)

  return (
    <div className="mt-4 p-4 bg-slate-700/60 border border-slate-600 rounded-xl flex items-center gap-4">
      <span className="text-3xl">{device.icon ?? '⚙️'}</span>
      <div className="flex-1 min-w-0">
        <p className="text-white font-semibold text-sm">{device.name}</p>
        <p className="text-slate-400 text-xs">{roomName}</p>
        {device.power !== undefined && (
          <p className="text-xs text-yellow-400 mt-0.5">⚡ {device.power} W</p>
        )}
        {device.temperature !== undefined && (
          <p className="text-xs text-blue-400 mt-0.5">🌡️ {device.temperature}°C · 💧 {device.humidity}%</p>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onToggle}
          className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
            device.status ? 'bg-accent' : 'bg-slate-600'
          }`}
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
            device.status ? 'translate-x-6' : 'translate-x-1'
          }`} />
        </button>
        <button onClick={onClose} className="text-slate-500 hover:text-white px-1 text-lg">×</button>
      </div>
    </div>
  )
}
