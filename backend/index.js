const express = require('express')
const cors = require('cors')
const { Server } = require('socket.io')
const http = require('http')
const { generateToken, verifyToken, hashPassword, comparePassword, authMiddleware } = require('./auth')
const { db, seed } = require('./database')

const app = express()
const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
})

app.use(cors())
app.use(express.json())

// ── Notification helper ───────────────────────────────────────────────────────

function pushNotification(title, message, type = 'info') {
  const info = db.prepare(
    `INSERT INTO notifications (title, message, type) VALUES (?, ?, ?)`
  ).run(title, message, type)
  const row = db.prepare('SELECT * FROM notifications WHERE id = ?').get(info.lastInsertRowid)
  const notification = { ...row, is_read: false }
  io.emit('notification:new', notification)
  return notification
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function rowToDevice(row) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    room: row.room,
    status: row.status === 1,
    power: row.power ?? undefined,
    temperature: row.temperature ?? undefined,
    humidity: row.humidity ?? undefined,
    icon: row.icon ?? undefined,
    lastUpdated: row.last_updated,
    mqttTopic: row.mqtt_topic ?? undefined,
    voltage: row.voltage ?? undefined,
    currentA: row.current_a ?? undefined,
    energyKwh: row.energy_kwh ?? undefined,
    frequency: row.frequency ?? undefined,
    powerFactor: row.power_factor ?? undefined,
  }
}

function rowToScene(row) {
  const devices = db.prepare(`SELECT device_id as deviceId, action, value FROM scene_devices WHERE scene_id = ?`).all(row.id)
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    active: row.active === 1,
    createdAt: row.created_at,
    devices: devices.map((d) => ({ deviceId: d.deviceId, action: d.action === 1, value: d.value })),
  }
}

// ── Auth ──────────────────────────────────────────────────────────────────────

app.post('/api/auth/register', async (req, res) => {
  const { name, email, password } = req.body
  if (!name || !email || !password)
    return res.status(400).json({ error: 'Укажите имя, email и пароль' })

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email)
  if (existing)
    return res.status(409).json({ error: 'Пользователь с таким email уже существует' })

  const passwordHash = await hashPassword(password)
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c
  const role = userCount === 0 ? 'admin' : 'user'
  const info = db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)`).run(name, email, passwordHash, role)
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(info.lastInsertRowid)
  const token = generateToken(user.id, user.email, user.role)
  res.status(201).json({ user, token })
})

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
  if (!user) return res.status(401).json({ error: 'Неверные учётные данные' })

  const match = await comparePassword(password, user.password_hash)
  if (!match) return res.status(401).json({ error: 'Неверные учётные данные' })

  const token = generateToken(user.id, user.email, user.role)
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role }, token })
})

// Promote current user to admin if no admin exists yet
app.post('/api/auth/claim-admin', authMiddleware, (req, res) => {
  const adminExists = db.prepare(`SELECT id FROM users WHERE role = 'admin'`).get()
  if (adminExists) return res.status(403).json({ error: 'Admin already exists' })
  db.prepare(`UPDATE users SET role = 'admin' WHERE id = ?`).run(req.user.userId)
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.user.userId)
  const token = generateToken(user.id, user.email, user.role)
  res.json({ user, token })
})

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.user.userId)
  if (!user) return res.status(404).json({ error: 'Пользователь не найден' })
  res.json(user)
})

app.put('/api/auth/profile', authMiddleware, (req, res) => {
  const { name, email } = req.body
  if (!name || !email) return res.status(400).json({ error: 'Имя и email обязательны' })
  const existing = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, req.user.userId)
  if (existing) return res.status(409).json({ error: 'Email уже используется' })
  db.prepare('UPDATE users SET name = ?, email = ? WHERE id = ?').run(name.trim(), email.trim(), req.user.userId)
  const updated = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.user.userId)
  res.json({ success: true, user: updated })
})

app.put('/api/auth/password', authMiddleware, async (req, res) => {
  const { currentPassword, newPassword } = req.body
  if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Заполните все поля' })
  if (newPassword.length < 6) return res.status(400).json({ error: 'Минимум 6 символов' })
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.userId)
  const { comparePassword, hashPassword } = require('./auth')
  const valid = await comparePassword(currentPassword, user.password_hash)
  if (!valid) return res.status(401).json({ error: 'Неверный текущий пароль' })
  const hash = await hashPassword(newPassword)
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, req.user.userId)
  res.json({ success: true })
})

// ── Devices ───────────────────────────────────────────────────────────────────

app.get('/api/devices', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM devices ORDER BY room, name').all()
  res.json({ success: true, data: rows.map(rowToDevice) })
})

app.get('/api/devices/:id', authMiddleware, (req, res) => {
  const row = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id)
  if (!row) return res.status(404).json({ success: false, error: 'Device not found' })
  res.json({ success: true, data: rowToDevice(row) })
})

app.post('/api/devices', authMiddleware, (req, res) => {
  const { name, type, room, status = false, power, temperature, humidity, icon } = req.body
  const id = 'device_' + Date.now()
  db.prepare(`
    INSERT INTO devices (id, name, type, room, status, power, temperature, humidity, icon)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, name, type, room, status ? 1 : 0, power ?? null, temperature ?? null, humidity ?? null, icon ?? null)
  const device = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(id))
  res.status(201).json({ success: true, data: device })
})

