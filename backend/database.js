const Database = require('better-sqlite3')
const path = require('path')
const { hashPassword } = require('./auth')

const DB_PATH = path.join(__dirname, 'smarthome.db')
const db = new Database(DB_PATH)

// Enable WAL for better concurrency
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

// ── Schema ────────────────────────────────────────────────────────────────────

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    role          TEXT    NOT NULL DEFAULT 'user',
    created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS devices (
    id           TEXT    PRIMARY KEY,
    name         TEXT    NOT NULL,
    type         TEXT    NOT NULL,
    room         TEXT    NOT NULL,
    status       INTEGER NOT NULL DEFAULT 0,
    power        REAL,
    temperature  REAL,
    humidity     REAL,
    icon         TEXT,
    last_updated TEXT    NOT NULL DEFAULT (datetime('now')),
    mqtt_topic   TEXT,
    voltage      REAL,
    current_a    REAL,
    energy_kwh   REAL,
    frequency    REAL,
    power_factor REAL
  );

  CREATE TABLE IF NOT EXISTS scenes (
    id          TEXT    PRIMARY KEY,
    name        TEXT    NOT NULL,
    description TEXT    NOT NULL DEFAULT '',
    active      INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS scene_devices (
    scene_id  TEXT    NOT NULL REFERENCES scenes(id) ON DELETE CASCADE,
    device_id TEXT    NOT NULL,
    action    INTEGER NOT NULL DEFAULT 0,
    value     REAL
  );

  CREATE TABLE IF NOT EXISTS history (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT NOT NULL,
    action       TEXT NOT NULL,
    triggered_by TEXT NOT NULL DEFAULT 'api',
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    message    TEXT NOT NULL,
    type       TEXT NOT NULL DEFAULT 'info',
    is_read    INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS schedules (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    device_id  TEXT NOT NULL,
    action     TEXT NOT NULL,
    time       TEXT NOT NULL,
    days       TEXT NOT NULL DEFAULT '[0,1,2,3,4,5,6]',
    enabled    INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS automations (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT    NOT NULL,
    enabled          INTEGER NOT NULL DEFAULT 1,
    trigger_type     TEXT    NOT NULL,
    trigger_device_id TEXT,
    trigger_condition TEXT   NOT NULL DEFAULT 'is',
    trigger_value    TEXT    NOT NULL,
    action_type      TEXT    NOT NULL,
    action_target_id TEXT,
    action_value     TEXT,
    last_triggered   TEXT,
    created_at       TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`)

// ── Seed ──────────────────────────────────────────────────────────────────────

async function seed() {
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c
  if (userCount > 0) return // already seeded

  const hash = await hashPassword('demo123')
  db.prepare(`INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')`)
    .run('Demo User', 'demo@smarthome.local', hash)

  const devices = [
    { id: '1', name: 'Основной свет',    type: 'light',      room: 'living-room', status: 1, power: 75,  temperature: null, humidity: null, icon: '💡' },
    { id: '2', name: 'Кондиционер',      type: 'thermostat', room: 'living-room', status: 1, power: null, temperature: 22,  humidity: 45,   icon: '❄️' },
    { id: '3', name: 'Входная дверь',    type: 'lock',       room: 'hallway',     status: 1, power: null, temperature: null, humidity: null, icon: '🔒' },
    { id: '4', name: 'Свет в спальне',   type: 'light',      room: 'bedroom',     status: 0, power: 0,   temperature: null, humidity: null, icon: '💡' },
    { id: '5', name: 'Кухонная розетка', type: 'plug',       room: 'kitchen',     status: 1, power: 120, temperature: null, humidity: null, icon: '🔌' },
    { id: '6', name: 'Камера',           type: 'camera',     room: 'hallway',     status: 1, power: null, temperature: null, humidity: null, icon: '📹' },
  ]
  const insertDevice = db.prepare(`
    INSERT OR IGNORE INTO devices (id, name, type, room, status, power, temperature, humidity, icon)
    VALUES (@id, @name, @type, @room, @status, @power, @temperature, @humidity, @icon)
  `)
  for (const d of devices) insertDevice.run(d)

  const insertScene = db.prepare(`INSERT OR IGNORE INTO scenes (id, name, description) VALUES (?, ?, ?)`)
  insertScene.run('s1', 'Кино-режим', 'Приглушить свет и закрыть шторы')
  insertScene.run('s2', 'Доброе утро', 'Включить свет и настроить температуру')

  db.prepare(`INSERT OR IGNORE INTO scene_devices VALUES ('s1','1',0,20)`).run()
  db.prepare(`INSERT OR IGNORE INTO scene_devices VALUES ('s2','1',1,100)`).run()
  db.prepare(`INSERT OR IGNORE INTO scene_devices VALUES ('s2','2',1,21)`).run()

  // Seed истории — последние 3 дня
  const insertHistory = db.prepare(`INSERT INTO history (name, action, triggered_by, created_at) VALUES (?, ?, ?, ?)`)
  const historyEntries = [
    ['Основной свет',    'turned_on',   'user',      offsetTime(-3, 8, 10)],
    ['Кондиционер',      'turned_on',   'schedule',  offsetTime(-3, 8, 15)],
    ['Доброе утро',      'scene_run',   'user',      offsetTime(-3, 8, 16)],
    ['Кухонная розетка', 'turned_on',   'user',      offsetTime(-3, 12, 5)],
    ['Свет в спальне',   'turned_on',   'user',      offsetTime(-3, 20, 30)],
    ['Основной свет',    'turned_off',  'schedule',  offsetTime(-3, 23, 0)],
    ['Входная дверь',    'locked',      'user',      offsetTime(-2, 9, 0)],
    ['Кондиционер',      'turned_off',  'user',      offsetTime(-2, 10, 45)],
    ['Кино-режим',       'scene_run',   'user',      offsetTime(-2, 19, 0)],
    ['Основной свет',    'turned_on',   'websocket', offsetTime(-2, 19, 1)],
    ['Камера',           'turned_on',   'schedule',  offsetTime(-1, 8, 0)],
    ['Кухонная розетка', 'turned_off',  'user',      offsetTime(-1, 13, 20)],
    ['Входная дверь',    'unlocked',    'user',      offsetTime(-1, 17, 55)],
    ['Свет в спальне',   'turned_off',  'schedule',  offsetTime(-1, 23, 30)],
    ['Основной свет',    'turned_on',   'user',      offsetTime(0, 8, 0)],
    ['Кондиционер',      'turned_on',   'schedule',  offsetTime(0, 9, 0)],
  ]
  for (const [name, action, by, at] of historyEntries) {
    insertHistory.run(name, action, by, at)
  }
}

function offsetTime(daysAgo, h, m) {
  const d = new Date()
  d.setDate(d.getDate() + daysAgo)
  d.setHours(h, m, 0, 0)
  return d.toISOString().replace('T', ' ').slice(0, 19)
}

module.exports = { db, seed }
