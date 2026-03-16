import { Router } from 'express';
import { register, login, getMe, getPendingDoctors, activateDoctor } from './auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

// Public routes
router.post('/register', register);
router.post('/login',    login);

// Protected route
router.get('/me', authenticate, getMe);

// Internal routes — service-to-service only, no auth needed
router.get('/internal/pending-doctors',       getPendingDoctors);
router.patch('/internal/activate/:userId',    activateDoctor);

export default router;
