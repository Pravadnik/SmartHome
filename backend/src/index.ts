import express from 'express'
import cors from 'cors'
import { Server } from 'socket.io'
import http from 'http'
import {
  createDeviceRepository,
  createRoomRepository,
  createSceneRepository,
  createUserRepository,
} from './models/index'
import { createDeviceRoutes } from './routes/devices'
import { createSceneRoutes } from './routes/scenes'

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})

// Middleware
app.use(cors())
app.use(express.json())

// Repositories
const deviceRepo = createDeviceRepository()
const roomRepo = createRoomRepository()
const sceneRepo = createSceneRepository()
const userRepo = createUserRepository()

// Mock data initialization
const initializeMockData = () => {
  // Add sample devices
  const devices = [
    {
      id: '1',
      name: 'Main Light',
      room: 'living-room',
      type: 'light' as const,
      status: true,
      power: 75,
      lastUpdated: new Date().toISOString(),
    },
    {
      id: '2',
      name: 'AC Unit',
      room: 'living-room',
      type: 'thermostat' as const,
      status: true,
      temperature: 22,
      humidity: 45,
      lastUpdated: new Date().toISOString(),
    },
    {
      id: '3',
      name: 'Front Door',
      room: 'hallway',
      type: 'lock' as const,
      status: true,
      lastUpdated: new Date().toISOString(),
    },
  ]

  devices.forEach((device) => deviceRepo.add(device))

  // Add sample user
  const user = {
    id: 'user1',
    name: 'Admin User',
    email: 'admin@smarthome.local',
    role: 'admin' as const,
  }

  userRepo.add(user)
}

initializeMockData()

// Routes
app.use('/api/devices', createDeviceRoutes(deviceRepo))
app.use('/api/scenes', createSceneRoutes(sceneRepo))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.get('/api/stats', (req, res) => {
  res.json({
    devices: deviceRepo.getAll().length,
    rooms: roomRepo.getAll().length,
    scenes: sceneRepo.getAll().length,
    users: userRepo.getAll().length,
  })
})

// WebSocket events
io.on('connection', (socket) => {
  console.log(`🔌 User connected: ${socket.id}`)

  socket.on('device:toggle', (data: { deviceId: string; status: boolean }) => {
    const device = deviceRepo.get(data.deviceId)
    if (device) {
      deviceRepo.update(data.deviceId, { status: data.status, lastUpdated: new Date().toISOString() })
      io.emit('device:updated', deviceRepo.get(data.deviceId))
    }
  })

  socket.on('scene:execute', (data: { sceneId: string }) => {
    sceneRepo.execute(data.sceneId)
    io.emit('scene:executed', { sceneId: data.sceneId, timestamp: new Date().toISOString() })
  })

  socket.on('disconnect', () => {
    console.log(`👋 User disconnected: ${socket.id}`)
  })
})

// Start server
const PORT = parseInt(process.env.PORT || '3000', 10)
server.listen(PORT, () => {
  console.log(`\n🏠 SmartHome Backend running on http://localhost:${PORT}`)
  console.log(`📊 API available at http://localhost:${PORT}/api`)
  console.log(`🔌 WebSocket ready for connections\n`)
})

export default app
