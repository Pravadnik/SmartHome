# 🏠 SmartHome Web Interface - Быстрый старт

## 🎯 Что это?
Полнофункциональный веб-интерфейс для управления умным домом с:
- ✅ React + TypeScript frontend
- ✅ Express + WebSocket backend
- ✅ Адаптивный дизайн (мобайл, планшет, десктоп)
- ✅ Real-time обновления
- ✅ Управление устройствами, сценарии, история

## 📦 Что включено?

```
smart-home/
├── frontend/              # React приложение (localhost:5173)
├── backend/              # Express API (localhost:3000)
├── docs/                 # Полная документация
├── README.md             # Описание проекта
└── .env.example          # Параметры конфигурации
```

## ⚡ Быстрый старт (5 минут)

### 1. Установите зависимости

```bash
# Frontend
cd frontend
npm install

# Backend (в новой папке)
cd ../backend
npm install
```

### 2. Запустите оба сервера

```bash
# Terminal 1 - Backend
cd backend
npm run dev
# Сервер запустится на http://localhost:3000

# Terminal 2 - Frontend (новый терминал)
cd frontend
npm run dev
# Приложение откроется на http://localhost:5173
```

### 3. Откройте браузер
Перейдите на **http://localhost:5173** 🎉

## 📚 Структура компонентов Frontend

```
src/
├── components/
│   ├── Header.tsx           # Шапка с информацией
│   ├── Dashboard.tsx        # Панель статистики
│   ├── RoomSection.tsx      # Комната с устройствами
│   ├── DeviceCard.tsx       # Карточка устройства
│   └── ScenesList.tsx       # Сценарии
├── store/
│   └── useSmartHomeStore.ts # State management (Zustand)
├── types/
│   └── index.ts             # TypeScript типы
└── App.tsx                  # Главное приложение
```

## 🔌 API Backend

```
GET  /api/devices              # Получить устройства
POST /api/devices              # Создать устройство
PUT  /api/devices/:id          # Обновить устройство
DELETE /api/devices/:id        # Удалить устройство

GET  /api/scenes               # Получить сценарии
POST /api/scenes/:id/execute   # Выполнить сценарий

GET  /api/health               # Проверка статуса
GET  /api/stats                # Статистика системы
```

## 🧪 Пример использования

```javascript
// Получить все устройства
const devices = await fetch('http://localhost:3000/api/devices')
  .then(r => r.json())

// Включить устройство
await fetch('http://localhost:3000/api/devices/1', {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ status: true })
})

// WebSocket - Real-time обновления
const socket = io('http://localhost:3000')
socket.emit('device:toggle', { deviceId: '1', status: true })
socket.on('device:updated', (device) => console.log('Device:', device))
```

## 🎨 Пользовательский интерфейс

- **Темная тема** для удобства глаз
- **Адаптивная сетка** для всех экранов
- **Плавные переходы** и анимации
- **Интерактивные переключатели** для управления
- **Real-time статус** с индикатором подключения

## 🚀 Следующие шаги

### Для разработки:
1. Отредактируйте компоненты в `frontend/src/components/`
2. Добавьте новые API endpoints в `backend/src/routes/`
3. Обновляйте state в `frontend/src/store/`
4. Добавьте MQTT интеграцию (смотрите `/docs/DEVELOPMENT.md`)

### Для интеграции:
- **Home Assistant**: Используйте REST API
- **MQTT**: Подключитесь к брокеру
- **Tasmota**: HTTP API для WiFi устройств
- **ZigBee**: Bridge через Zigbee2MQTT

## 📱 Адаптивность

| Размер | Тип |
|--------|-----|
| < 640px | Мобильный телефон |
| 641-1024px | Планшет |
| > 1024px | Десктоп |

## 🔒 Безопасность

- Валидация входных данных
- CORS настройки для защиты
- TypeScript для типобезопасности
- Environment variables для конфигурации

## 📖 Полная документация

- **README.md** - Описание проекта
- **docs/API.md** - API документация
- **docs/DEVELOPMENT.md** - Гайд разработчика

## 🆘 Помощь

Если что-то не работает:
1. Проверьте, что оба сервера запущены ✅
2. Очистите кэш браузера (Ctrl+Shift+Delete) 🗑️
3. Перезагрузите страницу (F5) 🔄
4. Проверьте консоль (F12) для ошибок 🐛

## 📊 Особенности

✔️ **6 типов устройств**: свет, кондиционер, замок, камера, колонка, штепсель
✔️ **4 комнаты демонстрации**: гостиная, спальня, кухня, коридор  
✔️ **2 сценария примера**: Movie Mode, Good Morning
✔️ **Real-time синхронизация** через WebSocket
✔️ **Статистика энергопотребления**
✔️ **История событий**
✔️ **Темная тема оптимизирована** для ночного режима

## 🎉 Готово!

```bash
npm run dev в двух терминалах = готовое приложение! 🚀
```

---

**Версия:** 1.0.0  
**Дата:** 2026-04-15  
**Статус:** Ready for Development ✨
