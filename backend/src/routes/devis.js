import { Router } from 'express';
import {
  listDevis,
  getDevis,
  createDevis,
  updateDevis,
  deleteDevis,
} from '../controllers/devisController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listDevis));
router.get('/:id', asyncHandler(getDevis));
router.post('/', asyncHandler(createDevis));
router.patch('/:id', asyncHandler(updateDevis));
router.delete('/:id', asyncHandler(deleteDevis));

export default router;