app.put('/api/devices/:id', authMiddleware, (req, res) => {
  const row = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id)
  if (!row) return res.status(404).json({ success: false, error: 'Device not found' })

  const { name, status, power, temperature, humidity, icon, room } = req.body
  // Use explicit null check: if key present in body use its value (even null), else keep existing
  const hasPower = Object.prototype.hasOwnProperty.call(req.body, 'power')
  db.prepare(`
    UPDATE devices SET
      name = COALESCE(?, name),
      status = COALESCE(?, status),
      power = ${hasPower ? '?' : 'power'},
      temperature = COALESCE(?, temperature),
      humidity = COALESCE(?, humidity),
      icon = COALESCE(?, icon),
      room = COALESCE(?, room),
      last_updated = datetime('now')
    WHERE id = ?
  `).run(
    name ?? null,
    status !== undefined ? (status ? 1 : 0) : null,
    ...(hasPower ? [power ?? null] : []),
    temperature ?? null,
    humidity ?? null,
    icon ?? null,
    room ?? null,
    req.params.id
  )

  const updated = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id))
  if (status !== undefined) {
    db.prepare(`INSERT INTO history (name, action, triggered_by) VALUES (?, ?, 'api')`).run(
      updated.name, updated.status ? 'turned_on' : 'turned_off'
    )
    pushNotification(
      updated.status ? `${updated.name} включено` : `${updated.name} выключено`,
      `Устройство изменило статус через API`,
      updated.status ? 'success' : 'info'
    )
  }
  io.emit('device:updated', updated)
  if (status !== undefined) runAutomations(req.params.id, updated.status ? '1' : '0')
  res.json({ success: true, data: updated })
})

app.delete('/api/devices/:id', authMiddleware, (req, res) => {
  const info = db.prepare('DELETE FROM devices WHERE id = ?').run(req.params.id)
  if (info.changes === 0) return res.status(404).json({ success: false, error: 'Device not found' })
  res.json({ success: true, message: 'Device deleted' })
})

app.get('/api/devices/:id/stats', authMiddleware, (req, res) => {
  const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id)
  if (!device) return res.status(404).json({ error: 'Not found' })

  // История событий устройства
  const history = db.prepare(
    `SELECT action, triggered_by, created_at FROM history WHERE name = ? ORDER BY created_at DESC LIMIT 30`
  ).all(device.name)

  // Симулируем почасовое потребление за 24ч
  const hourly = []
  const now = new Date()
  for (let i = 23; i >= 0; i--) {
    const h = new Date(now - i * 3600000)
    const label = h.getHours() + ':00'
    const on = device.status === 1
    const base = device.power || 0
    hourly.push({
      hour: label,
      watts: on ? Math.round(base * (0.85 + Math.random() * 0.3)) : 0
    })
  }

  // Подсчёт включений/выключений
  const onCount  = history.filter(r => r.action === 'turned_on').length
  const offCount = history.filter(r => r.action === 'turned_off').length
  const todayKwh = +(hourly.reduce((s, h) => s + h.watts, 0) / 1000).toFixed(3)

  res.json({
    device: rowToDevice(device),
    stats: { onCount, offCount, todayKwh, totalEvents: history.length },
    hourly,
    history,
  })
})

// ── Schedules ─────────────────────────────────────────────────────────────────

app.get('/api/schedules', authMiddleware, (req, res) => {
  const rows = db.prepare(`
    SELECT s.*, d.name as device_name, d.icon as device_icon, d.type as device_type
    FROM schedules s LEFT JOIN devices d ON d.id = s.device_id
    ORDER BY s.time
  `).all()
  res.json(rows.map(r => ({ ...r, days: JSON.parse(r.days), enabled: r.enabled === 1 })))
})

app.post('/api/schedules', authMiddleware, (req, res) => {
  const { device_id, action, time, days = [0,1,2,3,4,5,6] } = req.body
  if (!device_id || !action || !time) return res.status(400).json({ error: 'device_id, action и time обязательны' })
  const info = db.prepare(`INSERT INTO schedules (device_id, action, time, days) VALUES (?, ?, ?, ?)`).run(
    device_id, action, time, JSON.stringify(days)
  )
  const row = db.prepare(`
    SELECT s.*, d.name as device_name, d.icon as device_icon, d.type as device_type
    FROM schedules s LEFT JOIN devices d ON d.id = s.device_id WHERE s.id = ?
  `).get(info.lastInsertRowid)
  res.status(201).json({ ...row, days: JSON.parse(row.days), enabled: row.enabled === 1 })
})

