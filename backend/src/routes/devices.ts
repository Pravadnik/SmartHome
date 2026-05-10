import { Router } from 'express'
import type { Request, Response } from 'express'
import type { DeviceRepository } from '../models/index'
import type { Device, ApiResponse } from '../types'

export const createDeviceRoutes = (deviceRepo: DeviceRepository) => {
  const router = Router()

  // Get all devices
  router.get('/', (req: Request, res: Response<ApiResponse<Device[]>>) => {
    try {
      const devices = deviceRepo.getAll()
      res.json({ success: true, data: devices })
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch devices' })
    }
  })

  // Get single device
  router.get('/:id', (req: Request, res: Response<ApiResponse<Device>>) => {
    try {
      const device = deviceRepo.get(req.params.id)
      if (!device) {
        return res.status(404).json({ success: false, error: 'Device not found' })
      }
      res.json({ success: true, data: device })
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch device' })
    }
  })

  // Create device
  router.post('/', (req: Request, res: Response<ApiResponse<Device>>) => {
    try {
      const device: Device = {
        ...req.body,
        id: `device_${Date.now()}`,
        lastUpdated: new Date().toISOString(),
      }
      deviceRepo.add(device)
      res.status(201).json({ success: true, data: device })
    } catch (error) {
      res.status(400).json({ success: false, error: 'Failed to create device' })
    }
  })

  // Update device
  router.put('/:id', (req: Request, res: Response<ApiResponse<Device>>) => {
    try {
      const success = deviceRepo.update(req.params.id, {
        ...req.body,
        lastUpdated: new Date().toISOString(),
      })
      if (!success) {
        return res.status(404).json({ success: false, error: 'Device not found' })
      }
      const device = deviceRepo.get(req.params.id)!
      res.json({ success: true, data: device })
    } catch (error) {
      res.status(400).json({ success: false, error: 'Failed to update device' })
    }
  })

  // Delete device
  router.delete('/:id', (req: Request, res: Response<ApiResponse<null>>) => {
    try {
      const success = deviceRepo.delete(req.params.id)
      if (!success) {
        return res.status(404).json({ success: false, error: 'Device not found' })
      }
      res.json({ success: true, message: 'Device deleted' })
    } catch (error) {
      res.status(400).json({ success: false, error: 'Failed to delete device' })
    }
  })

  return router
}
