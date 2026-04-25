import express from 'express';
import { verifyToken, isAdmin } from '../middlewares/authMiddleware.js';
import * as adminController from '../controllers/adminController.js';

const router = express.Router();

router.use(verifyToken, isAdmin);

router.get('/stats', adminController.getStats);
router.get('/mangas', adminController.getMangas);
router.delete('/mangas/:id', adminController.deleteManga);

router.post('/mangas/:manga_id/chapters', adminController.createChapterBulk);
router.delete('/chapters/:id', adminController.deleteChapter);

export default router;
