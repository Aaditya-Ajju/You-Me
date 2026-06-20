import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  followToggle,
  getFollowers,
  getFollowing,
  discover,
  search,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.get('/search', protect, search);
router.get('/discover', protect, discover);
router.get('/profile/:username', protect, getProfile);
router.put('/profile', protect, upload.single('avatar'), updateProfile);
router.post('/follow/:userId', protect, followToggle);
router.get('/:userId/followers', protect, getFollowers);
router.get('/:userId/following', protect, getFollowing);

export default router;
