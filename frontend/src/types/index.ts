export type DeviceType = 'light' | 'thermostat' | 'lock' | 'camera' | 'speaker' | 'plug' | 'sensor'

export interface Device {
  id: string
  name: string
  room: string
  type: DeviceType
  status: boolean
  power?: number
  temperature?: number
  humidity?: number
  lastUpdated: string
  icon?: string
  mqttTopic?: string
  voltage?: number
  currentA?: number
  energyKwh?: number
  frequency?: number
  powerFactor?: number
}

export interface Room {
  id: string
  name: string
  icon?: string
  devices: Device[]
}

export interface Scene {
  id: string
  name: string
  description: string
  devices: {
    deviceId: string
    action: boolean
    value?: number
  }[]
  active: boolean
  createdAt: string
}

export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'user' | 'guest'
  avatar?: string
}

export interface HistoryEvent {
  id: string
  timestamp: string
  deviceId: string
  deviceName: string
  action: string
  value?: string | number | boolean
  userId: string
}

export interface SmartHomeState {
  devices: Device[]
  rooms: Room[]
  scenes: Scene[]
  user: User | null
  loading: boolean
  error: string | null
  connected: boolean
}
