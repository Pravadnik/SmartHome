# Руководство системы аутентификации SmartHome

## 🔐 Обзор

Система SmartHome реализует аутентификацию корпоративного уровня на основе JWT с хешированием паролей bcrypt. Все API endpoints (кроме `/api/health`) требуют действительных JWT токенов.

## Архитектура

### Компоненты

```
┌─────────────────────────────────────────────────────────┐
│                  Frontend (React)                       │
│  ┌─────────────────────────────────────────────────┐   │
│  │ AuthContext (Zustand)                           │   │
│  │ - Хранение токена (localStorage)                │   │
│  │ - Управление состоянием пользователя           │   │
│  │ - Обработчики входа/регистрации/выхода        │   │
│  └─────────────────────────────────────────────────┘   │
│                         ↓                               │
│  ┌─────────────────────────────────────────────────┐   │
│  │ Перехватчик API (Axios)                         │   │
│  │ - Автоматическое добавление Bearer токена      │   │
│  │ - Автоматический редирект на 401               │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                         ↓
                   HTTP (Порт 3000)
                         ↓
┌─────────────────────────────────────────────────────────┐
│               Backend (Express)                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │ Публичные endpoints                             │   │
│  │ - POST /api/auth/register                       │   │
│  │ - POST /api/auth/login                          │   │
│  │ - GET  /api/health                              │   │
│  └─────────────────────────────────────────────────┘   │
│                         ↓                               │
│  ┌─────────────────────────────────────────────────┐   │
│  │ authMiddleware (Проверка JWT + Декодирование)  │   │
│  │ - Извлечение токена из заголовка Authorization │   │
│  │ - Проверка подписи JWT                          │   │
│  │ - Добавление контекста пользователя в req.user │   │
│  └─────────────────────────────────────────────────┘   │
│                         ↓                               │
│  ┌─────────────────────────────────────────────────┐   │
│  │ Защищённые endpoints (требуют middleware)       │   │
│  │ - GET  /api/devices • PUT /api/devices/:id      │   │
│  │ - GET  /api/rooms   • GET /api/scenes           │   │
│  │ - POST /api/scenes/:id/execute                  │   │
│  │ - GET  /api/schedules • GET /api/notifications │   │
│  │ - GET  /api/history • GET /api/stats            │   │
│  │ - GET  /api/auth/me • PUT /api/auth/me          │   │
│  └─────────────────────────────────────────────────┘   │
│                         ↓                               │
│  ┌─────────────────────────────────────────────────┐   │
│  │ База данных PostgreSQL (изоляция пользователей)│   │
│  │ - Каждый пользователь видит только свои данные│   │
│  │ - Все запросы фильтруются по req.user.userId  │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

## Поток аутентификации

### 1. Регистрация

```
POST /api/auth/register

Запрос:
{
  "name": "Иван Петров",
  "email": "ivan@example.com",
  "password": "SecurePass123!"
}

