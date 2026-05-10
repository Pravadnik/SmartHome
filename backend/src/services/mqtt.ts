import mqtt from 'mqtt'
import type { IClientOptions } from 'mqtt'

/**
 * MQTT Service для интеграции с IoT устройствами
 * Примеры использования MQTT брокера для реальных устройств
 */

interface MQTTConfig {
  broker: string
  username?: string
  password?: string
  port?: number
}

interface DeviceUpdate {
  deviceId: string
  status: boolean
  value?: number
  timestamp: string
}

class MQTTService {
  private client: mqtt.MqttClient | null = null
  private connected = false
  private callbacks: Map<string, (data: DeviceUpdate) => void> = new Map()

  /**
   * Подключиться к MQTT брокеру
   * @param config Конфигурация подключения
   */
  async connect(config: MQTTConfig): Promise<void> {
    const options: IClientOptions = {
      username: config.username,
      password: config.password,
      port: config.port || 1883,
      protocol: 'mqtt',
    }

    return new Promise((resolve, reject) => {
      this.client = mqtt.connect(config.broker, options)

      this.client.on('connect', () => {
        console.log('✅ MQTT Connected')
        this.connected = true
        // Подписаться на все устройства
        this.client?.subscribe('devices/+/status', (err) => {
          if (err) {
            console.error('Failed to subscribe:', err)
            reject(err)
          } else {
            resolve()
          }
        })
      })

      this.client.on('message', (topic, message) => {
        this.handleMessage(topic, message)
      })

      this.client.on('error', (err) => {
        console.error('❌ MQTT Error:', err)
        reject(err)
      })

      this.client.on('disconnect', () => {
        console.log('⚠️ MQTT Disconnected')
        this.connected = false
      })
    })
  }

  /**
   * Отключиться от MQTT брокера
   */
  async disconnect(): Promise<void> {
    return new Promise((resolve) => {
      if (this.client) {
        this.client.end(() => {
          this.connected = false
          resolve()
        })
      } else {
        resolve()
      }
    })
  }

  /**
   * Опубликовать команду устройству
   * @param deviceId ID устройства
   * @param command Команда
   * @param value Значение команды
   */
  publishCommand(deviceId: string, command: string, value?: boolean | number): void {
    if (!this.client || !this.connected) {
      console.warn('MQTT not connected')
      return
    }

    const topic = `devices/${deviceId}/command`
    const payload = JSON.stringify({
      command,
      value,
      timestamp: new Date().toISOString(),
    })

    this.client.publish(topic, payload, (err) => {
      if (err) {
        console.error('Failed to publish:', err)
      } else {
        console.log(`📤 Published to ${topic}`)
      }
    })
  }

  /**
   * Подписаться на обновления устройства
   */
  onDeviceUpdate(deviceId: string, callback: (data: DeviceUpdate) => void): void {
    const key = `device:${deviceId}`
    this.callbacks.set(key, callback)
  }

  /**
   * Обработать входящее сообщение от MQTT
   */
  private handleMessage(topic: string, message: Buffer): void {
    try {
      // Topic format: devices/{deviceId}/status
      const parts = topic.split('/')
      if (parts.length !== 3) return

      const deviceId = parts[1]
      const data = JSON.parse(message.toString()) as DeviceUpdate
      data.deviceId = deviceId
      data.timestamp = new Date().toISOString()

      // Вызвать callback если есть
      const key = `device:${deviceId}`
      const callback = this.callbacks.get(key)
      if (callback) {
        callback(data)
      }

      console.log(`📥 Received from ${topic}:`, data)
    } catch (err) {
      console.error('Error parsing MQTT message:', err)
    }
  }

  isConnected(): boolean {
    return this.connected
  }
}

export const mqttService = new MQTTService()

/**
 * Примеры использования:
 *
 * // Подключиться
 * await mqttService.connect({
 *   broker: 'mqtt://192.168.1.100',
 *   port: 1883
 * })
 *
 * // Подписаться на обновления
 * mqttService.onDeviceUpdate('light-1', (data) => {
 *   console.log('Light updated:', data)
 * })
 *
 * // Отправить команду
 * mqttService.publishCommand('light-1', 'power', true)
 *
 * // Отключиться
 * await mqttService.disconnect()
 */