app.put('/api/schedules/:id', authMiddleware, (req, res) => {
  const { action, time, days, enabled } = req.body
  const row = db.prepare('SELECT * FROM schedules WHERE id = ?').get(req.params.id)
  if (!row) return res.status(404).json({ error: 'Not found' })
  db.prepare(`
    UPDATE schedules SET
      action  = COALESCE(?, action),
      time    = COALESCE(?, time),
      days    = COALESCE(?, days),
      enabled = COALESCE(?, enabled)
    WHERE id = ?
  `).run(
    action ?? null,
    time ?? null,
    days ? JSON.stringify(days) : null,
    enabled !== undefined ? (enabled ? 1 : 0) : null,
    req.params.id
  )
  const updated = db.prepare(`
    SELECT s.*, d.name as device_name, d.icon as device_icon, d.type as device_type
    FROM schedules s LEFT JOIN devices d ON d.id = s.device_id WHERE s.id = ?
  `).get(req.params.id)
  res.json({ ...updated, days: JSON.parse(updated.days), enabled: updated.enabled === 1 })
})

app.delete('/api/schedules/:id', authMiddleware, (req, res) => {
  const info = db.prepare('DELETE FROM schedules WHERE id = ?').run(req.params.id)
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' })
  res.json({ success: true })
})

// ── Scenes ────────────────────────────────────────────────────────────────────

app.get('/api/scenes', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM scenes ORDER BY name').all()
  res.json({ success: true, data: rows.map(rowToScene) })
})

app.post('/api/scenes', authMiddleware, (req, res) => {
  try {
    const { name, description = '', devices = [] } = req.body
    if (!name || !name.trim()) return res.status(400).json({ error: 'name обязателен' })
    const id = 'scene_' + Date.now()
    db.prepare(`INSERT INTO scenes (id, name, description) VALUES (?, ?, ?)`).run(id, name.trim(), description)
    const insertDev = db.prepare(`INSERT INTO scene_devices (scene_id, device_id, action, value) VALUES (?, ?, ?, ?)`)
    for (const d of devices) {
      if (!d.deviceId) continue
      insertDev.run(id, d.deviceId, d.action ? 1 : 0, d.value != null ? d.value : null)
    }
    res.status(201).json({ success: true, data: rowToScene(db.prepare('SELECT * FROM scenes WHERE id = ?').get(id)) })
  } catch (e) {
    console.error('POST /scenes error:', e)
    res.status(500).json({ error: String(e.message) })
  }
})

app.put('/api/scenes/:id', authMiddleware, (req, res) => {
  try {
    const scene = db.prepare('SELECT * FROM scenes WHERE id = ?').get(req.params.id)
    if (!scene) return res.status(404).json({ error: 'Not found' })
    const { name, description, devices } = req.body
    // Update name/description only if provided
    if (name !== undefined || description !== undefined) {
      db.prepare(`UPDATE scenes SET name = ?, description = ? WHERE id = ?`)
        .run(name !== undefined ? name.trim() : scene.name, description !== undefined ? description : scene.description, req.params.id)
    }
    if (Array.isArray(devices)) {
      db.prepare('DELETE FROM scene_devices WHERE scene_id = ?').run(req.params.id)
      const insertDev = db.prepare(`INSERT INTO scene_devices (scene_id, device_id, action, value) VALUES (?, ?, ?, ?)`)
      for (const d of devices) {
        if (!d.deviceId) continue
        insertDev.run(req.params.id, d.deviceId, d.action ? 1 : 0, d.value != null ? d.value : null)
      }
    }
    res.json({ success: true, data: rowToScene(db.prepare('SELECT * FROM scenes WHERE id = ?').get(req.params.id)) })
  } catch (e) {
    console.error('PUT /scenes/:id error:', e)
    res.status(500).json({ error: String(e.message) })
  }
})

app.delete('/api/scenes/:id', authMiddleware, (req, res) => {
  try {
    const info = db.prepare('DELETE FROM scenes WHERE id = ?').run(req.params.id)
    if (info.changes === 0) return res.status(404).json({ error: 'Not found' })
    res.json({ success: true })
  } catch (e) {
    res.status(500).json({ error: String(e.message) })
  }
})

app.post('/api/scenes/:id/execute', authMiddleware, (req, res) => {
  const scene = db.prepare('SELECT * FROM scenes WHERE id = ?').get(req.params.id)
  if (!scene) return res.status(404).json({ success: false, error: 'Scene not found' })

  const actions = db.prepare('SELECT * FROM scene_devices WHERE scene_id = ?').all(scene.id)
  for (const a of actions) {
    db.prepare(`UPDATE devices SET status = ?, last_updated = datetime('now') WHERE id = ?`).run(a.action, a.device_id)
    const d = db.prepare('SELECT * FROM devices WHERE id = ?').get(a.device_id)
    if (d) io.emit('device:updated', rowToDevice(d))
  }
  db.prepare(`INSERT INTO history (name, action, triggered_by) VALUES (?, 'scene_executed', 'scene')`).run(scene.name)
  pushNotification(`Сцена «${scene.name}»`, `Запущена успешно`, 'success')
  io.emit('scene:executed', { id: scene.id, name: scene.name })
  res.json({ success: true, message: 'Scene executed' })
})

