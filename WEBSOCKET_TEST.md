# 🔌 WebSocket Sync Test Guide

## ✅ Статус системы

- **Backend:** http://localhost:3000 — ✅ Running
- **Frontend Demo:** http://localhost:5173 — ✅ Running  
- **WebSocket:** Socket.io подключение активно

---

## 🎯 Что сейчас работает

HTML демо (`index.html`) **теперь полностью синхронизирована с backend** через WebSocket:

### ✅ Реальна-time функции:
1. **Включение/выключение устройств** — синхронизируется между браузерами
2. **Выполнение сценариев** — моментально активирует устройства на всех клиентах
3. **Уведомления** — система уведомляет об изменениях
4. **Статус подключения** — показывает живое соединение с backend

---

## 🧪 Как тестировать (Multi-Browser Sync)

### Сценарий 1: Два браузера (синхронные обновления)

**步骤 1:** Откройте **два** браузера на одной машине
```
Браузер 1: http://localhost:5173
Браузер 2: http://localhost:5173
```

**步骤 2:** В браузере 1 включите свет в Living Room
```
Нажмите кнопку "✓ On" у "Main Light"
```

**结果 ожидаемый:**
```
✅ Браузер 1: Main Light включается (статус меняется)
✅ Браузер 2: Main Light включается (синхронно! без перезагрузки)
✅ Backend: console логирует "device:toggle" и "device:updated"
```

**Как это работает:**
```
Браузер 1 → нажимает кнопку
           ↓
socket.emit('device:toggle', { id: '1' })
           ↓
Backend в index.js получает событие
           ↓
deviceRepository обновляет статус
           ↓
io.emit('device:updated', device)  ← отправляет ВСЕ браузерам
           ↓
Браузер 1 ← обновляет UI
Браузер 2 ← обновляет UI (🎉 синхронно!)
```

---

### Сценарий 2: Выполнение сценария

**Шаг 1:** Откройте раздел "Сценарии" (внизу страницы)

**Шаг 2:** В браузере 1 нажмите "▶ Execute" для "Movie Mode"

**Что произойдёт:**
```
✅ Браузер 1: Main Light включится
✅ Браузер 2: Main Light включится
✅ Backend: Выполняет сценарий (console логирует)
✅ Оба: Появится alert "✅ Сценарий Movie Mode выполнен!"
```

---

### Сценарий 3: Отключение соединения (Offine Mode)

**Шаг 1:** Закройте backend сервер (Ctrl+C в терминале)

**Результат в браузере:**
```
⚠️ Статус меняется: "Connected ✓" → "Reconnecting..."
❌ Кнопки становятся disabled (серые)
⚠️ Все действия показывают "⚠️ Нет подключения к backend"
```

**Шаг 2:** Запустите backend снова
```bash
node /home/coder/DEV/WEB-DEV/Interface/for_SmartHome/backend/index.js
```

**Результат:**
```
✅ Backend подключается
✅ Frontend автоматически переподключается (Socket.io auto-reconnect)
✅ Статус: "Connected ✓"
✅ Кнопки активны снова
✅ Данные загружамются с backend
```

---

## 🔍 Console Debug

Откройте **Developer Tools** в браузере (F12) → вкладка **Console**

Вы увидите логи:

```javascript
// При загрузке
"🚀 SmartHome Frontend initialized"

// При подключении
"✅ Connected to backend"
"📥 Loaded devices:" 
[
  { id: '1', name: 'Main Light', status: true, ... },
  { id: '2', name: 'AC Unit', status: true, ... },
  ...
]

// При клике на кнопку
"🎯 Toggling device: 1"

// При получении обновления от backend
"📡 Device updated: 1 true"
```

---

## 🌐 Проверка API через curl

Откройте **терминал** и теститруите API напрямую:

### Получить все устройства
```bash
curl http://localhost:3000/api/devices | jq
```

**Результат:**
```json
[
  {
    "id": "1",
    "name": "Main Light",
    "room": "living-room",
    "type": "light",
    "status": true,
    "icon": "💡",
    "power": 75
  },
  ...
]
```

### Получить один сценарий
```bash
curl http://localhost:3000/api/scenes | jq
```

