import { Router } from 'express';
import {
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/userController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listUsers));
router.get('/:id', asyncHandler(getUser));
router.post('/', requireRole('ADMIN', 'MANAGER'), asyncHandler(createUser));
router.patch('/:id', requireRole('ADMIN', 'MANAGER'), asyncHandler(updateUser));
router.delete('/:id', requireRole('ADMIN'), asyncHandler(deleteUser));

export default router;