// ── History & Notifications ───────────────────────────────────────────────────

app.get('/api/history', authMiddleware, (req, res) => {
  const { search, action, triggered_by, date_from, date_to, limit = 200, offset = 0 } = req.query

  const conditions = []
  const params = []

  if (search) {
    conditions.push('(name LIKE ? OR action LIKE ?)')
    params.push(`%${search}%`, `%${search}%`)
  }
  if (action && action !== 'all') {
    conditions.push('action = ?')
    params.push(action)
  }
  if (triggered_by && triggered_by !== 'all') {
    conditions.push('triggered_by = ?')
    params.push(triggered_by)
  }
  if (date_from) {
    conditions.push('created_at >= ?')
    params.push(date_from)
  }
  if (date_to) {
    conditions.push('created_at <= ?')
    params.push(date_to + ' 23:59:59')
  }

  const where = conditions.length ? 'WHERE ' + conditions.join(' AND ') : ''
  const total = db.prepare(`SELECT COUNT(*) as c FROM history ${where}`).get(...params).c
  const rows = db.prepare(`SELECT * FROM history ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(limit), parseInt(offset))

  res.json({ total, rows })
})

app.get('/api/notifications', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM notifications ORDER BY created_at DESC LIMIT 50').all()
  res.json(rows.map((r) => ({ ...r, is_read: r.is_read === 1 })))
})

app.put('/api/notifications/:id/read', authMiddleware, (req, res) => {
  const info = db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ?').run(parseInt(req.params.id))
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' })
  res.json({ success: true })
})

app.put('/api/notifications/read-all', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1').run()
  res.json({ success: true })
})

app.delete('/api/notifications/:id', authMiddleware, (req, res) => {
  const info = db.prepare('DELETE FROM notifications WHERE id = ?').run(parseInt(req.params.id))
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' })
  res.json({ success: true })
})

app.delete('/api/notifications', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM notifications').run()
  res.json({ success: true })
})

// ── Export ────────────────────────────────────────────────────────────────────

app.get('/api/export', authMiddleware, (req, res) => {
  const { format = 'json', sections = 'history,devices,scenes,schedules' } = req.query
  const include = String(sections).split(',').map(s => s.trim())

  const data = {}

  if (include.includes('devices')) {
    data.devices = db.prepare('SELECT * FROM devices ORDER BY room, name').all().map(rowToDevice)
  }
  if (include.includes('scenes')) {
    data.scenes = db.prepare('SELECT * FROM scenes ORDER BY name').all().map(rowToScene)
  }
  if (include.includes('schedules')) {
    const rows = db.prepare(`
      SELECT s.*, d.name as device_name FROM schedules s
      LEFT JOIN devices d ON d.id = s.device_id ORDER BY s.time
    `).all()
    data.schedules = rows.map(r => ({ ...r, days: JSON.parse(r.days), enabled: r.enabled === 1 }))
  }
  if (include.includes('history')) {
    data.history = db.prepare('SELECT * FROM history ORDER BY created_at DESC LIMIT 10000').all()
  }

  if (format === 'csv' && include.length === 1 && include[0] === 'history') {
    const rows = data.history ?? []
    const header = 'id,name,action,triggered_by,created_at'
    const lines = rows.map(r =>
      `${r.id},"${r.name}","${r.action}","${r.triggered_by}","${r.created_at}"`
    )
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="smarthome-history.csv"')
    return res.send('﻿' + [header, ...lines].join('\n'))
  }

  if (format === 'csv') {
    // Multi-section CSV: each section as a block separated by blank lines
    const parts = []
    for (const [key, rows] of Object.entries(data)) {
      if (!Array.isArray(rows) || rows.length === 0) continue
      const keys = Object.keys(rows[0])
      parts.push(`### ${key.toUpperCase()} ###`)
      parts.push(keys.join(','))
      for (const row of rows) {
        parts.push(keys.map(k => {
          const v = row[k]
          const str = Array.isArray(v) ? JSON.stringify(v) : String(v ?? '')
          return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str
        }).join(','))
      }
      parts.push('')
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', 'attachment; filename="smarthome-export.csv"')
    return res.send('﻿' + parts.join('\n'))
  }

  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Content-Disposition', 'attachment; filename="smarthome-export.json"')
  res.send(JSON.stringify({ exportedAt: new Date().toISOString(), ...data }, null, 2))
})

// ── Admin ─────────────────────────────────────────────────────────────────────