Ответ (201 Создано):
{
  "user": {
    "id": 1,
    "name": "Иван Петров",
    "email": "ivan@example.com",
    "role": "user"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

Процесс:
1. Хеширование пароля с bcryptjs (10 слоёв)
2. Создание пользователя в БД с хешированным паролем
3. Генерация JWT токена (24ч)
4. Возврат пользователя + токена
```

### 2. Вход

```
POST /api/auth/login

Запрос:
{
  "email": "ivan@example.com",
  "password": "SecurePass123!"
}

Ответ (200 ОК):
{
  "user": {
    "id": 1,
    "name": "Иван Петров",
    "email": "ivan@example.com",
    "role": "user"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

Процесс:
1. Поиск пользователя по email
2. Сравнение пароля с bcrypt хешем
3. При совпадении генерация JWT токена
4. Возврат пользователя + токена
```

### 3. Защищённые запросы

```
GET /api/devices

Заголовок запроса:
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

Процесс:
1. Извлечение токена из заголовка Authorization
2. Проверка подписи JWT
3. Декодирование токена → получение userId + email + role
4. Добавление пользователя в запрос: req.user = { userId, email, role }
5. Запрос устройств где user_id = req.user.userId
6. Возврат только устройств пользователя

Ошибка (401 Не авторизирован):
{
  "error": "Токен не предоставлен"
  // или
  "error": "Недействительный или истекший токен"
}
```

## Структура токена

### JWT Payload

```javascript
{
  userId: 2,                              // ID пользователя в БД
  email: "ivan@example.com",              // Email пользователя
  role: "user",                           // user | admin | guest
  iat: 1776291101,                        // Время создания
  exp: 1776377501                         // Срок действия (24 часов)
}
```

### Время жизни токена

- **Длительность**: 24 часа
- **Создан (iat)**: Время создания
- **Истечение (exp)**: iat + 24 часа
- **Автоистечение**: Через 24ч пользователь перенаправляется на вход
- **Ручной выход**: Токен удаляется из localStorage

## Функции безопасности

### Безопасность пароля
- ✅ Хеширование Bcryptjs (10 слоёв)
- ✅ Никогда не хранятся открытые пароли
- ✅ Сравнение с постоянной задержкой (защита от timing атак)
- ✅ Минимум 8 символов (фронтенд)

### Безопасность токена
- ✅ Подпись HS256 (HMAC с SHA-256)
- ✅ JWT_SECRET не доступен в фронтенде
- ✅ Токены истекают через 24 часа
- ✅ Bearer токен в заголовке Authorization
- ✅ Хранятся в localStorage

### Изоляция данных
- ✅ Все запросы фильтруются по req.user.userId
- ✅ Пользователи не могут видеть чужие устройства
- ✅ Устройства/комнаты/сценарии принадлежат пользователю
- ✅ WebSocket соединения требуют JWT токена

### Обработка ошибок
- ✅ 401 Не авторизирован: Нет токена или токен невалиден
- ✅ 400 Ошибка запроса: Отсутствуют email/пароль
- ✅ 409 Конфликт: Email уже зарегистрирован
- ✅ 404 Не найдено: Пользователь не найден
- ✅ 500 Ошибка сервера: Проблемы с БД

## Реализация фронтенда

### AuthContext

```typescript
// src/components/AuthContext.tsx

interface AuthContextType {
  user: User | null
  token: string | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
}

// Использование:
const { user, token, isAuthenticated, login, register, logout } = useAuth()
```

### Страница входа

```typescript
// src/components/LoginPage.tsx

function LoginPage() {
  const { login, loading } = useAuth()

  const handleLogin = async (e) => {
    await login(email, password)
    // Автоматический редирект на панель
  }

  return <form onSubmit={handleLogin}>...</form>
}
```

### Перехватчик API

```typescript
// src/api.ts

const api = axios.create({ baseURL: 'http://localhost:3000/api' })

// Добавление токена ко всем запросам
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Обработка 401 ответов
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      window.location.href = '/'
    }
    return Promise.reject(error)
  }
)
```

## Реализация бэкенда

### Middleware аутентификации

```javascript
// backend/auth.js

function generateToken(userId, email, role = 'user') {
  return jwt.sign({ userId, email, role }, JWT_SECRET, { expiresIn: '24h' })
}

function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET)
  } catch (err) {
    return null
  }
}

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) return res.status(401).json({ error: 'Токен не предоставлен' })
  
  const decoded = verifyToken(token)
  if (!decoded) return res.status(401).json({ error: 'Недействительный токен' })
  
  req.user = decoded
  next()
}
```

### Использование middleware

```javascript
// backend/index-auth.js

// Публичный endpoint
app.post('/api/auth/register', async (req, res) => { ... })

// Защищённый endpoint
app.get('/api/devices', authMiddleware, async (req, res) => {
  // req.user содержит: { userId, email, role }
  const result = await query(`
    SELECT * FROM devices WHERE user_id = $1
  `, [req.user.userId])
  res.json(result.rows)
})
```

## Тестирование

### Ручное тестирование

```bash
# Запуск полного набора тестов
bash test-api.sh

# Тест регистрации
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Иван","email":"ivan@test.local","password":"Pass123"}'

# Тест входа
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ivan@test.local","password":"Pass123"}'

# Тест защищённого endpoint
curl -H "Authorization: Bearer <TOKEN>" \
  http://localhost:3000/api/devices
