# 🏗️ SmartHome Architecture Guide — Полное руководство

Этот документ объясняет как все работает изнутри.

---

## 📊 Общая схема

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Browser)                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  React Components (Header, Dashboard, Devices...)    │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↓ управление             ↑ данные     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Zustand Store (State Management)                     │   │
│  │  - devices: Device[]                                  │   │
│  │  - rooms: Room[]                                      │   │
│  │  - scenes: Scene[]                                    │   │
│  │  - setDeviceStatus(id, status)                        │   │
│  └──────────────────────────────────────────────────────┘   │
│           ↓ fetch/           ↓ emit           ↑ on event      │
└────────────┼──────────────────┼───────────────┼────────────────┘
             │                  │               │
       REST API            WebSocket        WebSocket
             │              (Socket.io)      (Socket.io)
             ↓                  ↓               ↑
┌─────────────────────────────────────────────────────────────┐
│                      Backend (Node.js)                       │
│  Express Server + Socket.io                                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  REST Endpoints                                       │   │
│  │  GET  /api/devices      ← получить все устройства   │   │
│  │  POST /api/devices      ← создать устройство         │   │
│  │  GET  /api/scenes       ← получить сценарии         │   │
│  │  POST /api/scenes       ← выполнить сценарий        │   │
│  └──────────────────────────────────────────────────────┘   │
│           ↓ ходит в                                           │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Mock Data Repositories                               │   │
│  │  ┌─────────────────┐        ┌──────────────────┐   │   │
│  │  │ DeviceRepository │        │ SceneRepository  │   │   │
│  │  │                 │        │                  │   │   │
│  │  │ devices: Map    │        │ scenes: Map      │   │   │
│  │  │ get(id)         │        │ get(id)          │   │   │
│  │  │ create(data)    │        │ execute(id)      │   │   │
│  │  │ update(id, data)│        └──────────────────┘   │   │
│  │  └─────────────────┘                               │   │
│  └──────────────────────────────────────────────────────┘   │
│           ↓ вперед можно добавить                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Future: Database (PostgreSQL/MongoDB)              │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎨 Frontend: React Components (HTML Demo)

### Текущее состояние (index.html):

**Файл:** `/index.html`

Это статический HTML с vanilla JavaScript. Никакого Build-а не нужно.

```html
<!-- Структура -->
<div class="header">              ← Заголовок + статус
<div class="dashboard">           ← 4 stat-card (энергия, температура...)
<div class="rooms-section">       ← Комнаты с устройствами
<div class="scenes-section">      ← Сценарии
```

**Как работает:**

1. **Инициализация:**
   ```javascript
   const devices = [
     { id: '1', name: 'Main Light', room: 'living-room', status: true, ... }
     // 6 устройств в памяти (не на сервере!)
   ]
   
   renderRooms()      // Рендерим комнаты
   renderScenes()     // Рендерим сценарии
   ```

2. **При клике на кнопку устройства:**
   ```javascript
   toggleDevice('1') → 
     device.status = !device.status → 
     renderRooms()                   → 
     updateActiveDevices()           → экран обновляется
   ```

3. **Это работает только в браузере.** Данные не сохраняются при перезагрузке!

**Проблема:** Данные не синхронизируются с backend.

---

## 🔌 Backend: Express Server

### Файл: `/backend/index.js` (runnable на Node v12)

Это главный сервер. Запущен на порте **3000**.

```javascript
const express = require('express')
const app = express()
const io = require('socket.io')(server, { cors: { ... } })
```

### 1️⃣ **DeviceRepository** (хранилище устройств)

```javascript
class DeviceRepository {
  constructor() {
    this.devices = new Map()
    // Pre-populate с 6 устройствами
    this.devices.set('1', {
      id: '1',
      name: 'Main Light',
      room: 'living-room',
      type: 'light',
      status: true,
      power: 75
    })
    // ... ещё 5 устройств
  }

  getAll() { return Array.from(this.devices.values()) }
  getById(id) { return this.devices.get(id) }
  
  update(id, data) {
    const device = this.devices.get(id)
    if (device) {
      Object.assign(device, data)  // Обновляем поля
      return device
    }
    return null
  }
}
```

