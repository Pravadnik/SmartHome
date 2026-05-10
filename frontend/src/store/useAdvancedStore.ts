import { create } from 'zustand'
import type { Device, Room, Scene, User } from '../types'

interface Schedule {
  id: number
  name: string
  time_of_day: string
  enabled: boolean
  scene_name?: string
  last_executed_at?: string
}

interface Notification {
  id: number
  title: string
  message: string
  type: 'info' | 'warning' | 'error' | 'success'
  is_read: boolean
  created_at: string
}

interface HistoryEntry {
  id: number
  name: string
  action: string
  triggered_by: string
  created_at: string
}

interface SmartHomeState {
  // Main data
  devices: Device[]
  rooms: Room[]
  scenes: Scene[]
  user: User | null

  // Advanced features
  schedules: Schedule[]
  notifications: Notification[]
  history: HistoryEntry[]

  // UI state
  loading: boolean
  error: string | null
  connected: boolean

  // Actions
  setDevices: (devices: Device[]) => void
  setRooms: (rooms: Room[]) => void
  setScenes: (scenes: Scene[]) => void
  setSchedules: (schedules: Schedule[]) => void
  setNotifications: (notifications: Notification[]) => void
  setHistory: (history: HistoryEntry[]) => void

  toggleDevice: (id: string, status: boolean) => void
  updateDevice: (id: string, updates: Partial<Device>) => void
  deleteDevice: (id: string) => void

  addRoom: (room: Room) => void
  updateRoom: (id: string, updates: Partial<Room>) => void

  addScene: (scene: Scene) => void
  executeScene: (id: string) => void

  setUser: (user: User | null) => void
  setConnected: (connected: boolean) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void

  addNotification: (notif: Notification) => void
  markNotificationRead: (id: number) => void
  clearNotifications: () => void

  addHistoryEntry: (entry: HistoryEntry) => void
}

export const useSmartHomeStore = create<SmartHomeState>((set) => ({
  // Initial state
  devices: [],
  rooms: [],
  scenes: [],
  user: null,
  schedules: [],
  notifications: [],
  history: [],
  loading: false,
  error: null,
  connected: false,

  // Setters for bulk updates
  setDevices: (devices) => set({ devices }),
  setRooms: (rooms) => set({ rooms }),
  setScenes: (scenes) => set({ scenes }),
  setSchedules: (schedules) => set({ schedules }),
  setNotifications: (notifications) => set({ notifications }),
  setHistory: (history) => set({ history }),

  // Device actions
  toggleDevice: (id, status) =>
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === id ? { ...d, status } : d
      ),
    })),

  updateDevice: (id, updates) =>
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === id ? { ...d, ...updates } : d
      ),
    })),

  deleteDevice: (id) =>
    set((state) => ({
      devices: state.devices.filter((d) => d.id !== id),
    })),

  // Room actions
  addRoom: (room) => set((state) => ({ rooms: [...state.rooms, room] })),

  updateRoom: (id, updates) =>
    set((state) => ({
      rooms: state.rooms.map((r) =>
        r.id === id ? { ...r, ...updates } : r
      ),
    })),

  // Scene actions
  addScene: (scene) => set((state) => ({ scenes: [...state.scenes, scene] })),

  executeScene: (id) =>
    set((state) => ({
      scenes: state.scenes.map((s) =>
        s.id === id ? { ...s, executed_at: new Date().toISOString() } : s
      ),
    })),

  // User actions
  setUser: (user) => set({ user }),

  // Connection state
  setConnected: (connected) => set({ connected }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),

  // Notification actions
  addNotification: (notif) =>
    set((state) => ({
      notifications: [notif, ...state.notifications].slice(0, 50),
    })),

  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, is_read: true } : n
      ),
    })),

  clearNotifications: () => set({ notifications: [] }),

  // History actions
  addHistoryEntry: (entry) =>
    set((state) => ({
      history: [entry, ...state.history].slice(0, 100),
    })),
}))

export type { Schedule, Notification, HistoryEntry, SmartHomeState }
