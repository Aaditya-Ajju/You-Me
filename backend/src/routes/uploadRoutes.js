import { Router } from 'express';
import { uploadChatImage } from '../controllers/uploadController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.post('/image', protect, upload.single('image'), uploadChatImage);

export default router;