**Что это:** In-memory хранилище. Выключишь сервер — все данные теряются.

---

### 2️⃣ **REST API Endpoints**

```javascript
// GET /api/devices
app.get('/api/devices', (req, res) => {
  const devices = deviceRepository.getAll()
  res.json(devices)
})

// PUT /api/devices/:id
app.put('/api/devices/:id', (req, res) => {
  const { status } = req.body
  const device = deviceRepository.update(req.params.id, { status })
  io.emit('device:updated', device)  // ← broadcast to all WebSocket clients
  res.json(device)
})
```

**Как это работает:**

1. Фронтенд отправляет: `PUT /api/devices/1 { status: false }`
2. Backend обновляет устройство в памяти
3. Backend отправляет WebSocket событие всем подключённым клиентам: `device:updated`
4. Все браузеры получают обновление в реальном времени

**Эндпоинты:**
```
GET    /api/devices         ← получить все
POST   /api/devices         ← создать
GET    /api/devices/:id     ← получить одно
PUT    /api/devices/:id     ← обновить
DELETE /api/devices/:id     ← удалить

GET    /api/scenes          ← получить все сценарии
POST   /api/scenes/:id/execute  ← выполнить сценарий

GET    /api/health          ← статус сервера
GET    /api/stats           ← статистика
```

---

### 3️⃣ **WebSocket (Socket.io)**

```javascript
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id)

  // Клиент отправляет: device:toggle
  socket.on('device:toggle', (data) => {
    const device = deviceRepository.getById(data.id)
    device.status = !device.status
    
    // Отправляем обновление ВСЕМ подключённым клиентам
    io.emit('device:updated', device)
  })

  // Клиент отправляет: scene:execute
  socket.on('scene:execute', (data) => {
    const scene = sceneRepository.getById(data.id)
    // активируем устройства из сценария
    scene.deviceIds.forEach(deviceId => {
      const device = deviceRepository.getById(deviceId)
      device.status = true
    })
    io.emit('scene:executed', scene)
  })
})
```

**Как работает:**

```
Браузер 1: socket.emit('device:toggle', { id: 1 })
                    ↓
                 Backend
                    ↓
        device.status = true → io.emit('device:updated')
                    ↓
    Браузер 1: получает обновление ✓
    Браузер 2: получает обновление ✓
    Браузер 3: получает обновление ✓
```

Это **real-time синхронизация**. Если откроешь два браузера, увидишь синхронные обновления!

---

## 📱 Frontend: React (в папке `/frontend/` — не запущено)

Это полноценное React приложение, но требует Node.js 16+ для работы.

### Структура

```
frontend/
├── src/
│   ├── components/
│   │   ├── Header.tsx          ← шапка
│   │   ├── Dashboard.tsx       ← статистика
│   │   ├── RoomSection.tsx     ← комнаты
│   │   ├── DeviceCard.tsx      ← карточка устройства
│   │   └── ScenesList.tsx      ← список сценариев
│   ├── store/
│   │   └── useSmartHomeStore.ts  ← Zustand (управление состоянием)
│   ├── hooks/
│   │   └── useWebSocket.ts     ← подключение к WebSocket
│   ├── services/
│   │   └── api.ts              ← HTTP запросы
│   ├── types/
│   │   └── index.ts            ← TypeScript типы
│   └── App.tsx                 ← главный компонент
└── package.json
```

---

### 🎯 Zustand Store (управление состоянием)

**Файл:** `/frontend/src/store/useSmartHomeStore.ts`

Zustand — это простая альтернатива Redux.

