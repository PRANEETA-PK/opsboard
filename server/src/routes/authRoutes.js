import { Router } from 'express';
import { getMe, listMembers, login, register } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', requireAuth, getMe);
router.get('/members', requireAuth, listMembers);

export default router;
