import express from 'express';
import { toggleBookmark, getBookmarks, upsertHistory, getHistory } from '../controllers/userController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Semua rute user butuh token
router.use(verifyToken);

// Bookmark Routes
router.post('/bookmark', toggleBookmark);
router.get('/bookmarks', getBookmarks);

// History Routes
router.post('/history', upsertHistory);
router.get('/history', getHistory);

export default router;
