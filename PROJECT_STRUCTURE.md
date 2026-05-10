# 📁 Структура проекта SmartHome

## 🗂️ Полная файловая структура

```
smart-home-ui/
│
├── 📄 README.md                 # Основная документация
├── 📄 QUICKSTART.md             # Быстрый старт
├── 📄 CHECKLIST.md              # Чеклист разработчика
├── 📄 PROJECT_STRUCTURE.md      # Этот файл
├── 📄 setup.mjs                 # Setup скрипт
├── 📄 install.sh                # Installation скрипт
├── 📄 .env.example              # Example переменных окружения
├── 📄 .gitignore                # Git ignore файл
│
├── 📁 frontend/                 # React приложение
│   ├── 📄 package.json          # Dependencies
│   ├── 📄 tsconfig.json         # TypeScript конфиг
│   ├── 📄 tsconfig.node.json    # TypeScript Node конфиг
│   ├── 📄 vite.config.ts        # Vite конфиг
│   ├── 📄 tailwind.config.js    # Tailwind конфиг
│   ├── 📄 postcss.config.cjs    # PostCSS конфиг
│   ├── 📄 .eslintrc.cjs         # ESLint конфиг
│   ├── 📄 index.html            # HTML точка входа
│   │
│   └── 📁 src/
│       ├── 📄 main.tsx          # Entry point
│       ├── 📄 App.tsx           # Главный компонент
│       ├── 📄 index.css         # Глобальные стили
│       │
│       ├── 📁 components/       # React компоненты
│       │   ├── Header.tsx       # Шапка приложения
│       │   ├── Dashboard.tsx    # Основная панель
│       │   ├── RoomSection.tsx  # Секция комнаты
│       │   ├── DeviceCard.tsx   # Карточка устройства
│       │   └── ScenesList.tsx   # Список сценариев
│       │
│       ├── 📁 pages/            # Страницы приложения
│       │   ├── Home.tsx         # Главная страница
│       │   ├── Devices.tsx      # Страница устройств
│       │   ├── Scenes.tsx       # Страница сценариев
│       │   └── Settings.tsx     # Страница настроек
│       │
│       ├── 📁 store/            # Zustand store
│       │   └── useSmartHomeStore.ts  # Главное хранилище
│       │
│       ├── 📁 types/            # TypeScript типы
│       │   └── index.ts         # Все типы данных
│       │
│       ├── 📁 hooks/            # Кастомные React хуки
│       │   └── useWebSocket.ts  # WebSocket hook
│       │
│       └── 📁 services/         # API сервисы
│           └── api.ts           # Axios client
│
│   └── 📁 public/               # Статические файлы
│       └── vite.svg             # Иконка
│
├── 📁 backend/                  # Express приложение
│   ├── 📄 package.json          # Dependencies
│   ├── 📄 tsconfig.json         # TypeScript конфиг
│   │
│   └── 📁 src/
│       ├── 📄 index.ts          # Entry point (сервер)
│       ├── 📄 types.ts          # TypeScript типы
│       │
│       ├── 📁 routes/           # API маршруты
│       │   ├── devices.ts       # Endpoints для устройств
│       │   ├── scenes.ts        # Endpoints для сценариев
│       │   └── rooms.ts         # Endpoints для комнат (опционально)
│       │
│       ├── 📁 controllers/      # Контроллеры логики
│       │   ├── deviceController.ts
│       │   ├── sceneController.ts
│       │   └── userController.ts
│       │
│       ├── 📁 models/           # Data моделями
│       │   └── index.ts         # Репозитории
│       │       ├── DeviceRepository
│       │       ├── RoomRepository
│       │       ├── SceneRepository
│       │       └── UserRepository
│       │
│       └── 📁 services/         # Бизнес-логика
│           ├── mqtt.ts          # MQTT сервис
│           ├── homeAssistant.ts # Home Assistant интеграция
│           └── tasmota.ts       # Tasmota интеграция
│
└── 📁 docs/                     # Документация
    ├── 📄 API.md                # REST API документация
    ├── 📄 DEVELOPMENT.md        # Гайд разработчика
    ├── 📄 INTEGRATIONS.md       # Примеры интеграций
    └── 📄 PROJECT_STRUCTURE.md  # Этот файл
```

