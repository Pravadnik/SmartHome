#!/usr/bin/env node

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

console.log('🏠 SmartHome Setup Script')
console.log('========================\n')

// Create necessary directories
const dirs = [
  'frontend/src',
  'frontend/public',
  'backend/src',
]

dirs.forEach((dir) => {
  const fullPath = path.join(__dirname, dir)
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true })
    console.log(`✅ Created ${dir}`)
  }
})

// Copy environment file
if (!fs.existsSync(path.join(__dirname, '.env'))) {
  fs.copyFileSync(
    path.join(__dirname, '.env.example'),
    path.join(__dirname, '.env'),
  )
  console.log('✅ Created .env file')
}

console.log('\n✨ Setup complete!')
console.log('\n Next steps:')
console.log('  1. cd frontend && npm install')
console.log('  2. cd ../backend && npm install')
console.log('  3. Open two terminals and run:')
console.log('     - Terminal 1: cd backend && npm run dev')
console.log('     - Terminal 2: cd frontend && npm run dev\n')
