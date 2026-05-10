import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { toast } from '@components/Toast'
import type { Device } from '@app-types/index'
import type { AppNotification } from '@components/NotificationsDrawer'

const SOCKET_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:3000'
  : `http://${window.location.hostname}:3000`

let socket: Socket | null = null

export function useSocket() {
  const { updateDevice, setConnected, scenes } = useSmartHomeStore()
  const scenesRef = useRef(scenes)
  scenesRef.current = scenes
  const [lastNotification, setLastNotification] = useState<AppNotification | null>(null)

  useEffect(() => {
    if (socket?.connected) return

    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    })

    socket.on('connect', () => {
      console.log('[WS] connected')
      setConnected(true)
    })

    socket.on('disconnect', () => {
      console.log('[WS] disconnected')
      setConnected(false)
    })

    socket.on('connect_error', () => {
      setConnected(false)
    })

    // Устройство обновлено с бэкенда
    socket.on('device:updated', (device: Device) => {
      const prev = useSmartHomeStore.getState().devices.find((d) => d.id === device.id)
      updateDevice(device.id, device)
      // Показываем тост только если статус изменился
      if (prev && prev.status !== device.status) {
        toast(`${device.name} — ${device.status ? 'включено' : 'выключено'}`, device.status ? 'success' : 'info')
      }
    })

    // Новое уведомление с сервера
    socket.on('notification:new', (n: AppNotification) => {
      setLastNotification(n)
    })

    // Сцена запущена
    socket.on('scene:executed', ({ id, name }: { id: string; name: string }) => {
      useSmartHomeStore.getState().updateScene(id, { active: true })
      toast(`Сцена «${name}» запущена`, 'success')
      setTimeout(() => useSmartHomeStore.getState().updateScene(id, { active: false }), 3000)
    })

    return () => {
      socket?.disconnect()
      socket = null
    }
  }, [])

  return { lastNotification, socket }
}

export function emitToggle(deviceId: string, status: boolean) {
  socket?.emit('device:toggle', { deviceId, status })
}