## 📦 Frontend компоненты (React)

### Header.tsx
**Назначение:** Шапка приложения
- Логотип и название
- Статус подключения
- Меню пользователя
- Кнопки действий

**Props:** Нет
**State:** Получает из Store

```tsx
<Header />
```

### Dashboard.tsx
**Назначение:** Панель статистики
- Карточки с KPI (энергия, температура, влажность)
- Общие данные системы
- Быстрые статистики

**Props:** Нет
**State:** Вычисляется из устройств

```tsx
<Dashboard />
```

### RoomSection.tsx
**Назначение:** Секция комнаты с устройствами
- Название комнаты
- Список устройств в комнате
- Кнопка раскрытия/свертывания

**Props:** `room: Room`
**Children:** `DeviceCard` компоненты

```tsx
<RoomSection room={room} />
```

### DeviceCard.tsx
**Назначение:** Карточка одного устройства
- Иконка устройства
- Включение/выключение
- Отображение параметров (мощность, температура)
- Toggle button

**Props:** `device: Device`
**Events:** `toggleDevice()`

```tsx
<DeviceCard device={device} />
```

### ScenesList.tsx
**Назначение:** Список всех сценариев
- Отображение сценариев
- Кнопки выполнения/редактирования/удаления
- Описание действий

**Props:** Нет
**State:** Из Store

```tsx
<ScenesList />
```

## 🗄️ Frontend Store (Zustand)

### useSmartHomeStore.ts

**State:**
```typescript
{
  devices: Device[]          // Все устройства
  rooms: Room[]             // Все комнаты
  scenes: Scene[]           // Все сценарии
  user: User | null         // Текущий пользователь
  loading: boolean          // Статус загрузки
  error: string | null      // Сообщение об ошибке
  connected: boolean        // WebSocket подключение
}
```

**Actions:**
```typescript
// Устройства
addDevice(device)
updateDevice(id, updates)
deleteDevice(id)
toggleDevice(id, status)

// Комнаты
addRoom(room)
updateRoom(id, updates)
deleteRoom(id)

// Сценарии
addScene(scene)
updateScene(id, updates)
deleteScene(id)
executeScene(id)

// Пользователь
setUser(user)
logout()

// Соединение
setConnected(connected)
setLoading(loading)
setError(error)

// Инициализация
loadMockData()
```

## 🌐 Backend API Routes

### `/api/devices` - Управление устройствами

```
GET    /api/devices           # Получить все
GET    /api/devices/:id       # Получить одно
POST   /api/devices           # Создать
PUT    /api/devices/:id       # Обновить
DELETE /api/devices/:id       # Удалить
```

### `/api/scenes` - Управление сценариями

```
GET    /api/scenes            # Получить все
GET    /api/scenes/:id        # Получить один
POST   /api/scenes            # Создать
POST   /api/scenes/:id/execute # Выполнить
DELETE /api/scenes/:id        # Удалить
```

### `/api/rooms` - Управление комнатами (опционально)

```
GET    /api/rooms             # Получить все
GET    /api/rooms/:id         # Получить одну
POST   /api/rooms             # Создать
PUT    /api/rooms/:id         # Обновить
DELETE /api/rooms/:id         # Удалить
```

### Система

```
GET    /api/health            # Проверка здоровья
GET    /api/stats             # Статистика
```

## 🔌 WebSocket События

### Client → Server

```typescript
socket.emit('device:toggle', {
  deviceId: string
  status: boolean
})

socket.emit('scene:execute', {
  sceneId: string
})
```

### Server → Client

```typescript
io.emit('device:updated', {
  id: string
  status: boolean
  lastUpdated: string
  // ... другие поля
})

io.emit('scene:executed', {
  sceneId: string
  timestamp: string
})
```

