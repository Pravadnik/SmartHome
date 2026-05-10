import { useEffect } from 'react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import io, { Socket } from 'socket.io-client'

let socket: Socket | null = null

export const useWebSocket = () => {
  const { toggleDevice, updateDevice, setConnected } = useSmartHomeStore()

  useEffect(() => {
    socket = io('http://localhost:3000')

    socket.on('connect', () => {
      console.log('✅ WebSocket connected')
      setConnected(true)
    })

    socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected')
      setConnected(false)
    })

    socket.on('device:updated', (device) => {
      console.log('📊 Device updated:', device)
      updateDevice(device.id, device)
    })

    socket.on('scene:executed', (data) => {
      console.log('🎬 Scene executed:', data)
    })

    socket.on('error', (error) => {
      console.error('⚠️ WebSocket error:', error)
    })

    return () => {
      if (socket) {
        socket.disconnect()
      }
    }
  }, [setConnected, toggleDevice, updateDevice])

  return socket
}

export const useDeviceControl = () => {
  return {
    toggleDevice: (deviceId: string, status: boolean) => {
      if (socket) {
        socket.emit('device:toggle', { deviceId, status })
      }
    },
    executeScene: (sceneId: string) => {
      if (socket) {
        socket.emit('scene:execute', { sceneId })
      }
    },
  }
}
