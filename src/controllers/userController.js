import prisma from '../utils/prisma.js';

// ---- BOOKMARKS ---- //

export const toggleBookmark = async (req, res) => {
  const { manga_id } = req.body;
  const user_id = req.user.user_id;

  if (!manga_id) {
    return res.status(400).json({ retcode: 1, message: "manga_id is required" });
  }

  try {
    // Cek apakah manga tersebut ada
    const mangaExists = await prisma.manga.findUnique({
      where: { manga_id }
    });

    if (!mangaExists) {
      return res.status(404).json({ retcode: 1, message: "Manga not found" });
    }

    // Cek apakah user sudah mem-bookmark ini
    const existingBookmark = await prisma.bookmark.findFirst({
      where: { user_id, manga_id }
    });

    if (existingBookmark) {
      // Hapus bookmark jika sudah ada (Toggle off)
      await prisma.bookmark.delete({
        where: { id: existingBookmark.id }
      });
      return res.json({ retcode: 0, message: "Bookmark removed successfully", is_bookmarked: false });
    }

    // Tambah bookmark jika belum (Toggle on)
    await prisma.bookmark.create({
      data: { user_id, manga_id }
    });
    return res.json({ retcode: 0, message: "Bookmark added successfully", is_bookmarked: true });

  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const getBookmarks = async (req, res) => {
  const user_id = req.user.user_id;

  try {
    const bookmarks = await prisma.bookmark.findMany({
      where: { user_id },
      include: {
        manga: true // Anda bisa menyesuaikan properti apa saja yang mau diambil di sini
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ retcode: 0, message: "success", data: bookmarks });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

// ---- HISTORY ---- //

export const upsertHistory = async (req, res) => {
  const { manga_id, chapter_id } = req.body;
  const user_id = req.user.user_id;

  if (!manga_id || !chapter_id) {
    return res.status(400).json({ retcode: 1, message: "manga_id and chapter_id are required" });
  }

  try {
    // Cek manga dan chapter ada atau tidak (opsional, untuk memastikan data valid)
    const validManga = await prisma.manga.findUnique({ where: { manga_id } });
    const validChapter = await prisma.chapter.findUnique({ where: { chapter_id } });

    if (!validManga || !validChapter) {
      return res.status(404).json({ retcode: 1, message: "Manga or Chapter not found" });
    }

    const existingHistory = await prisma.history.findFirst({
      where: { user_id, manga_id }
    });

    if (existingHistory) {
      // Update history chapter terakhir
      const updatedHistory = await prisma.history.update({
        where: { id: existingHistory.id },
        data: {
          chapter_id,
          last_read_date: new Date()
        }
      });
      return res.json({ retcode: 0, message: "History updated", data: updatedHistory });
    }

    // Buat history baru
    const newHistory = await prisma.history.create({
      data: { user_id, manga_id, chapter_id }
    });
    return res.status(201).json({ retcode: 0, message: "History created", data: newHistory });

  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

export const getHistory = async (req, res) => {
  const user_id = req.user.user_id;

  try {
    const historyData = await prisma.history.findMany({
      where: { user_id },
      include: {
        manga: true,
        chapter: true
      },
      orderBy: { last_read_date: 'desc' }
    });

    res.json({ retcode: 0, message: "success", data: historyData });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};
