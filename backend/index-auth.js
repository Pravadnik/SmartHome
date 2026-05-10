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

// Middleware
app.use(cors())
app.use(express.json())

// PostgreSQL Connection Pool
const pool = new Pool({
  user: 'smarthome_app',
  password: 'app_password_123',
  host: 'localhost',
  port: 5432,
  database: 'smarthome'
})

async function query(text, params) {
  try {
    const result = await pool.query(text, params)
    return result
  } catch (error) {
    console.error('❌ Ошибка базы данных:', error.message)
    throw error
  }
}

// ============================================
// AUTH ENDPOINTS
// ============================================

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body
  try {
    const existResult = await query(`SELECT id FROM users WHERE email = $1`, [email])
    if (existResult.rows.length > 0) {
      return res.status(409).json({ error: 'Пользователь уже существует' })
    }

    const passwordHash = await hashPassword(password)
    const result = await query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'user') 
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    )

    const user = result.rows[0]
    const token = generateToken(user.id, user.email, user.role)
    res.status(201).json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, token })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  try {
    const result = await query(`SELECT id, name, email, password_hash, role FROM users WHERE email = $1`, [email])
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Невер ные учётные данные' })
    }

    const user = result.rows[0]
    const passMatch = await comparePassword(password, user.password_hash)
    if (!passMatch) {
      return res.status(401).json({ error: 'Неверные учётные данные' })
    }

    const token = generateToken(user.id, user.email, user.role)
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, token })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const result = await query(`SELECT id, name, email, role FROM users WHERE id = $1`, [req.user.userId])
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' })
    }
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============================================
// PUBLIC ENDPOINTS
// ============================================

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), database: 'PostgreSQL' })
})

// ============================================
// PROTECTED ENDPOINTS (require auth)
// ============================================