function adminMiddleware(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Недостаточно прав' })
  next()
}

app.get('/api/admin/users', authMiddleware, adminMiddleware, (req, res) => {
  const users = db.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at').all()
  res.json(users)
})

app.put('/api/admin/users/:id/role', authMiddleware, adminMiddleware, (req, res) => {
  const { role } = req.body
  if (!['admin', 'user', 'guest'].includes(role)) return res.status(400).json({ error: 'Неверная роль' })
  if (parseInt(req.params.id) === req.user.userId) return res.status(400).json({ error: 'Нельзя изменить свою роль' })
  const info = db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, parseInt(req.params.id))
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' })
  const user = db.prepare('SELECT id, name, email, role, created_at FROM users WHERE id = ?').get(parseInt(req.params.id))
  res.json({ success: true, user })
})

app.delete('/api/admin/users/:id', authMiddleware, adminMiddleware, (req, res) => {
  if (parseInt(req.params.id) === req.user.userId) return res.status(400).json({ error: 'Нельзя удалить себя' })
  const info = db.prepare('DELETE FROM users WHERE id = ?').run(parseInt(req.params.id))
  if (info.changes === 0) return res.status(404).json({ error: 'Not found' })
  res.json({ success: true })
})

// ── System ────────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), db: 'SQLite' })
})

app.get('/api/stats', authMiddleware, (req, res) => {
  const devices = db.prepare('SELECT COUNT(*) as c FROM devices').get().c
  const scenes  = db.prepare('SELECT COUNT(*) as c FROM scenes').get().c
  res.json({ devices, scenes })
})

// Детальная аналитика
app.get('/api/analytics', authMiddleware, (req, res) => {
  const allDevices = db.prepare('SELECT * FROM devices').all()
  const now = new Date()

  // ── Топ потребителей (по мощности) ──────────────────────────────────────────
  const topConsumers = allDevices
    .filter(d => d.power > 0)
    .map(d => ({ id: d.id, name: d.name, room: d.room, watts: d.power, icon: d.icon, active: d.status === 1 }))
    .sort((a, b) => b.watts - a.watts)
    .slice(0, 8)

  // ── Нагрузка по комнатам (текущая) ──────────────────────────────────────────
  const roomMap = {}
  for (const d of allDevices) {
    if (!roomMap[d.room]) roomMap[d.room] = { total: 0, active: 0 }
    roomMap[d.room].total  += d.power ?? 0
    roomMap[d.room].active += (d.status && d.power) ? d.power : 0
  }
  const byRoom = Object.entries(roomMap).map(([room, v]) => ({ room, ...v }))

  // ── Активность устройств по дням (из history) ────────────────────────────────
  const activityRows = db.prepare(`
    SELECT strftime('%Y-%m-%d', created_at) as day,
           action,
           COUNT(*) as cnt
    FROM history
    WHERE created_at >= datetime('now', '-30 days')
    GROUP BY day, action
    ORDER BY day ASC
  `).all()

  // Сгруппировать по дням: { day, on, off, scene }
  const actMap = {}
  for (const r of activityRows) {
    if (!actMap[r.day]) actMap[r.day] = { day: r.day, on: 0, off: 0, scene: 0 }
    if (r.action === 'turned_on')  actMap[r.day].on    += r.cnt
    if (r.action === 'turned_off') actMap[r.day].off   += r.cnt
    if (r.action === 'scene_run')  actMap[r.day].scene += r.cnt
  }
  const activityByDay = Object.values(actMap).slice(-30)

  // ── Активность по часам суток (из history за всё время) ─────────────────────
  const hourRows = db.prepare(`
    SELECT strftime('%H', created_at) as hour, COUNT(*) as cnt
    FROM history
    WHERE action = 'turned_on'
    GROUP BY hour
    ORDER BY hour ASC
  `).all()
  const byHour = Array.from({ length: 24 }, (_, h) => {
    const hh = String(h).padStart(2, '0')
    const row = hourRows.find(r => r.hour === hh)
    return { hour: `${h}:00`, cnt: row?.cnt ?? 0 }
  })

  // ── Триггеры (кто управляет чаще) ────────────────────────────────────────────
  const triggerRows = db.prepare(`
    SELECT triggered_by, COUNT(*) as cnt FROM history GROUP BY triggered_by ORDER BY cnt DESC
  `).all()

  // ── Суммарное потребление (текущее, по устройствам) ──────────────────────────
  const totalWatts = allDevices.reduce((s, d) => s + (d.status && d.power ? d.power : 0), 0)
  const estimatedDayKwh = +((totalWatts / 1000) * 24).toFixed(2)
  const estimatedMonthKwh = +(estimatedDayKwh * 30).toFixed(1)

  // ── Почасовое потребление за 24ч (реальные события + расчёт) ─────────────────
  const hourlyPower = Array.from({ length: 24 }, (_, i) => {
    const h = new Date(now.getTime() - (23 - i) * 3600000)
    const label = `${h.getHours()}:00`
    // Считаем сколько устройств было включено в этот час
    const hStr = String(h.getHours()).padStart(2, '0')
    const onCount = db.prepare(`
      SELECT COUNT(DISTINCT name) as c FROM history
      WHERE action = 'turned_on'
        AND strftime('%H', created_at) = ?
        AND created_at >= datetime('now', '-1 day')
    `).get(hStr)?.c ?? 0
    const watts = onCount > 0 ? Math.round(totalWatts * (0.4 + onCount * 0.1)) : Math.round(totalWatts * 0.3)
    return { hour: label, watts: Math.min(watts, totalWatts || 500) }
  })

  res.json({
    totalWatts,
    estimatedDayKwh,
    estimatedMonthKwh,
    topConsumers,
    byRoom,
    activityByDay,
    byHour,
    triggerRows,
    hourlyPower,
  })
})

