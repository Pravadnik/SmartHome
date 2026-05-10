# Гайд разработчика

## Начало разработки

### Установка зависимостей

```bash
# Frontend
cd frontend
npm install

# Backend
cd backend
npm install
```

### Запуск в режиме разработки

```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend
npm run dev
```

## Архитектура

### Frontend (React + TypeScript)

**Компоненты:**
- `Header` - Шапка с навигацией
- `Dashboard` - Главная панель статистики
- `RoomSection` - Секция с комнатой и устройствами
- `DeviceCard` - Карточка устройства
- `ScenesList` - Список сценариев

**Store (Zustand):**
- Управление состоянием приложения
- Кэширование данных
- Синхронизация с backend

**Типы:**
- `Device` - Устройство
- `Room` - Комната
- `Scene` - Сценарий
- `User` - Пользователь

### Backend (Express + TypeScript)

**Маршруты:**
- `/api/devices` - Управление устройствами
- `/api/scenes` - Управление сценариями
- `/api/health` - Проверка статуса

**Репозитории:**
- `DeviceRepository` - CRUD операции с устройствами
- `RoomRepository` - CRUD операции с комнатами
- `SceneRepository` - CRUD операции и выполнение сценариев
- `UserRepository` - Управление пользователями

**WebSocket:**
- `device:toggle` - Переключение устройства
- `scene:execute` - Выполнение сценария
- `device:updated` - Обновление статуса устройства
- `scene:executed` - Сценарий выполнен

## Добавление нового устройства

### 1. Backend

```typescript
// backend/src/routes/devices.ts
router.post('/', (req, res) => {
  const device: Device = {
    ...req.body,
    id: `device_${Date.now()}`,
    lastUpdated: new Date().toISOString(),
  }
  deviceRepo.add(device)
  res.status(201).json({ success: true, data: device })
})
```

### 2. Frontend

```typescript
// frontend/src/components/DeviceCard.tsx
const getDeviceIcon = () => {
  switch (device.type) {
    case 'light':
      return '💡'
    case 'new-type':
      return '🎉'
    default:
      return '⚙️'
  }
}
```

## Создание нового сценария

```typescript
// Сценарий с несколькими действиями
const movieMode: Scene = {
  id: 's3',
  name: 'Cinema Mode',
  description: 'Dim all lights and close curtains',
  devices: [
    { deviceId: '1', action: true, value: 10 },  // Свет 10%
    { deviceId: '2', action: true, value: 20 },  // Другой свет
  ],
  active: false,
  createdAt: new Date().toISOString(),
}
```

## Интеграция MQTT

```typescript
// backend/src/mqtt-service.ts (пример)
import mqtt from 'mqtt'

const mqttClient = mqtt.connect('mqtt://broker.example.com')

mqttClient.on('connect', () => {
  console.log('MQTT connected')
  mqttClient.subscribe('devices/+/status')
})

mqttClient.on('message', (topic, message) => {
  const deviceId = topic.split('/')[1]
  const status = JSON.parse(message.toString())
  deviceRepo.update(deviceId, status)
  io.emit('device:updated', deviceRepo.get(deviceId))
})
```

## Интеграция с реальными устройствами

### Home Assistant

```typescript
// Интеграция с Home Assistant API
import axios from 'axios'

const haClient = axios.create({
  baseURL: 'http://your-ha-instance:8123/api',
  headers: {
    Authorization: `Bearer YOUR_TOKEN`,
  },
})

// Получить статус устройства
async function getEntityState(entityId: string) {
  const response = await haClient.get(`/states/${entityId}`)
  return response.data
}
```

### Tasmota

```typescript
// HTTP API для Tasmota устройств
async function toggleTasmotaDevice(ip: string, relay: number, state: boolean) {
  const url = `http://${ip}/cm?cmnd=Power${relay}%20${state ? 1 : 0}`
  await axios.get(url)
}
```

## Тестирование

### Unit тесты

```bash
# Frontend
cd frontend
npm test

# Backend
cd backend
npm test
```

### E2E тесты

```bash
npm run test:e2e
```

### Manual тестирование

1. Открыть http://localhost:5173
2. Проверить загрузку устройств
3. Переключить устройство
4. Проверить WebSocket обновления
5. Выполнить сценарий

## Debugging

### Browser DevTools

- F12 открыть DevTools
- Console - логи приложения
- Network - запросы и WebSocket
- Redux DevTools - просмотр state

### VS Code Debugger

```json
// .vscode/launch.json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Backend",
      "program": "${workspaceFolder}/backend/src/index.ts",
      "outFiles": ["${workspaceFolder}/backend/dist/**/*"]
    }
  ]
}
```

## Производительность

### Frontend optimization

- Code splitting
- Image optimization
- Lazy loading компонентов
- Memoization (React.memo)

### Backend optimization

- Connection pooling
- Кэширование часто запрашиваемых данных
- Pagination для больших наборов данных
- Compression middleware

## Развертывание

### Production build

```bash
# Frontend
cd frontend
npm run build

# Backend
cd backend
npm run build
npm run start
```

## Затруднения?

- Проверьте консоль браузера (F12)
- Проверьте логи backend (npm run dev)
- Убедитесь, что оба сервера запущены
- Проверьте CORS настройки

## Контакты

По вопросам разработки: dev@smarthome.local