app.get('/api/devices', authMiddleware, async (req, res) => {
  try {
    const result = await query(`
      SELECT d.id, d.name, d.type, r.name as room, d.status, d.power_usage as power, d.icon
      FROM devices d
      JOIN rooms r ON d.room_id = r.id
      WHERE d.user_id = $1
      ORDER BY r.name, d.name
    `, [req.user.userId])
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.put('/api/devices/:id', authMiddleware, async (req, res) => {
  const { status } = req.body
  try {
    const updateResult = await query(
      `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 AND user_id = $3
       RETURNING id, name, type, status, power_usage as power, icon`,
      [status, req.params.id, req.user.userId]
    )

    if (updateResult.rows.length === 0) {
        return res.status(404).json({ error: 'Устройство не найдено' })
    }

    const device = updateResult.rows[0]
    
    await query(
      `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [device.id, status ? 'turned_on' : 'turned_off', {}, { status }, 'api', req.user.userId]
    )

    io.emit('device:updated', { id: device.id, name: device.name, status: device.status })
    res.json(device)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/rooms', authMiddleware, async (req, res) => {
  try {
    const result = await query(`
      SELECT r.id, r.name, r.icon, COUNT(d.id) as device_count
      FROM rooms r
      LEFT JOIN devices d ON r.id = d.room_id
      WHERE r.user_id = $1
      GROUP BY r.id, r.name, r.icon
      ORDER BY r.name
    `, [req.user.userId])
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/scenes', authMiddleware, async (req, res) => {
  try {
    const result = await query(`
      SELECT s.id, s.name, s.description, COUNT(sd.device_id) as device_count
      FROM scenes s
      LEFT JOIN scene_devices sd ON s.id = sd.scene_id
      WHERE s.user_id = $1
      GROUP BY s.id, s.name, s.description
      ORDER BY s.name
    `, [req.user.userId])
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/scenes/:id/execute', authMiddleware, async (req, res) => {
  try {
    const sceneResult = await query(
      `SELECT id, name FROM scenes WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.userId]
    )

    if (sceneResult.rows.length === 0) {
      return res.status(404).json({ error: 'Сценарий не найден' })
    }

    const scene = sceneResult.rows[0]
    const devicesResult = await query(
      `SELECT sd.device_id, sd.target_status, sd.delay_ms
       FROM scene_devices sd
       WHERE sd.scene_id = $1
       ORDER BY sd.delay_ms`,
      [scene.id]
    )

    for (const sd of devicesResult.rows) {
      if (sd.delay_ms > 0) {
        await new Promise(resolve => setTimeout(resolve, sd.delay_ms))
      }

      await query(
        `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [sd.target_status, sd.device_id]
      )

      const deviceResult = await query(
        `SELECT id, name, status FROM devices WHERE id = $1`,
        [sd.device_id]
      )
      io.emit('device:updated', deviceResult.rows[0])

      await query(
        `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [sd.device_id, sd.target_status ? 'turned_on' : 'turned_off', {}, { status: sd.target_status }, 'scene', req.user.userId]
      )
    }

    await query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, $2, $3, $4)`,
      [req.user.userId, 'Сценарий выполнен', `Активирован: ${scene.name}`, 'success']
    )

    io.emit('scene:executed', { id: scene.id, name: scene.name })
    res.json({ success: true, сценарий: scene })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/schedules', authMiddleware, async (req, res) => {
  try {
    const result = await query(`
      SELECT s.id, s.name, s.description, s.enabled, s.time_of_day, sc.name as scene_name, s.last_executed_at
      FROM schedules s
      LEFT JOIN scenes sc ON s.scene_id = sc.id
      WHERE s.user_id = $1
      ORDER BY s.time_of_day
    `, [req.user.userId])
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/notifications', authMiddleware, async (req, res) => {
  try {
    const result = await query(`
      SELECT id, title, message, type, is_read, created_at
      FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT 20
    `, [req.user.userId])
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/history', authMiddleware, async (req, res) => {
  try {
    const result = await query(`
      SELECT dh.id, d.name, dh.action, dh.new_value, dh.triggered_by, dh.created_at
      FROM device_history dh
      JOIN devices d ON dh.device_id = d.id
      WHERE dh.user_id = $1
      ORDER BY dh.created_at DESC
      LIMIT 50
    `, [req.user.userId])
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/stats', authMiddleware, async (req, res) => {
  try {
    const devicesResult = await query(`
      SELECT 
        COUNT(*) as total_devices,
        SUM(CASE WHEN status = true THEN 1 ELSE 0 END) as active_devices,
        SUM(power_usage) as total_power
      FROM devices
      WHERE user_id = $1
    `, [req.user.userId])

    const historyResult = await query(
      `SELECT COUNT(*) as total_events FROM device_history WHERE user_id = $1 AND DATE(created_at) = CURRENT_DATE`,
      [req.user.userId]
    )

    res.json({ devices: devicesResult.rows[0], today_events: historyResult.rows[0].total_events })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ============================================
// WEBSOCKET EVENTS
// ============================================

io.on('connection', (socket) => {
  console.log(`✅ Client connected: ${socket.id}`)

  // Verify token on connection
  const token = socket.handshake.auth.token
  if (!token) {
    console.log(`❌ Connection without token rejected`)
    socket.disconnect()
    return
  }

  const decoded = verifyToken(token)
  if (!decoded) {
    console.log(`❌ Invalid token rejected`)
    socket.disconnect()
    return
  }

  socket.userId = decoded.userId

  socket.on('device:toggle', async (data) => {
    try {
      console.log(`📡 Toggling device: ${data.id}`)
      
      const deviceResult = await query(
        `SELECT id, name, status FROM devices WHERE id = $1 AND user_id = $2`,
        [data.id, socket.userId]
      )

      if (deviceResult.rows.length === 0) {
        socket.emit('error', { message: 'Устройство не найдено' })
        return
      }

      const device = deviceResult.rows[0]
      const newStatus = !device.status

      await query(
        `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
        [newStatus, device.id]
      )

      await query(
        `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [device.id, newStatus ? 'turned_on' : 'turned_off', { status: device.status }, { status: newStatus }, 'websocket', socket.userId]
      )

      await query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)`,
        [socket.userId, 'Device Updated', `${device.name} is now ${newStatus ? 'ON' : 'OFF'}`, 'info']
      )

      io.emit('device:updated', { id: device.id, name: device.name, status: newStatus })
    } catch (err) {
      console.error('Ошибка при переключении устройства:', err)
      socket.emit('error', { message: err.message })
    }
  })

  socket.on('scene:execute', async (data) => {
    try {
      console.log(`🎬 Executing scene: ${data.id}`)

      const sceneResult = await query(
        `SELECT id, name FROM scenes WHERE id = $1 AND user_id = $2`,
        [data.id, socket.userId]
      )

      if (sceneResult.rows.length === 0) {
        socket.emit('error', { message: 'Сценарий не найден' })
        return
      }

      const scene = sceneResult.rows[0]
      const devicesResult = await query(
        `SELECT sd.device_id, sd.target_status, sd.delay_ms FROM scene_devices sd WHERE sd.scene_id = $1`,
        [scene.id]
      )

      for (const sd of devicesResult.rows) {
        if (sd.delay_ms > 0) {
          await new Promise(resolve => setTimeout(resolve, sd.delay_ms))
        }

        await query(
          `UPDATE devices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
          [sd.target_status, sd.device_id]
        )

        const updatedDevice = await query(
          `SELECT id, name, status FROM devices WHERE id = $1`,
          [sd.device_id]
        )
        io.emit('device:updated', updatedDevice.rows[0])

        await query(
          `INSERT INTO device_history (device_id, action, old_value, new_value, triggered_by, user_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [sd.device_id, sd.target_status ? 'turned_on' : 'turned_off', {}, { status: sd.target_status }, 'scene', socket.userId]
        )
      }

      await query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, $2, $3, $4)`,
        [socket.userId, 'Сценарий выполнен', `Активирован: ${scene.name}`, 'success']
      )

      io.emit('scene:executed', { id: scene.id, name: scene.name })
    } catch (err) {
      console.error('Ошибка при выполнении сценария:', err)
      socket.emit('error', { message: err.message })
    }
  })

  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`)
  })
})

// ============================================
// Server Startup
// ============================================

const PORT = process.env.PORT || 3000

server.listen(PORT, () => {
  console.log('🏠 SmartHome Backend running on http://localhost:' + PORT)
  console.log('📊 API available at http://localhost:' + PORT + '/api')
  console.log('🔐 Authentication enabled (JWT)')
  console.log('🔌 WebSocket ready for connections')
})

process.on('SIGINT', () => {
  console.log('\n⛔ Shutting down gracefully...')
  server.close(() => {
    pool.end(() => {
      process.exit(0)
    })
  })
})
