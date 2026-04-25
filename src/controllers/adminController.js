import prisma from '../utils/prisma.js';
import { cache } from './comicController.js';

export const getStats = async (req, res) => {
  try {
    const totalMangas = await prisma.manga.count();
    const totalChapters = await prisma.chapter.count();
    const totalUsers = await prisma.user.count();
    const totalViewsAgg = await prisma.manga.aggregate({ _sum: { view_count: true } });
    
    res.json({
      retcode: 0,
      data: {
        totalMangas,
        totalChapters,
        totalUsers,
        totalViews: totalViewsAgg._sum.view_count || 0
      }
    });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const getMangas = async (req, res) => {
  try {
    const mangas = await prisma.manga.findMany({
      orderBy: { created_at: 'desc' },
      include: {
        _count: {
          select: { chapters: true }
        }
      }
    });
    res.json({ retcode: 0, data: mangas });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const deleteManga = async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.manga.delete({
      where: { manga_id: id }
    });
    cache.flushAll(); // Flush cache after deleting manga
    res.json({ retcode: 0, message: "Manga deleted successfully" });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const createChapterBulk = async (req, res) => {
  const { manga_id } = req.params;
  const { chapter_number, chapter_title, image_urls } = req.body;

  if (!chapter_number || !image_urls || !Array.isArray(image_urls)) {
    return res.status(400).json({ retcode: 1, message: "Invalid payload" });
  }

  try {
    const newChapter = await prisma.chapter.create({
      data: {
        manga_id,
        chapter_number: parseFloat(chapter_number),
        chapter_title: chapter_title || "",
        images: {
          create: image_urls.map(url => ({ image_url: url }))
        }
      }
    });

    cache.flushAll(); // Flush cache after creating new chapters
    res.status(201).json({ retcode: 0, message: "Chapter created successfully", data: newChapter });
  } catch (error) {
    console.error("Bulk Upload Error:", error);
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const deleteChapter = async (req, res) => {
  const { id } = req.params; // chapter_id
  try {
    await prisma.chapter.delete({
      where: { chapter_id: id }
    });
    cache.flushAll(); // Flush cache after deleting chapter
    res.json({ retcode: 0, message: "Chapter deleted successfully" });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};
