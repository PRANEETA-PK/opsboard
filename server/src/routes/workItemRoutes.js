import { Router } from 'express';
import {
  addWorkItemNote,
  createWorkItem,
  deleteWorkItem,
  getWorkItemById,
  listWorkItems,
  updateWorkItem,
  updateWorkItemStatus,
} from '../controllers/workItemController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.use(requireAuth);

router.route('/').get(listWorkItems).post(createWorkItem);
router.route('/:id').get(getWorkItemById).put(updateWorkItem).delete(deleteWorkItem);
router.patch('/:id/status', updateWorkItemStatus);
router.post('/:id/notes', addWorkItemNote);

export default router;