```

### Учётные данные для демо

```
Email: demo@smarthome.local
Пароль: demo123

ИЛИ

Использовать регистрацию для создания новой учётной записи
```

## Схема базы данных

```sql
-- Таблица пользователей с хешированием
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,    -- bcrypt хеш
  role VARCHAR(50) DEFAULT 'user',        -- user | admin | guest
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Индекс для быстрого поиска
CREATE INDEX idx_users_email ON users(email);
```

## Решение проблем

### ❌ "Токен не предоставлен"
- **Причина**: Отсутствует заголовок Authorization
- **Решение**: Добавить `Authorization: Bearer <token>` к заголовкам запроса
- **Фронтенд**: Проверить localStorage на наличие authToken

### ❌ "Недействительный или истекший токен"
- **Причина**: Токен истёк (24ч) или подпись невалидна
- **Решение**: Войти заново для получения нового токена
- **Фронтенд**: Автоматический редирект на страницу входа

### ❌ "Email уже существует"
- **Причина**: Пользователь с таким email уже зарегистрирован
- **Решение**: Использовать другой email или войти
- **Фронтенд**: Показать ошибку и предложить вход

### ❌ "Неверные учётные данные"
- **Причина**: Неправильные email или пароль
- **Решение**: Проверить email и пароль
- **Фронтенд**: Показать сообщение об ошибке

## Конфигурация окружения

### Фронтенд (.env)
```
VITE_API_URL=http://localhost:3000/api
```

### Бэкенд (.env)
```
JWT_SECRET=your-secret-key-here-min-32-chars
DB_USER=smarthome_app
DB_PASSWORD=app_password_123
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smarthome
```

## Рекомендации

### ✅ ДЕЛАЙТЕ

- ✅ Хешируйте все пароли с bcryptjs
- ✅ Храните токены в localStorage или httpOnly cookies
- ✅ Включайте заголовок Authorization во все защищённые запросы
- ✅ Проверяйте подпись токена на бэкенде
- ✅ Фильтруйте запросы к БД по user ID
- ✅ Используйте HTTPS в продакшене
- ✅ Ротируйте JWT_SECRET регулярно

### ❌ НЕ ДЕЛАЙТЕ

- ❌ Не хранитесь открытые пароли
- ❌ Не доступьте JWT_SECRET в коде фронтенда
- ❌ Не доверяйте проверке токенов на клиенте
- ❌ Не используйте слабые JWT_SECRET (< 32 символов)
- ❌ Не забывайте фильтровать запросы по user ID
- ❌ Не используйте HTTP в продакшене
- ❌ Не храните чувствительные данные в JWT

## Развёртывание в продакшене

### Чеклист безопасности

- [ ] Используйте переменные окружения для JWT_SECRET
- [ ] Включите HTTPS/TLS
- [ ] Установите безопасные CORS заголовки
- [ ] Реализуйте ограничение частоты запросов на auth endpoints
- [ ] Добавьте CAPTCHA на формы регистрации/входа
- [ ] Реализуйте 2FA (опционально)
- [ ] Мониторьте подозрительные попытки входа
- [ ] Проводите регулярные аудиты безопасности
- [ ] Обновляйте зависимости
- [ ] Используйте надёжные учётные данные БД

### Рекомендуемые дополнения

1. **Обновление токена**
   - Короткоживущие access токены (15 минут)
   - Долгоживущие refresh токены (7 дней)

2. **Проверка email**
   - Отправка ссылук верификации при регистрации
   - Проверка владения email

3. **Восстановление пароля**
   - Отправка ссылук восстановления на email
   - Проверка владения перед восстановлением

4. **2FA (Двухфакторная аутентификация)**
   - TOTP (Google Authenticator)
   - SMS коды

5. **Лог аудита**
   - Логирование всех попыток входа
   - Отслеживание изменений аккаунта

## Поддержка

По вопросам аутентификации:
1. Проверьте раздел решения проблем выше
2. Пересмотрите результаты тестов: `bash test-api.sh`
3. Проверьте логи бэкенда в консоли Express
4. Проверьте консоль браузера на ошибки API
5. Проверьте подключение к БД: `psql -d smarthome -c "SELECT 1"`
