import { Router } from 'express';
import {
  listChantiers,
  getChantier,
  createChantier,
  updateChantier,
  deleteChantier,
} from '../controllers/chantierController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listChantiers));
router.get('/:id', asyncHandler(getChantier));
router.post('/', asyncHandler(createChantier));
router.patch('/:id', asyncHandler(updateChantier));
router.delete('/:id', asyncHandler(deleteChantier));

export default router;
