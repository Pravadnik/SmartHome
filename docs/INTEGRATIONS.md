# 🚀 Примеры интеграции

Этот файл содержит примеры интеграции SmartHome с популярными IoT платформами.

## Home Assistant

### REST API Integration

```python
import requests

HA_URL = "http://192.168.1.100:8123/api"
TOKEN = "your_home_assistant_token"

headers = {
    "Authorization": f"Bearer {TOKEN}",
    "Content-Type": "application/json",
}

# Получить состояние сущности
response = requests.get(
    f"{HA_URL}/states/light.living_room",
    headers=headers
)
print(response.json())

# Включить свет
requests.post(
    f"{HA_URL}/services/light/turn_on",
    headers=headers,
    json={"entity_id": "light.living_room", "brightness": 200}
)

# Отключить свет
requests.post(
    f"{HA_URL}/services/light/turn_off",
    headers=headers,
    json={"entity_id": "light.living_room"}
)
```

### MQTT для Home Assistant

```bash
# Подключиться к MQTT брокеру Home Assistant
mosquitto_pub -h 192.168.1.100 -u mqtt_user -P mqtt_pass \
  -t homeassistant/light/living_room/command \
  -m '{"brightness": 255}'
```

## Tasmota (WiFi управляемые устройства)

### HTTP API

```javascript
// Включить устройство
fetch('http://192.168.1.50/cm?cmnd=Power1%201')
  .then(r => r.text())
  .then(data => console.log(data))

// Получить статус
fetch('http://192.168.1.50/cm?cmnd=Status');

// Установить яркость
fetch('http://192.168.1.50/cm?cmnd=Dimmer%2075')

// Установить цвет
fetch('http://192.168.1.50/cm?cmnd=Hue%20{red:255,green:128,blue:0}')
```

## MQTT (IoT Брокер)

### Node.js Example

```javascript
const mqtt = require('mqtt');

const client = mqtt.connect('mqtt://broker.example.com');

client.on('connect', () => {
  console.log('Connected to MQTT');
  client.subscribe('devices/+/status');
});

client.on('message', (topic, message) => {
  console.log(`Topic: ${topic}, Message: ${message}`);
  // Обновить состояние устройства
});

// Отправить команду
client.publish('devices/light-1/command', JSON.stringify({
  action: 'turn_on',
  brightness: 100
}));
```

## ESPHome

### REST API

```bash
# Получить статус
curl http://192.168.1.55/status

# Вызвать сервис
curl -X POST http://192.168.1.55/light/turn_on \
  -H "Content-Type: application/json" \
  -d '{"brightness": 200}'
```

## Zigbee2MQTT

### MQTT Команды

```bash
# Включить/выключить устройство
mosquitto_pub -t zigbee2mqtt/DEVICE_NAME/set \
  -m '{"state":"ON"}'

# Установить яркость
mosquitto_pub -t zigbee2mqtt/DEVICE_NAME/set \
  -m '{"brightness": 200}'

# Получить информацию об устройстве
mosquitto_sub -t zigbee2mqtt/DEVICE_NAME
```

## OpenHAB

### REST API

```bash
# Получить состояние
curl http://192.168.1.60:8080/rest/items/Light_Living_Room/state

# Установить значение
curl -X POST http://192.168.1.60:8080/rest/items/Light_Living_Room \
  -H "Content-Type: text/plain" \
  -d "ON"
```

## Для реальных устройств в SmartHome

### 1. Home Assistant интеграция

```typescript
// backend/src/services/homeAssistant.ts
import axios from 'axios'

const HA_URL = process.env.HA_URL || 'http://localhost:8123/api'
const HA_TOKEN = process.env.HA_TOKEN || ''

const haClient = axios.create({
  baseURL: HA_URL,
  headers: {
    Authorization: `Bearer ${HA_TOKEN}`,
  },
})

export async function getEntityState(entityId: string) {
  const response = await haClient.get(`/states/${entityId}`)
  return response.data
}

export async function callService(domain: string, service: string, data: any) {
  const response = await haClient.post(
    `/services/${domain}/${service}`,
    { ...data }
  )
  return response.data
}

// Использование
await callService('light', 'turn_on', {
  entity_id: 'light.living_room',
  brightness: 200,
})
```

### 2. MQTT интеграция

```typescript
// backend/src/services/mqtt.ts уже создан - используйте его
import { mqttService } from './mqtt'

// В backend/src/index.ts
await mqttService.connect({
  broker: process.env.MQTT_BROKER || 'mqtt://localhost',
})

// Слушать обновления
mqttService.onDeviceUpdate('light-1', (data) => {
  console.log('Light updated:', data)
  io.emit('device:updated', { id: 'light-1', ...data })
})

// Отправить команду
mqttService.publishCommand('light-1', 'turn_on', true)
```

### 3. Tasmota интеграция

```typescript
// backend/src/services/tasmota.ts
import axios from 'axios'

export async function tasmotaCommand(deviceIp: string, command: string, value?: string) {
  const url = `http://${deviceIp}/cm?cmnd=${command}`
  const fullUrl = value ? `${url}%20${value}` : url
  
  const response = await axios.get(fullUrl)
  return response.data
}

// Примеры
await tasmotaCommand('192.168.1.50', 'Power1', '1') // Включить
await tasmotaCommand('192.168.1.50', 'Dimmer', '75') // Яркость
```

## Переменные окружения

Добавьте в `.env`:

```env
# Home Assistant
HA_URL=http://192.168.1.100:8123/api
HA_TOKEN=your_token_here

# MQTT
MQTT_BROKER=mqtt://192.168.1.100
MQTT_UPDATE_INTERVAL=5000

# Tasmota
TASMOTA_DISCOVERY_IP=255.255.255.255
TASMOTA_PORT=80

# Zigbee2MQTT
Z2M_MQTT_PREFIX=zigbee2mqtt

# OpenHAB
OPENHAB_URL=http://192.168.1.60:8080
```

## Структура топиков MQTT (рекомендуемо)

```
devices/
├── {room}/
│   ├── {device_type}/
│   │   ├── {device_id}/
│   │   │   ├── status      (прочитать статус)
│   │   │   ├── command     (отправить команду)
│   │   │   └── telemetry   (метрика)
```

Пример:
```
devices/living-room/light/light-1/status
devices/living-room/light/light-1/command
devices/bedroom/ac/ac-1/telemetry
```

---

**Полная интеграция требует:**
- API ключи для каждого сервиса
- Правильная конфигурация MQTT топиков
- Валидация данных перед обновлением
- Error handling для потерянных подключений
