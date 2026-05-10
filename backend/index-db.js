const express = require('express')
const http = require('http')
const socketIo = require('socket.io')
const cors = require('cors')
const { Pool } = require('pg')
const { generateToken, verifyToken, hashPassword, comparePassword, authMiddleware, roleMiddleware } = require('./auth')

const app = express()
const server = http.createServer(app)
const io = socketIo(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
})

// CORS middleware
app.use(cors())
app.use(express.json())

// PostgreSQL Connection Pool
const pool = new Pool({
  user: 'postgres',
  password: 'postgres',
  host: 'localhost',
  port: 5432,
  database: 'smarthome'
})

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err)
})

// ============================================
// Helper Functions
// ============================================

async function query(text, params) {
  const start = Date.now()
  try {
    const result = await pool.query(text, params)
    const duration = Date.now() - start
    console.log('✅ Executed query', { text, duration, rows: result.rowCount })
    return result
  } catch (error) {
    console.error('❌ Database error:', error.message)
    throw error
  }
}

// ============================================
// REST API Endpoints
// ============================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: 'PostgreSQL'
  })
})

// ============================================
// AUTH ENDPOINTS
// ============================================

// Register new user
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body
  try {
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Missing required fields' })
    }

    // Check if user exists
    const existResult = await query(`SELECT id FROM users WHERE email = $1`, [email])
    if (existResult.rows.length > 0) {
      return res.status(409).json({ error: 'User already exists' })
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role) 
       VALUES ($1, $2, $3, 'user') 
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    )

    const user = result.rows[0]
    const token = generateToken(user.id, user.email, user.role)

    res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Login
