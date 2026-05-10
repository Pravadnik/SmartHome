# Веб-интерфейс SmartHome

Профессиональный веб-интерфейс для управления умным домом с поддержкой всех типов экранов.

## 🚀 Возможности

✅ **Полнофункциональное управление устройствами**
- Включение/выключение устройств в реальном времени
- Контроль параметров (мощность, температура, влажность)
- Организация по комнатам
- Быстрый поиск и фильтрация

✅ **Сценарии и автоматизация**
- Создание и управление сценариями
- Выполнение множественных действий одной кнопкой
- История выполнения

✅ **Адаптивный дизайн**
- Оптимизация для мобильных устройств
- Планшеты и десктопы
- Темная тема для удобства

✅ **Real-time обновления**
- WebSocket для мгновенных обновлений
- Синхронизация между устройствами
- Индикатор статуса подключения

✅ **Аналитика и история**
- История событий
- Статистика энергопотребления
- Логирование действий пользователей

## 📋 Требования

- Node.js 18+
- npm или yarn
- Современный браузер (Chrome, Firefox, Safari, Edge)

## 🛠️ Установка и запуск

### Backend

\`\`\`bash
cd backend
npm install
npm run dev
\`\`\`

Backend запустится на `http://localhost:3000`

### Frontend

\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`

Frontend будет доступен на `http://localhost:5173`

## 📂 Структура проекта

\`\`\`
smart-home-ui/
├── frontend/                    # React приложение
│   ├── src/
│   │   ├── components/         # React компоненты
│   │   ├── pages/              # Страницы приложения
│   │   ├── store/              # Zustand store
│   │   ├── types/              # TypeScript типы
│   │   ├── hooks/              # Кастомные хуки
│   │   ├── App.tsx             # Главный компонент
│   │   └── main.tsx            # Entry point
│   ├── public/                 # Статические файлы
│   ├── index.html              # HTML шаблон
│   ├── vite.config.ts          # Vite конфиг
│   ├── tailwind.config.js      # Tailwind конфиг
│   └── package.json
│
├── backend/                     # Express приложение
│   ├── src/
│   │   ├── routes/             # API маршруты
│   │   ├── models/             # Data models & repositories
│   │   ├── types.ts            # TypeScript типы
│   │   └── index.ts            # Entry point
│   ├── tsconfig.json
│   └── package.json
│
└── docs/                        # Документация
    ├── API.md                  # API документация
    └── DEVELOPMENT.md          # Гайд разработчика
\`\`\`

## 🔌 API Endpoints

### Устройства

- `GET /api/devices` - Получить все устройства
- `GET /api/devices/:id` - Получить устройство по ID
- `POST /api/devices` - Создать новое устройство
- `PUT /api/devices/:id` - Обновить устройство
- `DELETE /api/devices/:id` - Удалить устройство

### Сценарии

- `GET /api/scenes` - Получить все сценарии
- `GET /api/scenes/:id` - Получить сценарий по ID
- `POST /api/scenes` - Создать новый сценарий
- `POST /api/scenes/:id/execute` - Выполнить сценарий
- `DELETE /api/scenes/:id` - Удалить сценарий

### Система

- `GET /api/health` - Проверка здоровья
- `GET /api/stats` - Статистика системы

## 🧪 Тестирование

\`\`\`bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
\`\`\`

## 🎨 Технологии

### Frontend
- **React 18** - UI библиотека
- **TypeScript** - Типизация
- **Tailwind CSS** - Стили
- **Zustand** - State management
- **Socket.io Client** - Real-time обновления
- **Vite** - Build инструмент
- **Lucide React** - Иконки

### Backend
- **Express** - Web фреймворк
- **TypeScript** - Типизация
- **Socket.io** - WebSocket
- **CORS** - Кроссдоменные запросы
- **UUID** - Генерация ID

## 🔐 Безопасность

- ✅ CORS настройки
- ✅ Валидация входных данных
- ✅ TypeScript strict mode
- ✅ Environment переменные для конфигурации

## 📱 Адаптивность

Приложение полностью адаптивно и оптимизировано для:
- **Мобильные устройства** (320px - 640px)
- **Планшеты** (641px - 1024px)
- **Десктопы** (1025px+)

## 🚀 Развертывание

### Docker (опционально)

\`\`\`dockerfile
# Создать Dockerfile для контейнеризации
\`\`\`

### Vercel / Netlify (Frontend)

\`\`\`bash
npm run build
# Загрузить dist папку
\`\`\`

### Heroku / Railway (Backend)

\`\`\`bash
npm run build
# Загрузить dist папку
\`\`\`

## 📊 Примеры использования

### Создание нового устройства

\`\`\`bash
curl -X POST http://localhost:3000/api/devices \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Living Room Light",
    "room": "living-room",
    "type": "light",
    "status": false
  }'
\`\`\`

### Выполнение сценария

\`\`\`bash
curl -X POST http://localhost:3000/api/scenes/:id/execute
\`\`\`

## 🐛 Troubleshooting

**CORS ошибка?**
- Убедитесь, что backend запущен на том же порте
- Проверьте CORS настройки в `backend/src/index.ts`

**WebSocket не подключается?**
- Проверьте, что backend запущен
- Проверьте URL в frontend конфиге

**Устройства не обновляются?**
- Проверьте консоль браузера на ошибки
- Убедитесь, что данные загружены в хранилище

## 📚 Дополнительные ресурсы

- [React документация](https://react.dev)
- [Express.js документация](https://expressjs.com)
- [Tailwind CSS документация](https://tailwindcss.com)
- [TypeScript документация](https://www.typescriptlang.org)
- [Socket.io документация](https://socket.io)

## 📝 Лицензия

MIT License - используйте свободно!

## 👨‍💻 Разработано

SmartHome Project Team | 2026

---

**Готово к запуску!** 🎉

\`\`\`bash
# В одном терминале:
cd backend && npm run dev

# В другом терминале:
cd frontend && npm run dev
\`\`\`