// Статистика энергопотребления
app.get('/api/energy', authMiddleware, (req, res) => {
  const allDevices = db.prepare('SELECT * FROM devices').all()

  // Текущее потребление по комнатам
  const byRoom = {}
  for (const d of allDevices) {
    if (!byRoom[d.room]) byRoom[d.room] = 0
    if (d.status && d.power) byRoom[d.room] += d.power
  }

  const totalPower = allDevices.reduce((s, d) => s + (d.status && d.power ? d.power : 0), 0)

  // Симулируем почасовые данные за последние 24 часа
  const hourly = []
  const now = new Date()
  for (let i = 23; i >= 0; i--) {
    const hour = new Date(now - i * 3600000)
    const label = hour.getHours() + ':00'
    // Разброс ±30% от текущего
    const base = totalPower || 200
    const factor = 0.7 + Math.random() * 0.6
    hourly.push({ hour: label, watts: Math.round(base * factor) })
  }

  // Симулируем дневные данные за 7 дней
  const daily = []
  const days = ['Вс','Пн','Вт','Ср','Чт','Пт','Сб']
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000)
    const label = days[d.getDay()]
    const kwh = +(((totalPower || 200) * 24 / 1000) * (0.7 + Math.random() * 0.6)).toFixed(2)
    daily.push({ day: label, kwh })
  }

  // По устройствам
  const byDevice = allDevices
    .filter((d) => d.power > 0)
    .map((d) => ({ name: d.name, room: d.room, watts: d.status ? d.power : 0, icon: d.icon }))
    .sort((a, b) => b.watts - a.watts)

  res.json({ totalPower, byRoom, hourly, daily, byDevice })
})

// ── WebSocket ─────────────────────────────────────────────────────────────────

io.on('connection', (socket) => {
  console.log('🔌 User connected: ' + socket.id)

  socket.on('device:toggle', (data) => {
    const row = db.prepare('SELECT * FROM devices WHERE id = ?').get(data.deviceId)
    if (row) {
      db.prepare(`UPDATE devices SET status = ?, last_updated = datetime('now') WHERE id = ?`).run(data.status ? 1 : 0, data.deviceId)
      const updated = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(data.deviceId))
      db.prepare(`INSERT INTO history (name, action, triggered_by) VALUES (?, ?, 'websocket')`).run(
        updated.name, updated.status ? 'turned_on' : 'turned_off'
      )
      pushNotification(
        updated.status ? `${updated.name} включено` : `${updated.name} выключено`,
        `Изменено через интерфейс`,
        updated.status ? 'success' : 'info'
      )
      io.emit('device:updated', updated)
    }
  })

  socket.on('disconnect', () => {
    console.log('👋 User disconnected: ' + socket.id)
  })
})

// ── Automations CRUD ──────────────────────────────────────────────────────────

app.get('/api/automations', authMiddleware, (req, res) => {
  const rows = db.prepare('SELECT * FROM automations ORDER BY created_at DESC').all()
  res.json(rows.map(r => ({ ...r, enabled: r.enabled === 1 })))
})

