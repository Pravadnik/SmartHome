import type { Device, Room, Scene, User } from './types.js'

export interface DeviceRepository {
  devices: Map<string, Device>
  add: (device: Device) => void
  get: (id: string) => Device | undefined
  getAll: () => Device[]
  update: (id: string, updates: Partial<Device>) => boolean
  delete: (id: string) => boolean
}

export interface RoomRepository {
  rooms: Map<string, Room>
  add: (room: Room) => void
  get: (id: string) => Room | undefined
  getAll: () => Room[]
  update: (id: string, updates: Partial<Room>) => boolean
  delete: (id: string) => boolean
}

export interface SceneRepository {
  scenes: Map<string, Scene>
  add: (scene: Scene) => void
  get: (id: string) => Scene | undefined
  getAll: () => Scene[]
  update: (id: string, updates: Partial<Scene>) => boolean
  delete: (id: string) => boolean
  execute: (id: string) => boolean
}

export interface UserRepository {
  users: Map<string, User>
  add: (user: User) => void
  get: (id: string) => User | undefined
  findByEmail: (email: string) => User | undefined
  getAll: () => User[]
}

// Mock repositories
export const createDeviceRepository = (): DeviceRepository => ({
  devices: new Map(),
  add(device) {
    this.devices.set(device.id, device)
  },
  get(id) {
    return this.devices.get(id)
  },
  getAll() {
    return Array.from(this.devices.values())
  },
  update(id, updates) {
    const device = this.devices.get(id)
    if (!device) return false
    this.devices.set(id, { ...device, ...updates })
    return true
  },
  delete(id) {
    return this.devices.delete(id)
  },
})

export const createRoomRepository = (): RoomRepository => ({
  rooms: new Map(),
  add(room) {
    this.rooms.set(room.id, room)
  },
  get(id) {
    return this.rooms.get(id)
  },
  getAll() {
    return Array.from(this.rooms.values())
  },
  update(id, updates) {
    const room = this.rooms.get(id)
    if (!room) return false
    this.rooms.set(id, { ...room, ...updates })
    return true
  },
  delete(id) {
    return this.rooms.delete(id)
  },
})

export const createSceneRepository = (): SceneRepository => ({
  scenes: new Map(),
  add(scene) {
    this.scenes.set(scene.id, scene)
  },
  get(id) {
    return this.scenes.get(id)
  },
  getAll() {
    return Array.from(this.scenes.values())
  },
  update(id, updates) {
    const scene = this.scenes.get(id)
    if (!scene) return false
    this.scenes.set(id, { ...scene, ...updates })
    return true
  },
  delete(id) {
    return this.scenes.delete(id)
  },
  execute(id) {
    const scene = this.scenes.get(id)
    if (!scene) return false
    // Execute scene logic here
    console.log(`📍 Executing scene: ${scene.name}`)
    return true
  },
})

export const createUserRepository = (): UserRepository => ({
  users: new Map(),
  add(user) {
    this.users.set(user.id, user)
  },
  get(id) {
    return this.users.get(id)
  },
  getAll() {
    return Array.from(this.users.values())
  },
  findByEmail(email) {
    return Array.from(this.users.values()).find((user) => user.email === email)
  },
})
