#!/bin/bash

# SmartHome Installation Script
# Быстрая установка и запуск проекта

set -e

echo "🏠 SmartHome Web Interface - Setup"
echo "==================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}⚠️  Node.js не установлен${NC}"
    echo "Установите Node.js 18+ с https://nodejs.org"
    exit 1
fi

echo -e "${GREEN}✅ Node.js версия:${NC} $(node -v)"
echo ""

# Frontend setup
echo -e "${BLUE}📦 Установка Frontend...${NC}"
cd frontend
npm install > /dev/null 2>&1
echo -e "${GREEN}✅ Frontend готов${NC}"
cd ..

# Backend setup
echo -e "${BLUE}📦 Установка Backend...${NC}"
cd backend
npm install > /dev/null 2>&1
echo -e "${GREEN}✅ Backend готов${NC}"
cd ..

echo ""
echo -e "${GREEN}✨ Готово к запуску!${NC}"
echo ""
echo -e "${YELLOW}🚀 Запуск:${NC}"
echo ""
echo "  Terminal 1 (Backend):"
echo "    cd backend && npm run dev"
echo ""
echo "  Terminal 2 (Frontend):"
echo "    cd frontend && npm run dev"
echo ""
echo -e "${BLUE}📱 Откройте: http://localhost:5173${NC}"
echo ""
