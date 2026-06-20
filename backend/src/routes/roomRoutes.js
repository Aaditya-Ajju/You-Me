import { Router } from 'express';
import {
  createRoom, getActiveRooms, getRoomById, joinRoom, leaveRoom,
  takeSeat, leaveSeat, toggleMute, kickFromSeat, removeFromRoom,
  lockSeat, inviteToRoom, closeRoom,
} from '../controllers/roomController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/', protect, createRoom);
router.get('/', protect, getActiveRooms);
router.get('/:roomId', protect, getRoomById);
router.post('/:roomId/join', protect, joinRoom);
router.post('/:roomId/leave', protect, leaveRoom);
router.post('/:roomId/seat/take', protect, takeSeat);
router.post('/:roomId/seat/leave', protect, leaveSeat);
router.patch('/:roomId/mute', protect, toggleMute);
router.post('/:roomId/seat/kick', protect, kickFromSeat);
router.post('/:roomId/seat/lock', protect, lockSeat);
router.post('/:roomId/invite', protect, inviteToRoom);
router.delete('/:roomId/user/:userId', protect, removeFromRoom);
router.post('/:roomId/close', protect, closeRoom);

export default router;
