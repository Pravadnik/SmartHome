# SmartHome API Documentation

## Базовая информация

**Base URL:** `http://localhost:3000/api`  
**Версия:** 1.0.0  
**Формат:** JSON

## Аутентификация

Текущая версия использует mock аутентификацию. В production необходимо добавить:

```
Authorization: Bearer <TOKEN>
```

## Endpoints

### Устройства

#### Получить все устройства
```
GET /devices
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "name": "Main Light",
      "room": "living-room",
      "type": "light",
      "status": true,
      "power": 75,
      "lastUpdated": "2026-04-15T10:30:00.000Z"
    }
  ]
}
```

#### Получить устройство по ID
```
GET /devices/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "name": "Main Light",
    "room": "living-room",
    "type": "light",
    "status": true,
    "power": 75,
    "lastUpdated": "2026-04-15T10:30:00.000Z"
  }
}
```

#### Создать устройство
```
POST /devices
Content-Type: application/json

{
  "name": "Bedroom Light",
  "room": "bedroom",
  "type": "light",
  "status": false
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "id": "device_1713177000000",
    "name": "Bedroom Light",
    "room": "bedroom",
    "type": "light",
    "status": false,
    "lastUpdated": "2026-04-15T10:30:00.000Z"
  }
}
```

#### Обновить устройство
```
PUT /devices/:id
Content-Type: application/json

{
  "status": true,
  "power": 100
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "1",
    "name": "Main Light",
    "room": "living-room",
    "type": "light",
    "status": true,
    "power": 100,
    "lastUpdated": "2026-04-15T10:35:00.000Z"
  }
}
```

#### Удалить устройство
```
DELETE /devices/:id
```

**Response:**
```json
{
  "success": true,
  "message": "Device deleted"
}
```

### Сценарии

#### Получить все сценарии
```
GET /scenes
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "s1",
      "name": "Movie Mode",
      "description": "Dim lights and close blinds",
      "devices": [
        {
          "deviceId": "1",
          "action": true,
          "value": 20
        }
      ],
      "active": false,
      "createdAt": "2026-04-15T10:30:00.000Z"
    }
  ]
}
```

#### Получить сценарий по ID
```
GET /scenes/:id
```

#### Создать сценарий
```
POST /scenes
Content-Type: application/json

{
  "name": "Night Mode",
  "description": "Turn off all lights",
  "devices": [
    {
      "deviceId": "1",
      "action": false
    }
  ]
}
```

#### Выполнить сценарий
```
POST /scenes/:id/execute
```

**Response:**
```json
{
  "success": true,
  "message": "Scene executed"
}
```

#### Удалить сценарий
```
DELETE /scenes/:id
```

### Система

#### Проверка здоровья
```
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-04-15T10:30:00.000Z"
}
```

#### Статистика системы
```
GET /stats
```

**Response:**
```json
{
  "devices": 6,
  "rooms": 4,
  "scenes": 2,
  "users": 1
}
```

## Типы данных

### Device
```typescript
{
  id: string
  name: string
  room: string
  type: 'light' | 'thermostat' | 'lock' | 'camera' | 'speaker' | 'plug' | 'sensor'
  status: boolean
  power?: number        // в ваттах
  temperature?: number  // в градусах
  humidity?: number     // в процентах
  lastUpdated: string   // ISO 8601 timestamp
  icon?: string
}
```

### Scene
```typescript
{
  id: string
  name: string
  description: string
  devices: {
    deviceId: string
    action: boolean       // true = включить, false = выключить
    value?: number        // 0-100 для intesnsity/temperature
  }[]
  active: boolean
  createdAt: string      // ISO 8601 timestamp
}
```

## WebSocket Events

### Client отправляет:

```typescript
// Переключить устройство
socket.emit('device:toggle', {
  deviceId: '1',
  status: true
})

// Выполнить сценарий
socket.emit('scene:execute', {
  sceneId: 's1'
})
```

### Server отправляет:

```typescript
// Устройство обновлено
io.emit('device:updated', {
  id: '1',
  status: true,
  power: 100,
  lastUpdated: '2026-04-15T10:35:00.000Z'
})

// Сценарий выполнен
io.emit('scene:executed', {
  sceneId: 's1',
  timestamp: '2026-04-15T10:35:00.000Z'
})
```

## Коды ошибок

| Код | Сообщение | Описание |
|-----|-----------|---------|
| 200 | OK | Успех |
| 201 | Created | Ресурс создан |
| 400 | Bad Request | Некорректный запрос |
| 404 | Not Found | Ресурс не найден |
| 500 | Server Error | Ошибка сервера |

## Примеры использования

### Curl

```bash
# Получить все устройства
curl http://localhost:3000/api/devices

# Создать новое устройство
curl -X POST http://localhost:3000/api/devices \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Kitchen Light",
    "room": "kitchen",
    "type": "light",
    "status": true
  }'

# Включить устройство
curl -X PUT http://localhost:3000/api/devices/1 \
  -H "Content-Type: application/json" \
  -d '{"status": true}'
```

### JavaScript/Fetch

```javascript
// Получить устройства
const devices = await fetch('http://localhost:3000/api/devices')
  .then(r => r.json())

// Создать устройство
await fetch('http://localhost:3000/api/devices', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'New Device',
    room: 'room-id',
    type: 'light',
    status: false
  })
})

// WebSocket
const socket = io('http://localhost:3000')
socket.emit('device:toggle', { deviceId: '1', status: true })
socket.on('device:updated', (device) => {
  console.log('Device updated:', device)
})
```

### Python

```python
import requests
import json

api_url = 'http://localhost:3000/api'

# Получить устройства
response = requests.get(f'{api_url}/devices')
devices = response.json()

# Создать устройство
device = {
    'name': 'Python Device',
    'room': 'kitchen',
    'type': 'light',
    'status': False
}
response = requests.post(
    f'{api_url}/devices',
    headers={'Content-Type': 'application/json'},
    json=device
)

# Обновить устройство
update = {'status': True, 'power': 75}
response = requests.put(
    f'{api_url}/devices/1',
    headers={'Content-Type': 'application/json'},
    json=update
)
```

## Rate Limiting

Текущая версия не имеет rate limiting. В production рекомендуется добавить:
- 100 requests/minute для публичных endpoints
- 1000 requests/minute для authenticated endpoints

## Versioning

API использует URL versioning для будущих изменений:
- `v1` - current version
- `v2` - future version

## CORS

Разрешены запросы с:
- `http://localhost:5173` (development frontend)
- `http://localhost:3000` (stesso server)

## Support

По вопросам API: support@smarthome.local