## 📊 Data Models (TypeScript)

### Device
```typescript
{
  id: string
  name: string
  room: string
  type: 'light' | 'thermostat' | 'lock' | 'camera' | 'speaker' | 'plug' | 'sensor'
  status: boolean
  power?: number
  temperature?: number
  humidity?: number
  lastUpdated: string
  icon?: string
}
```

### Room
```typescript
{
  id: string
  name: string
  icon?: string
  devices: Device[]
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
    action: boolean
    value?: number
  }[]
  active: boolean
  createdAt: string
}
```

### User
```typescript
{
  id: string
  name: string
  email: string
  role: 'admin' | 'user' | 'guest'
  avatar?: string
}
```

## 🔧 Backend Repository Pattern

### DeviceRepository
```typescript
{
  add(device): void
  get(id): Device | undefined
  getAll(): Device[]
  update(id, updates): boolean
  delete(id): boolean
}
```

Аналогично для:
- RoomRepository
- SceneRepository
- UserRepository

## 🎯 Порты

| Сервис | Порт | URL |
|--------|------|-----|
| Frontend | 5173 | http://localhost:5173 |
| Backend API | 3000 | http://localhost:3000 |
| WebSocket | 3000 | ws://localhost:3000 |
| MQTT (опционально) | 1883 | mqtt://localhost:1883 |

## 📦 Dependencies

### Frontend
- **react** - UI фреймворк
- **react-dom** - DOM рендер
- **typescript** - Типизация
- **zustand** - State management
- **socket.io-client** - WebSocket
- **axios** - HTTP клиент
- **react-router-dom** - Роутинг
- **lucide-react** - Иконки
- **tailwindcss** - CSS фреймворк
- **vite** - Build инструмент

### Backend
- **express** - Web фреймворк
- **socket.io** - WebSocket
- **cors** - CORS middleware
- **dotenv** - Environment переменные
- **axios** - HTTP клиент
- **mqtt** - MQTT клиент
- **uuid** - Generate ID
- **typescript** - Типизация

## 🚀 Build & Dev Commands

### Frontend
```bash
npm run dev       # Development server с hot reload
npm run build     # Production build
npm run preview   # Preview production build локально
npm run lint      # ESLint check
```

### Backend
```bash
npm run dev       # Development server с auto-restart
npm run build     # TypeScript compilation
npm start         # Start production сервер
```

## 🔄 Workflow разработки

1. **Frontend разработка**
   - Компоненты → src/components/
   - Pages → src/pages/
   - Custom hooks → src/hooks/
   - API вызовы → src/services/

2. **Backend разработка**
   - Routes → src/routes/
   - Business logic → src/services/
   - Controllers → src/controllers/
   - Data models → src/models/

3. **Интеграции**
   - MQTT → backend/src/services/mqtt.ts
   - Home Assistant → backend/src/services/homeAssistant.ts
   - Tasmota → backend/src/services/tasmota.ts

## 📝 Соглашения кодирования

### Frontend
- PascalCase для компонентов
- camelCase для переменных и функций
- Использовать TypeScript строго
- Импорты → @/ с alias

### Backend
- camelCase для функций и переменных
- PascalCase для классов и интерфейсов
- Типы в отдельных файлах
- Service layer для бизнес-логики

## 🎓 Примеры добавления функции

### Добавить новый API endpoint

1. Создать route: `backend/src/routes/newRoute.ts`
2. Добавить controller: `backend/src/controllers/newController.ts`
3. Прописать в `backend/src/index.ts`:
   ```typescript
   app.use('/api/new', createNewRoutes(repo))
   ```

### Добавить новый компонент

1. Создать компонент: `frontend/src/components/NewComponent.tsx`
2. Добавить типы в `frontend/src/types/index.ts`
3. Использовать в App.tsx:
   ```tsx
   import { NewComponent } from '@components/NewComponent'
   ```

---

**Последнее обновление:** 2026-04-15  
**Версия проекта:** 1.0.0