app.post('/api/automations', authMiddleware, (req, res) => {
  const { name, trigger_type, trigger_device_id, trigger_condition, trigger_value, action_type, action_target_id, action_value } = req.body
  if (!name || !trigger_type || !action_type)
    return res.status(400).json({ error: 'Укажите название, триггер и действие' })
  const info = db.prepare(`
    INSERT INTO automations (name, trigger_type, trigger_device_id, trigger_condition, trigger_value, action_type, action_target_id, action_value)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(name, trigger_type, trigger_device_id || null, trigger_condition || 'is', trigger_value || '', action_type, action_target_id || null, action_value || null)
  const row = db.prepare('SELECT * FROM automations WHERE id = ?').get(info.lastInsertRowid)
  res.status(201).json({ ...row, enabled: row.enabled === 1 })
})

app.put('/api/automations/:id', authMiddleware, (req, res) => {
  const { name, enabled, trigger_type, trigger_device_id, trigger_condition, trigger_value, action_type, action_target_id, action_value } = req.body
  const existing = db.prepare('SELECT * FROM automations WHERE id = ?').get(req.params.id)
  if (!existing) return res.status(404).json({ error: 'Не найдено' })
  db.prepare(`
    UPDATE automations SET name=?, enabled=?, trigger_type=?, trigger_device_id=?, trigger_condition=?, trigger_value=?, action_type=?, action_target_id=?, action_value=?
    WHERE id=?
  `).run(
    name ?? existing.name,
    enabled !== undefined ? (enabled ? 1 : 0) : existing.enabled,
    trigger_type ?? existing.trigger_type,
    trigger_device_id !== undefined ? (trigger_device_id || null) : existing.trigger_device_id,
    trigger_condition ?? existing.trigger_condition,
    trigger_value ?? existing.trigger_value,
    action_type ?? existing.action_type,
    action_target_id !== undefined ? (action_target_id || null) : existing.action_target_id,
    action_value !== undefined ? (action_value || null) : existing.action_value,
    req.params.id
  )
  const row = db.prepare('SELECT * FROM automations WHERE id = ?').get(req.params.id)
  res.json({ ...row, enabled: row.enabled === 1 })
})

app.delete('/api/automations/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM automations WHERE id = ?').run(req.params.id)
  res.json({ ok: true })
})

// ── Automation runner ─────────────────────────────────────────────────────────

function runAutomations(deviceId, newStatus) {
  const automations = db.prepare(`
    SELECT * FROM automations WHERE enabled = 1 AND trigger_type = 'device_status' AND trigger_device_id = ?
  `).all(deviceId)

  for (const a of automations) {
    const triggerMet = a.trigger_condition === 'is'
      ? String(newStatus) === a.trigger_value
      : String(newStatus) !== a.trigger_value

    if (!triggerMet) continue

    if (a.action_type === 'device_toggle') {
      const targetStatus = a.action_value === '1' ? 1 : 0
      db.prepare(`UPDATE devices SET status = ?, last_updated = datetime('now') WHERE id = ?`).run(targetStatus, a.action_target_id)
      const updated = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(a.action_target_id))
      if (updated) {
        io.emit('device:updated', updated)
        db.prepare(`INSERT INTO history (name, action, triggered_by) VALUES (?, ?, 'automation')`).run(
          updated.name, targetStatus ? 'turned_on' : 'turned_off'
        )
      }
    } else if (a.action_type === 'scene_run') {
      const scene = db.prepare('SELECT * FROM scenes WHERE id = ?').get(a.action_target_id)
      if (scene) {
        const sDevices = db.prepare('SELECT * FROM scene_devices WHERE scene_id = ?').all(scene.id)
        for (const sd of sDevices) {
          const st = sd.action ? 1 : 0
          db.prepare(`UPDATE devices SET status = ?, last_updated = datetime('now') WHERE id = ?`).run(st, sd.device_id)
          const upd = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(sd.device_id))
          if (upd) io.emit('device:updated', upd)
        }
        db.prepare(`INSERT INTO history (name, action, triggered_by) VALUES (?, 'scene_run', 'automation')`).run(scene.name)
      }
    } else if (a.action_type === 'notification') {
      pushNotification(`🤖 Автоматизация: ${a.name}`, a.action_value || 'Сработало правило', 'info')
    }

    db.prepare(`UPDATE automations SET last_triggered = datetime('now') WHERE id = ?`).run(a.id)
    pushNotification(`🤖 ${a.name}`, `Автоматизация сработала`, 'success')
    console.log(`🤖 Automation triggered: ${a.name}`)
  }
}

// ── Schedule runner ───────────────────────────────────────────────────────────

function runScheduleCheck() {
  const now = new Date()
  const hhmm = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0')
  const dow = now.getDay() // 0=Sun … 6=Sat

  const schedules = db.prepare('SELECT * FROM schedules WHERE enabled = 1 AND time = ?').all(hhmm)
  for (const s of schedules) {
    let days
    try { days = JSON.parse(s.days) } catch { days = [0,1,2,3,4,5,6] }
    if (!days.includes(dow)) continue

    const status = s.action === 'on' ? 1 : 0
    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(s.device_id)
    if (!device) continue

    db.prepare(`UPDATE devices SET status = ?, last_updated = datetime('now') WHERE id = ?`).run(status, s.device_id)
    const updated = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(s.device_id))
    db.prepare(`INSERT INTO history (name, action, triggered_by) VALUES (?, ?, 'schedule')`).run(
      updated.name, status ? 'turned_on' : 'turned_off'
    )
    pushNotification(
      `⏰ Расписание: ${updated.name}`,
      `Автоматически ${s.action === 'on' ? 'включено' : 'выключено'} по расписанию`,
      s.action === 'on' ? 'success' : 'info'
    )
    io.emit('device:updated', updated)
    console.log(`⏰ Schedule: ${updated.name} → ${s.action}`)
  }
}

// ── Settings ──────────────────────────────────────────────────────────────────

app.get('/api/settings/:key', authMiddleware, (req, res) => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(req.params.key)
  res.json({ key: req.params.key, value: row?.value ?? null })
})

app.put('/api/settings/:key', authMiddleware, (req, res) => {
  const { value } = req.body
  if (value == null || value === '') {
    db.prepare('DELETE FROM settings WHERE key = ?').run(req.params.key)
  } else {
    db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(req.params.key, String(value))
  }
  res.json({ ok: true })
})

// ── MQTT / PZEM ───────────────────────────────────────────────────────────────

// Endpoint to set/clear MQTT topic for a device
app.put('/api/devices/:id/mqtt', authMiddleware, (req, res) => {
  const { mqtt_topic } = req.body
  const row = db.prepare('SELECT id FROM devices WHERE id = ?').get(req.params.id)
  if (!row) return res.status(404).json({ error: 'Device not found' })
  db.prepare('UPDATE devices SET mqtt_topic = ? WHERE id = ?').run(mqtt_topic || null, req.params.id)
  const updated = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(req.params.id))
  io.emit('device:updated', updated)
  res.json({ ok: true, device: updated })
})

function startMqttClient() {
  const MQTT_URL = process.env.MQTT_URL
  if (!MQTT_URL) {
    console.log('ℹ️  MQTT_URL not set — PZEM integration disabled')
    return null
  }

  const mqtt = require('mqtt')
  const client = mqtt.connect(MQTT_URL)

  client.on('connect', () => {
    console.log('🔌 MQTT connected:', MQTT_URL)
    // Subscribe to all smarthome power topics + wildcard
    client.subscribe(['smarthome/pzem/#', 'tele/+/SENSOR'], err => {
      if (err) console.error('MQTT subscribe error:', err)
    })
  })

  client.on('message', (topic, payload) => {
    try {
      const data = JSON.parse(payload.toString())

      // Parse PZEM fields (supports direct JSON and Tasmota format)
      const pzem = data.PZEM004T ?? data.PZEM_AC ?? data
      const power       = pzem.Power       ?? pzem.power       ?? null
      const voltage     = pzem.Voltage     ?? pzem.voltage     ?? null
      const currentA    = pzem.Current     ?? pzem.current     ?? null
      const energyKwh   = pzem.Energy      ?? pzem.energy      ?? null
      const frequency   = pzem.Frequency   ?? pzem.frequency   ?? null
      const powerFactor = pzem.Factor      ?? pzem.pf          ?? null

      // Check if this is the global PZEM topic
      const globalTopic = db.prepare(`SELECT value FROM settings WHERE key = 'pzem_global_topic'`).get()
      if (globalTopic?.value === topic) {
        const reading = { power, voltage, currentA, energyKwh, frequency, powerFactor, ts: Date.now() }
        io.emit('pzem:global', reading)
      }

      // Per-device PZEM update
      const device = db.prepare('SELECT * FROM devices WHERE mqtt_topic = ?').get(topic)
      if (device) {
        db.prepare(`
          UPDATE devices SET
            power = COALESCE(?, power),
            voltage = COALESCE(?, voltage),
            current_a = COALESCE(?, current_a),
            energy_kwh = COALESCE(?, energy_kwh),
            frequency = COALESCE(?, frequency),
            power_factor = COALESCE(?, power_factor),
            last_updated = datetime('now')
          WHERE id = ?
        `).run(power, voltage, currentA, energyKwh, frequency, powerFactor, device.id)

        const updated = rowToDevice(db.prepare('SELECT * FROM devices WHERE id = ?').get(device.id))
        io.emit('device:updated', updated)
        io.emit('pzem:data', { deviceId: device.id, power, voltage, currentA, energyKwh, frequency, powerFactor, ts: Date.now() })
      }
    } catch (e) {
      // ignore malformed messages
    }
  })

  client.on('error', err => console.error('MQTT error:', err.message))
  client.on('offline', () => console.log('⚠️  MQTT offline'))
  return client
}

// ── Start ─────────────────────────────────────────────────────────────────────

const PORT = parseInt(process.env.PORT || '3000', 10)

seed().then(() => {
  // Run schedule check every minute, aligned to wall-clock minutes
  const msToNextMinute = (60 - new Date().getSeconds()) * 1000 - new Date().getMilliseconds()
  setTimeout(() => {
    runScheduleCheck()
    setInterval(runScheduleCheck, 60_000)
  }, msToNextMinute)

  startMqttClient()

  server.listen(PORT, () => {
    console.log('\n🏠 SmartHome Backend running on http://localhost:' + PORT)
    console.log('📦 Database: SQLite (smarthome.db)')
    console.log('📊 API: http://localhost:' + PORT + '/api\n')
  })
}).catch(console.error)

module.exports = app