**Результат:**
```json
[
  {
    "id": "s1",
    "name": "Movie Mode",
    "description": "Dim lights and close blinds",
    "devices": ["1"]
  },
  ...
]
```

### Обновить устройство (REST API)
```bash
curl -X PUT http://localhost:3000/api/devices/1 \
  -H "Content-Type: application/json" \
  -d '{"status": false}'
```

**Результат:**
```json
{
  "id": "1",
  "name": "Main Light",
  "status": false
}
```

**Интересно:** Если сейчас открыл браузер — там main light ТОЖЕ выключится! 🎉

---

## 🎮 WebSocket Events (для разработчиков)

#### Клиент отправляет на backend:

| Событие | Данные | Результат |
|---------|--------|-----------|
| `device:toggle` | `{ id: '1' }` | Backend переключает устройство, отправляет обновление ВСЕМ клиентам |
| `scene:execute` | `{ id: 's1' }` | Backend выполняет сценарий |

#### Backend отправляет на клиентов:

| Событие | Данные | Действие UI |
|---------|--------|-------------|
| `device:updated` | Device объект | Обновляет карточку устройства, пересчитывает активные |
| `scene:executed` | Scene объект | Показывает alert, перезагружает устройства |

---

## ✨ Почему это важно

### Раньше (HTML demo без WebSocket):
```
Браузер 1: включу свет ✓
Браузер 2: свет всё ещё выключен ✗  (данные не синхронизируются)
```

### Теперь (с WebSocket):
```
Браузер 1: включу свет ✓
Браузер 2: свет включается синхронно! ✓ (real-time via WebSocket)
Backend: данные в одном месте (in-memory) ✓
```

---

## 🛠️ Troubleshooting

### Проблема: "Нет подключения к backend"

**Решение:**
1. Проверьте backend запущен:
```bash
curl http://localhost:3000/api/health
```

2. Если не запущен, запустите:
```bash
node /home/coder/DEV/WEB-DEV/Interface/for_SmartHome/backend/index.js
```

3. Проверьте порты не используются:
```bash
netstat -tlnp | grep 3000  # backend
netstat -tlnp | grep 5173  # frontend
```

### Проблема: Нет синхронизации между браузерами

**Решение:**
1. Откройте Console (F12) → проверьте логи
2. Убедитесь что оба браузера открыли http://localhost:5173 (не разные адреса)
3. Проверьте что оба браузера выводят "✅ Connected to backend"

### Проблема: При нажатии на кнопку ничего не происходит

**Решение:**
1. Проверьте что статус "Connected ✓" (не "Reconnecting...")
2. Откройте Network tab в DevTools → посмотрите Socket.io подключение
3. Проверьте backend console (должна логировать события)

---

## 📊 Текущая архитектура

```
┌─────────────────────────┐         ┌─────────────────────────┐
│    Browser 1            │         │    Browser 2            │
│  ┌─────────────────┐    │         │  ┌─────────────────┐    │
│  │ index.html      │    │         │  │ index.html      │    │
│  │ - Кнопки        │    │         │  │ - Кнопки        │    │
│  │ - Devices list  │    │         │  │ - Devices list  │    │
│  └─────────────────┘    │         │  └─────────────────┘    │
│           ↓             │         │           ↑             │
│   socket.emit()         │         │   socket.on()           │
└───────────┬─────────────┘         └───────────┬─────────────┘
            │ WebSocket (Socket.io) │
            └───────────┬───────────┘
                        ↓
            ┌─────────────────────┐
            │  Backend (index.js) │
            │  - DeviceRepository │
            │  - Socket.io server │
            │  - REST API         │
            └─────────────────────┘
```

---

## 🎯 Следующие шаги

1. ✅ **Тестирование WebSocket** — ты сейчас делаешь это!
2. ⏳ **PostgreSQL БД** — заменить in-memory на реальную базу
3. ⏳ **React dev сервер** — обновить Node.js до v16+
4. ⏳ **Production deployment** — подготовить к боевому серверу

---

**Готов тестировать? Открой http://localhost:5173 в двух браузерах и начни эксперименты! 🚀**
