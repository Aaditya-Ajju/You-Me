import { Router } from 'express';
import { getPrivateMessages, getConversations } from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/conversations', protect, getConversations);
router.get('/private/:userId', protect, getPrivateMessages);

export default router;