```typescript
import create from 'zustand'

interface SmartHomeState {
  // данные
  devices: Device[]
  rooms: Room[]
  scenes: Scene[]
  
  // actions (методы)
  setDevices(devices: Device[]): void
  setDeviceStatus(id: string, status: boolean): void
  executeScene(sceneId: string): void
}

export const useSmartHomeStore = create<SmartHomeState>((set) => ({
  devices: [],
  rooms: [],
  scenes: [],

  setDevices: (devices) => set({ devices }),

  setDeviceStatus: (id, status) =>
    set((state) => ({
      devices: state.devices.map(d =>
        d.id === id ? { ...d, status } : d
      )
    })),

  executeScene: (sceneId) => {
    // логика выполнения сценария
  }
}))
```

**Как использовать в компоненте:**

```typescript
function MyComponent() {
  const { devices, setDeviceStatus } = useSmartHomeStore()

  return (
    <div>
      {devices.map(d => (
        <button onClick={() => setDeviceStatus(d.id, !d.status)}>
          {d.name}: {d.status ? 'ON' : 'OFF'}
        </button>
      ))}
    </div>
  )
}
```

---

### 🔌 useWebSocket Hook

**Файл:** `/frontend/src/hooks/useWebSocket.ts`

Это hook для подключения к WebSocket на backend.

```typescript
export function useWebSocket() {
  useEffect(() => {
    const socket = io('http://localhost:3000', {
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    })

    // Получаем обновление от backend
    socket.on('device:updated', (device: Device) => {
      useSmartHomeStore.setState((state) => ({
        devices: state.devices.map(d =>
          d.id === device.id ? device : d
        )
      }))
    })

    // Когда компонент умирает, разключаемся
    return () => socket.disconnect()
  }, [])
}
```

**Путь данных:**

```
Backend: io.emit('device:updated', device)
              ↓
WebSocket connection
              ↓
Frontend: socket.on('device:updated', (device) => {...})
              ↓
Zustand Store обновляется
              ↓
React re-renders компоненты
              ↓
Экран обновляется
```

---

### 📤 API Service

**Файл:** `/frontend/src/services/api.ts`

Это Axios клиент для REST запросов.

```typescript
import axios from 'axios'

const API_BASE_URL = 'http://localhost:3000/api'

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

export const deviceApi = {
  getAll: () => api.get<Device[]>('/devices'),
  getById: (id: string) => api.get<Device>(`/devices/${id}`),
  update: (id: string, data: Partial<Device>) =>
    api.put<Device>(`/devices/${id}`, data),
  delete: (id: string) => api.delete(`/devices/${id}`)
}

export const sceneApi = {
  getAll: () => api.get<Scene[]>('/scenes'),
  execute: (id: string) => api.post(`/scenes/${id}/execute`)
}
```

**Как использовать:**

```typescript
// В компоненте
useEffect(() => {
  deviceApi.getAll().then(res => {
    useSmartHomeStore.setState({ devices: res.data })
  })
}, [])
```

---

## 🔄 Полный поток данных (пример)

### Сценарий: пользователь нажал кнопку включить лампу

```
1️⃣ UI (index.html):
   <button onclick="toggleDevice('1')">Включить свет</button>

2️⃣ JavaScript:
   toggleDevice('1') {
     const device = devicesState.find(d => d.id === '1')
     device.status = true           // ← изменяем в памяти браузера
   }

3️⃣ Рендер:
   renderRooms()                    // ← обновляем UI
   <button class="device-toggle">✓ On</button>

---

❗ ПРОБЛЕМА: данные только в браузере!
   Если откроешь другой браузер — увидишь старое состояние

---

✅ РЕШЕНИЕ: добавить WebSocket синхронизацию

3️⃣ WebSocket отправка (эта логика ещё не закодирована, но должна быть):
   socket.emit('device:toggle', { id: '1' })
               ↓
             Backend
               ↓
   Backend обновляет в памяти
   Backend отправляет через WebSocket ВСЕ браузерам
               ↓
4️⃣ WebSocket получение:
   socket.on('device:updated', (device) => {
     renderRooms()  // ← обновляем UI
   })

5️⃣ Результат:
   Браузер 1: видит лампа ВКЛЮЧЕНА ✓
   Браузер 2: видит лампа ВКЛЮЧЕНА ✓  (синхронно!)
   Браузер 3: видит лампа ВКЛЮЧЕНА ✓
```