app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  try {
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' })
    }

    // Find user
    const result = await query(`SELECT id, name, email, password_hash, role FROM users WHERE email = $1`, [email])
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const user = result.rows[0]

    // Verify password
    const passMatch = await comparePassword(password, user.password_hash)
    if (!passMatch) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const token = generateToken(user.id, user.email, user.role)

    res.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      token
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get current user
app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, email, role FROM users WHERE id = $1`,
      [req.user.userId]
    )

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Update user profile
app.put('/api/auth/me', authMiddleware, async (req, res) => {
  const { name } = req.body
  try {
    const result = await query(
      `UPDATE users SET name = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, name, email, role`,
      [name || req.user.email, req.user.userId]
    )

    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get all devices
app.get('/api/devices', async (req, res) => {
  try {
    const result = await query(`
      SELECT d.id, d.name, d.type, r.name as room, d.status, d.power_usage as power, d.icon
      FROM devices d
      JOIN rooms r ON d.room_id = r.id
      JOIN users u ON d.user_id = u.id
      WHERE u.email = 'demo@smarthome.local'
      ORDER BY r.name, d.name
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get device by ID
app.get('/api/devices/:id', async (req, res) => {
  try {
    const result = await query(
      `SELECT d.id, d.name, d.type, r.name as room, d.status, d.power_usage as power, d.icon
       FROM devices d
       JOIN rooms r ON d.room_id = r.id
       WHERE d.id = $1`,
      [req.params.id]
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Device not found' })
    }
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Update device
app.put('/api/devices/:id', async (req, res) => {
  const { status } = req.body
  try {
    // Get user ID
    const userResult = await query(`SELECT id FROM users WHERE email = 'demo@smarthome.local'`)
    const userId = userResult.rows[0].id

    // Update device
    const updateResult = await query(
      `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 AND user_id = $3
       RETURNING id, name, type, status, power_usage as power, icon`,
      [status, req.params.id, userId]
    )

    if (updateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Device not found' })
    }

    const device = updateResult.rows[0]

    // Log to history
    await query(
      `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [device.id, status ? 'turned_on' : 'turned_off', {}, { status }, 'api', userId]
    )

    // Broadcast update to all connected clients
    io.emit('device:updated', {
      id: device.id,
      name: device.name,
      status: device.status
    })

    res.json(device)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get all rooms
app.get('/api/rooms', async (req, res) => {
  try {
    const result = await query(`
      SELECT r.id, r.name, r.icon, COUNT(d.id) as device_count
      FROM rooms r
      LEFT JOIN devices d ON r.id = d.room_id
      JOIN users u ON r.user_id = u.id
      WHERE u.email = 'demo@smarthome.local'
      GROUP BY r.id, r.name, r.icon
      ORDER BY r.name
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get all scenes
app.get('/api/scenes', async (req, res) => {
  try {
    const result = await query(`
      SELECT s.id, s.name, s.description, COUNT(sd.device_id) as device_count
      FROM scenes s
      LEFT JOIN scene_devices sd ON s.id = sd.scene_id
      JOIN users u ON s.user_id = u.id
      WHERE u.email = 'demo@smarthome.local'
      GROUP BY s.id, s.name, s.description
      ORDER BY s.name
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Execute scene
app.post('/api/scenes/:id/execute', async (req, res) => {
  try {
    // Get user ID
    const userResult = await query(`SELECT id FROM users WHERE email = 'demo@smarthome.local'`)
    const userId = userResult.rows[0].id

    // Get scene
    const sceneResult = await query(
      `SELECT id, name FROM scenes WHERE id = $1 AND user_id = $2`,
      [req.params.id, userId]
    )

    if (sceneResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scene not found' })
    }

    const scene = sceneResult.rows[0]

    // Get scene devices
    const devicesResult = await query(`
      SELECT sd.device_id, sd.target_status, sd.delay_ms
      FROM scene_devices sd
      WHERE sd.scene_id = $1
      ORDER BY sd.delay_ms
    `, [scene.id])

    // Update devices
    for (const sd of devicesResult.rows) {
      if (sd.delay_ms > 0) {
        await new Promise(resolve => setTimeout(resolve, sd.delay_ms))
      }

      await query(
        `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [sd.target_status, sd.device_id]
      )

      // Broadcast device update
      const deviceResult = await query(
        `SELECT id, name, status FROM devices WHERE id = $1`,
        [sd.device_id]
      )
      io.emit('device:updated', deviceResult.rows[0])

      // Log to history
      await query(
        `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sd.device_id, sd.target_status ? 'turned_on' : 'turned_off', {}, { status: sd.target_status }, 'scene', userId]
      )
    }

    // Broadcast scene execution
    io.emit('scene:executed', {
      id: scene.id,
      name: scene.name
    })

    res.json({ success: true, scene: scene })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get device history
app.get('/api/history', async (req, res) => {
  try {
    const result = await query(`
      SELECT dh.id, d.name, dh.action, dh.new_value, dh.triggered_by, dh.created_at
      FROM device_history dh
      JOIN devices d ON dh.device_id = d.id
      JOIN users u ON d.user_id = u.id
      WHERE u.email = 'demo@smarthome.local'
      ORDER BY dh.created_at DESC
      LIMIT 50
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get scheduled tasks
app.get('/api/schedules', async (req, res) => {
  try {
    const result = await query(`
      SELECT s.id, s.name, s.description, s.enabled, s.time_of_day, sc.name as scene_name, s.last_executed_at
      FROM schedules s
      LEFT JOIN scenes sc ON s.scene_id = sc.id
      JOIN users u ON s.user_id = u.id
      WHERE u.email = 'demo@smarthome.local'
      ORDER BY s.time_of_day
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get notifications
app.get('/api/notifications', async (req, res) => {
  try {
    const result = await query(`
      SELECT id, title, message, type, is_read, created_at
      FROM notifications
      WHERE user_id = (SELECT id FROM users WHERE email = 'demo@smarthome.local')
      ORDER BY created_at DESC
      LIMIT 20
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Mark notification as read
app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    const result = await query(
      `UPDATE notifications SET is_read = true, read_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, title, is_read`,
      [req.params.id]
    )
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Get statistics
app.get('/api/stats', async (req, res) => {
  try {
    const devicesResult = await query(`
      SELECT 
        COUNT(*) as total_devices,
        SUM(CASE WHEN status = true THEN 1 ELSE 0 END) as active_devices,
        SUM(power_usage) as total_power
      FROM devices
      JOIN users u ON devices.user_id = u.id
      WHERE u.email = 'demo@smarthome.local'
    `)

    const historyResult = await query(`
      SELECT COUNT(*) as total_events
      FROM device_history
      WHERE DATE(created_at) = CURRENT_DATE
    `)

    res.json({
      devices: devicesResult.rows[0],
      today_events: historyResult.rows[0].total_events
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============================================
// WebSocket Events
// ============================================

io.on('connection', (socket) => {
  console.log(`✅ Client connected: ${socket.id}`)

  // Device toggle
  socket.on('device:toggle', async (data) => {
    try {
      console.log(`📡 Toggling device: ${data.id}`)
      
      // Get user ID
      const userResult = await query(`SELECT id FROM users WHERE email = 'demo@smarthome.local'`)
      const userId = userResult.rows[0].id

      // Get current device status
      const deviceResult = await query(
        `SELECT id, name, status FROM devices WHERE id = $1 AND user_id = $2`,
        [data.id, userId]
      )

      if (deviceResult.rows.length === 0) {
        socket.emit('error', { message: 'Device not found' })
        return
      }

      const device = deviceResult.rows[0]
      const newStatus = !device.status

      // Update device
      await query(
        `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [newStatus, device.id]
      )

      // Log to history
      await query(
        `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [device.id, newStatus ? 'turned_on' : 'turned_off', { status: device.status }, { status: newStatus }, 'websocket', userId]
      )

      // Create notification
      await query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)`,
        [userId, 'Device Updated', `${device.name} is now ${newStatus ? 'ON' : 'OFF'}`, 'info']
      )

      // Broadcast to all clients
      io.emit('device:updated', {
        id: device.id,
        name: device.name,
        status: newStatus
      })
    } catch (err) {
      console.error('Error toggling device:', err)
      socket.emit('error', { message: err.message })
    }
  })

  // Scene execution
  socket.on('scene:execute', async (data) => {
    try {
      console.log(`🎬 Executing scene: ${data.id}`)

      const userResult = await query(`SELECT id FROM users WHERE email = 'demo@smarthome.local'`)
      const userId = userResult.rows[0].id

      // Get scene
      const sceneResult = await query(
        `SELECT id, name FROM scenes WHERE id = $1 AND user_id = $2`,
        [data.id, userId]
      )

      if (sceneResult.rows.length === 0) {
        socket.emit('error', { message: 'Scene not found' })
        return
      }

      const scene = sceneResult.rows[0]

      // Get scene devices
      const devicesResult = await query(`
        SELECT sd.device_id, sd.target_status, sd.delay_ms
        FROM scene_devices sd
        WHERE sd.scene_id = $1
      `, [scene.id])

      // Update devices with delays
      for (const sd of devicesResult.rows) {
        if (sd.delay_ms > 0) {
          await new Promise(resolve => setTimeout(resolve, sd.delay_ms))
        }

        await query(
          `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
          [sd.target_status, sd.device_id]
        )

        // Get updated device and broadcast
        const updatedDevice = await query(`SELECT id, name, status FROM devices WHERE id = $1`, [sd.device_id])
        io.emit('device:updated', updatedDevice.rows[0])

        // Log to history
        await query(
          `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [sd.device_id, sd.target_status ? 'turned_on' : 'turned_off', {}, { status: sd.target_status }, 'scene', userId]
        )
      }

      // Create notification
      await query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)`,
        [userId, 'Scene Executed', `Activated: ${scene.name}`, 'success']
      )

      // Broadcast scene execution
      io.emit('scene:executed', {
        id: scene.id,
        name: scene.name
      })
    } catch (err) {
      console.error('Error executing scene:', err)
      socket.emit('error', { message: err.message })
    }
  })

  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`)
  })
})

// ============================================
// Error Handling
// ============================================

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason)
})

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error)
  process.exit(1)
})

// ============================================
// Server Startup
// ============================================

const PORT = process.env.PORT || 3000

server.listen(PORT, () => {
  console.log('🏠 SmartHome Backend running on http://localhost:' + PORT)
  console.log('📊 API available at http://localhost:' + PORT + '/api')
  console.log('📍 Database: PostgreSQL (smarthome)')
  console.log('🔌 WebSocket ready for connections')
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n⛔ Shutting down gracefully...')
  server.close(() => {
    console.log('Server closed')
    pool.end(() => {
      console.log('Pool ended')
      process.exit(0)
    })
  })
})
