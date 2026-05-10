import { create } from 'zustand'
import type { Device, Room, Scene, User, SmartHomeState } from '@app-types/index'
import { api, default as client } from '@services/api'

const ROOM_META: Record<string, { name: string; icon: string }> = {
  'living-room': { name: 'Гостиная', icon: '🛋️' },
  bedroom:       { name: 'Спальня',  icon: '🛏️' },
  kitchen:       { name: 'Кухня',    icon: '🍳' },
  hallway:       { name: 'Прихожая', icon: '🚪' },
  bathroom:      { name: 'Ванная',   icon: '🚿' },
  office:        { name: 'Кабинет',  icon: '💼' },
}

function groupDevicesIntoRooms(devices: Device[]): Room[] {
  const map = new Map<string, Room>()
  for (const device of devices) {
    if (!map.has(device.room)) {
      const meta = ROOM_META[device.room]
      map.set(device.room, {
        id: device.room,
        name: meta?.name ?? device.room,
        icon: meta?.icon ?? '🏠',
        devices: [],
      })
    }
    map.get(device.room)!.devices.push(device)
  }
  return Array.from(map.values())
}

interface SmartHomeStore extends SmartHomeState {
  addDevice: (device: Device) => void
  updateDevice: (id: string, updates: Partial<Device>) => void
  deleteDevice: (id: string) => void
  toggleDevice: (id: string, status: boolean) => void

  addRoom: (room: Room) => void
  updateRoom: (id: string, updates: Partial<Room>) => void
  deleteRoom: (id: string) => void

  addScene: (scene: Scene) => void
  updateScene: (id: string, updates: Partial<Scene>) => void
  deleteScene: (id: string) => void
  executeScene: (id: string) => void

  setUser: (user: User | null) => void
  logout: () => void

  setConnected: (connected: boolean) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void

  loadFromAPI: () => Promise<void>
  /** @deprecated use loadFromAPI */
  loadMockData: () => void
}

export const useSmartHomeStore = create<SmartHomeStore>((set, get) => ({
  devices: [],
  rooms: [],
  scenes: [],
  user: null,
  loading: false,
  error: null,
  connected: false,

  addDevice: (device) => set((s) => {
    const devices = [...s.devices, device]
    return { devices, rooms: groupDevicesIntoRooms(devices) }
  }),
  updateDevice: (id, updates) =>
    set((s) => ({ devices: s.devices.map((d) => (d.id === id ? { ...d, ...updates } : d)) })),
  deleteDevice: (id) => {
    set((s) => {
      const devices = s.devices.filter((d) => d.id !== id)
      return { devices, rooms: groupDevicesIntoRooms(devices) }
    })
    api.deleteDevice(id).catch(console.error)
  },

  toggleDevice: (id, status) => {
    // Optimistic update
    set((s) => {
      const devices = s.devices.map((d) => (d.id === id ? { ...d, status } : d))
      return { devices, rooms: groupDevicesIntoRooms(devices) }
    })
    // Persist to backend (fire-and-forget, rollback on error)
    api.updateDevice(id, { status }).catch(() => {
      set((s) => {
        const devices = s.devices.map((d) => (d.id === id ? { ...d, status: !status } : d))
        return { devices, rooms: groupDevicesIntoRooms(devices) }
      })
    })
  },

  addRoom: (room) => set((s) => ({ rooms: [...s.rooms, room] })),
  updateRoom: (id, updates) =>
    set((s) => ({ rooms: s.rooms.map((r) => (r.id === id ? { ...r, ...updates } : r)) })),
  deleteRoom: (id) => set((s) => ({ rooms: s.rooms.filter((r) => r.id !== id) })),

  addScene: (scene) => set((s) => ({ scenes: [...s.scenes, scene] })),
  updateScene: (id, updates) =>
    set((s) => ({ scenes: s.scenes.map((sc) => (sc.id === id ? { ...sc, ...updates } : sc)) })),
  deleteScene: (id) => {
    set((s) => ({ scenes: s.scenes.filter((sc) => sc.id !== id) }))
    client.delete(`/scenes/${id}`).catch(console.error)
  },
  executeScene: (id) => {
    set((s) => ({ scenes: s.scenes.map((sc) => (sc.id === id ? { ...sc, active: true } : sc)) }))
    api.executeScene(id).catch(console.error)
  },

  setUser: (user) => set(() => ({ user })),
  logout: () => set(() => ({ user: null, devices: [], rooms: [], scenes: [], connected: false })),

  setConnected: (connected) => set(() => ({ connected })),
  setLoading: (loading) => set(() => ({ loading })),
  setError: (error) => set(() => ({ error })),

  loadFromAPI: async () => {
    set({ loading: true, error: null })
    try {
      const [devicesRes, scenesRes] = await Promise.all([
        api.getDevices(),
        api.getScenes(),
      ])

      const devices: Device[] = devicesRes.data.data ?? devicesRes.data
      const scenes: Scene[] = scenesRes.data.data ?? scenesRes.data
      const rooms = groupDevicesIntoRooms(devices)

      set({ devices, rooms, scenes, loading: false, connected: true })
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? 'Не удалось подключиться к серверу'
      set({ loading: false, error: msg, connected: false })
    }
  },

  loadMockData: () => {
    get().loadFromAPI()
  },
}))