---

## 🗂️ Типы данных (TypeScript)

**Файл:** `/frontend/src/types/index.ts`

```typescript
export type DeviceType = 'light' | 'thermostat' | 'lock' | 'camera' | 'speaker' | 'plug' | 'sensor'

export interface Device {
  id: string
  name: string
  type: DeviceType
  room: string
  status: boolean
  power?: number        // для light, plug
  temperature?: number  // для thermostat
  isLocked?: boolean    // для lock
  isRecording?: boolean // для camera
}

export interface Room {
  id: string
  name: string
  icon: string
}

export interface Scene {
  id: string
  name: string
  description: string
  devices: string[]     // массив Device IDs
}

export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'user'
}

export interface SmartHomeState {
  devices: Device[]
  rooms: Room[]
  scenes: Scene[]
  user: User | null
  connectionStatus: 'connected' | 'disconnected' | 'reconnecting'
}
```

---

## 🎯 Что дальше?

### Вариант 1: Улучшить текущую версию (index.html)

Добавить WebSocket синхронизацию в `index.html`:

```javascript
const socket = io('http://localhost:3000')

socket.on('device:updated', (device) => {
  const localDevice = devicesState.find(d => d.id === device.id)
  if (localDevice) {
    localDevice.status = device.status
    renderRooms()
  }
})

function toggleDevice(id) {
  socket.emit('device:toggle', { id })  // ← отправляем на backend
}
```

**Плюсы:** Просто, работает сейчас же
**Минусы:** Нет TypeScript, нельзя масштабировать

### Вариант 2: Обновить Node.js и запустить React

```bash
# Обновить Node.js
nvm install 18

# Запустить React dev сервер
cd frontend && npm run dev
```

**Плюсы:** Полнофункциональное приложение, TypeScript, горячая перезагрузка
**Минусы:** Нужно обновить окружение

### Вариант 3: Добавить БД к backend

```javascript
// Вместо Map использовать PostgreSQL
const deviceRepository = new DeviceRepository(database)
```

**Плюсы:** Данные сохраняются при перезагрузке
**Минусы:** Нужно устанавливать БД

---

## 📚 Основные концепции

| Концепция | Что это | Зачем |
|-----------|--------|-------|
| **Component** | React функция, возвращает JSX | Переиспользуемая часть UI |
| **State** | данные компонента | Меняется при действиях пользователя |
| **Zustand Store** | глобальное состояние | Доступ к данным из любого компонента |
| **Hook** | функция для логики | useEffect, useState, useWebSocket |
| **REST API** | HTTP запросы | Получить/отправить данные на сервер |
| **WebSocket** | двусторонняя связь | Real-time обновления (не нужно polling) |
| **Repository** | объект с методами для БД | Абстракция над хранилищем данных |

---

## 🚀 Как начать разработку

1. **Понимание текущего:** Ты сейчас это читаешь ✓
2. **Тестирование:** Откроешь несколько браузеров, видишь как работает backend
3. **Модификация:** Добавишь новое поле к Device, новый сценарий
4. **API:** Запустишь curl запросы к backend
5. **WebSocket:** Свяжешь UI с real-time обновлениями

**Главное:** Архитектура уже готова. Теперь только расширять и улучшать!

---

## ❓ Вопросы для самопроверки

1. Где хранятся устройства? (`DeviceRepository` в памяти)
2. Как браузер узнает об обновлении? (WebSocket событие от backend)
3. Что такое Zustand? (State management система)
4. Чем HTML demo отличается от React? (React компилируется, demo это просто JavaScript)
5. Почему Node.js v12 не работает с React? (top-level await, ES modules требуют v14+)

---

Всё понял? Готов углубляться в конкретные части? 🚀
