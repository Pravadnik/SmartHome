#!/bin/bash
# Деплой SmartHome на oneidkz.online
set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "🚀 Деплой SmartHome на oneidkz.online..."

# Архивируем исходники (без node_modules, .git и dist)
echo "📁 Упаковка файлов..."
tar --exclude='frontend/node_modules' \
    --exclude='backend/node_modules' \
    --exclude='frontend/dist' \
    --exclude='.git' \
    -czf /tmp/smarthome_deploy.tar.gz -C "$PROJECT_DIR" .

# Загружаем, собираем и перезапускаем на сервере
echo "⬆️  Загрузка на сервер и сборка..."
python3 - << 'PYEOF'
import paramiko

client = paramiko.SSHClient()
client.set_missing_host_key_policy(paramiko.AutoAddPolicy())
client.connect('78.46.160.108', username='root', password='x7562568.')

print('  Загружаю архив...')
sftp = client.open_sftp()
sftp.put('/tmp/smarthome_deploy.tar.gz', '/root/smarthome_deploy.tar.gz')
sftp.close()

cmds = [
    ('Распаковка',            'tar -xzf /root/smarthome_deploy.tar.gz -C /var/www/smarthome'),
    ('Зависимости фронтенда', 'cd /var/www/smarthome/frontend && npm install 2>&1 | tail -3'),
    ('Сборка фронтенда',      'cd /var/www/smarthome/frontend && npm run build 2>&1 | tail -5'),
    ('Зависимости бэкенда',   'cd /var/www/smarthome/backend && npm install --production 2>&1 | tail -3'),
    ('Перезапуск PM2',        'pm2 restart smarthome'),
]
for label, cmd in cmds:
    print(f'  {label}...')
    stdin, stdout, stderr = client.exec_command(cmd, get_pty=True)
    stdout.channel.settimeout(120)
    out = stdout.read().decode(errors='ignore').strip()
    if out:
        for line in out.splitlines()[-3:]:
            print(f'    {line}')

client.close()
print('  Готово!')
PYEOF

echo ""
echo "✅ Деплой завершён!"
echo "🌐 https://oneidkz.online"
