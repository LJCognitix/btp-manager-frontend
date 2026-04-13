import { Router } from 'express';
import {
  listFactures,
  getFacture,
  createFacture,
  updateFacture,
  deleteFacture,
} from '../controllers/factureController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listFactures));
router.get('/:id', asyncHandler(getFacture));
router.post('/', asyncHandler(createFacture));
router.patch('/:id', asyncHandler(updateFacture));
router.delete('/:id', asyncHandler(deleteFacture));

export default router;
