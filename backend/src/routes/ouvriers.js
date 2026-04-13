import { Router } from 'express';
import {
  listOuvriers,
  getOuvrier,
  createOuvrier,
  updateOuvrier,
  deleteOuvrier,
} from '../controllers/ouvrierController.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listOuvriers));
router.get('/:id', asyncHandler(getOuvrier));
router.post('/', asyncHandler(createOuvrier));
router.patch('/:id', asyncHandler(updateOuvrier));
router.delete('/:id', asyncHandler(deleteOuvrier));

export default router;
