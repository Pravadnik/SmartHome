import { Router } from 'express'
import type { Request, Response } from 'express'
import type { SceneRepository } from '../models/index'
import type { Scene, ApiResponse } from '../types'

export const createSceneRoutes = (sceneRepo: SceneRepository) => {
  const router = Router()

  // Get all scenes
  router.get('/', (req: Request, res: Response<ApiResponse<Scene[]>>) => {
    try {
      const scenes = sceneRepo.getAll()
      res.json({ success: true, data: scenes })
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch scenes' })
    }
  })

  // Get single scene
  router.get('/:id', (req: Request, res: Response<ApiResponse<Scene>>) => {
    try {
      const scene = sceneRepo.get(req.params.id)
      if (!scene) {
        return res.status(404).json({ success: false, error: 'Scene not found' })
      }
      res.json({ success: true, data: scene })
    } catch (error) {
      res.status(500).json({ success: false, error: 'Failed to fetch scene' })
    }
  })

  // Create scene
  router.post('/', (req: Request, res: Response<ApiResponse<Scene>>) => {
    try {
      const scene: Scene = {
        ...req.body,
        id: `scene_${Date.now()}`,
        createdAt: new Date().toISOString(),
      }
      sceneRepo.add(scene)
      res.status(201).json({ success: true, data: scene })
    } catch (error) {
      res.status(400).json({ success: false, error: 'Failed to create scene' })
    }
  })

  // Execute scene
  router.post('/:id/execute', (req: Request, res: Response<ApiResponse<null>>) => {
    try {
      const success = sceneRepo.execute(req.params.id)
      if (!success) {
        return res.status(404).json({ success: false, error: 'Scene not found' })
      }
      res.json({ success: true, message: 'Scene executed' })
    } catch (error) {
      res.status(400).json({ success: false, error: 'Failed to execute scene' })
    }
  })

  // Delete scene
  router.delete('/:id', (req: Request, res: Response<ApiResponse<null>>) => {
    try {
      const success = sceneRepo.delete(req.params.id)
      if (!success) {
        return res.status(404).json({ success: false, error: 'Scene not found' })
      }
      res.json({ success: true, message: 'Scene deleted' })
    } catch (error) {
      res.status(400).json({ success: false, error: 'Failed to delete scene' })
    }
  })

  return router
}
