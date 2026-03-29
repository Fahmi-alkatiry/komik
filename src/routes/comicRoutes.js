

import express from 'express';
import * as comicController from '../controllers/comicController.js';

const router = express.Router();

// Daftar endpoint sesuai spesifikasi
router.get('/recommended', comicController.getRecommended);
router.get('/latest', comicController.getLatest);
router.get('/search', comicController.getSearch);
router.get('/popular', comicController.getPopular);
router.get('/detail', comicController.getDetail);
router.get('/chapterlist', comicController.getChapterList);
router.get('/getimage', comicController.getImages);


router.post('/', comicController.createManga); // Endpoint untuk tambah komik baru

export default router;