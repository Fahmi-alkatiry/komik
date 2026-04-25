import prisma from '../utils/prisma.js';
import NodeCache from 'node-cache';

// TTL Cache = 300 detik (5 menit)
export const cache = new NodeCache({ stdTTL: 300 });

// 1. Ambil komik rekomendasi berdasarkan tipe (manga, manhwa, manhua)
export const getRecommended = async (req, res) => {
  const { type, page = 1, limit = 10 } = req.query; // Tipe: manga, manhwa, manhua
  
  if (!type) {
    return res.status(400).json({ retcode: 1, message: "Query parameter 'type' is required (manga, manhwa, or manhua)" });
  }

  const cacheKey = req.originalUrl || `/recommended?type=${type}&page=${page}&limit=${limit}`;
  if (cache.has(cacheKey)) {
    return res.json({ retcode: 0, message: "success (cached)", data: cache.get(cacheKey) });
  }

  try {
    const data = await prisma.manga.findMany({
      where: {
        is_recommended: true,
        format: type 
      },
      include: { genres: true },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit)
    });

    cache.set(cacheKey, data);
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

// 2. Ambil komik terbaru berdasarkan tipe project/mirror
export const getLatest = async (req, res) => {
  const { type, page = 1, limit = 24 } = req.query; // Tipe: project, mirror
  
  const cacheKey = req.originalUrl || `/latest?type=${type}&page=${page}&limit=${limit}`;
  if (cache.has(cacheKey)) {
    return res.json({ retcode: 0, message: "success (cached)", data: cache.get(cacheKey) });
  }

  try {
    const data = await prisma.manga.findMany({
      where: type ? { type: { equals: type } } : {},
      orderBy: { updated_at: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit)
    });
    
    cache.set(cacheKey, data);
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. Pencarian komik berdasarkan nama dan filter lanjutan (Advanced Filter)
export const getSearch = async (req, res) => {
  const { name, genre, status, page = 1, limit = 10 } = req.query; 

  const cacheKey = req.originalUrl;
  if (cache.has(cacheKey)) {
    return res.json({ retcode: 0, message: "success (cached)", data: cache.get(cacheKey) });
  }

  try {
    const whereClause = {};

    if (name) {
      whereClause.title = { contains: name }; // Di MySQL/PlanetScale usually case insensitive by default for some collations
    }

    if (status) {
      whereClause.status = parseInt(status);
    }

    if (genre) {
      whereClause.genres = {
        some: {
          name: { contains: genre }
        }
      };
    }

    const data = await prisma.manga.findMany({
      where: whereClause,
      include: { genres: true },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit)
    });

    cache.set(cacheKey, data);
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. Komik populer dengan pagination
export const getPopular = async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  
  const cacheKey = req.originalUrl || `/popular?page=${page}&limit=${limit}`;
  if (cache.has(cacheKey)) {
    return res.json({ retcode: 0, message: "success (cached)", data: cache.get(cacheKey) });
  }

  try {
    const data = await prisma.manga.findMany({
      orderBy: { view_count: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit)
    });
    
    cache.set(cacheKey, data);
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 5. Detail komik berdasarkan manga_id
export const getDetail = async (req, res) => {
  const { manga_id } = req.query; 

  if (!manga_id) {
    return res.status(400).json({ retcode: 1, message: "manga_id is required" });
  }

  const cacheKey = req.originalUrl || `/detail?manga_id=${manga_id}`;
  if (cache.has(cacheKey)) {
    return res.json({ retcode: 0, message: "success (cached)", data: cache.get(cacheKey) });
  }

  try {
    const data = await prisma.manga.findUnique({
      where: { manga_id },
      include: { genres: true, authors: true, artists: true }
    });

    if (data) cache.set(cacheKey, data);
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 6. List Chapter berdasarkan manga_id
export const getChapterList = async (req, res) => {
  const { manga_id, page = 1, limit = 50 } = req.query;

  if (!manga_id) {
    return res.status(400).json({ retcode: 1, message: "manga_id is required" });
  }

  const cacheKey = req.originalUrl;
  if (cache.has(cacheKey)) {
    return res.json({ retcode: 0, message: "success (cached)", data: cache.get(cacheKey) });
  }

  try {
    const data = await prisma.chapter.findMany({
      where: { manga_id },
      orderBy: { chapter_number: 'desc' },
      skip: (parseInt(page) - 1) * parseInt(limit),
      take: parseInt(limit)
    });

    cache.set(cacheKey, data);
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 7. Ambil gambar per chapter
export const getImages = async (req, res) => {
  const { chapter_id } = req.query;

  if (!chapter_id) {
    return res.status(400).json({ retcode: 1, message: "chapter_id is required" });
  }

  const cacheKey = req.originalUrl || `/getimage?chapter_id=${chapter_id}`;
  if (cache.has(cacheKey)) {
    return res.json({ retcode: 0, message: "success (cached)", data: cache.get(cacheKey) });
  }

  try {
    const chapterData = await prisma.chapter.findUnique({
      where: { chapter_id },
      include: { images: true }
    });
    
    if (!chapterData) {
      return res.status(404).json({ retcode: 1, message: "Chapter not found" });
    }

    const prevChapter = await prisma.chapter.findFirst({
      where: {
        manga_id: chapterData.manga_id,
        chapter_number: { lt: chapterData.chapter_number }
      },
      orderBy: { chapter_number: 'desc' }
    });

    const nextChapter = await prisma.chapter.findFirst({
      where: {
        manga_id: chapterData.manga_id,
        chapter_number: { gt: chapterData.chapter_number }
      },
      orderBy: { chapter_number: 'asc' }
    });

    const formattedData = {
      ...chapterData,
      prev_chapter_id: prevChapter ? prevChapter.chapter_id : null,
      next_chapter_id: nextChapter ? nextChapter.chapter_id : null,
      chapter: {
        data: chapterData.images.map(img => img.image_url)
      }
    };

    cache.set(cacheKey, formattedData);
    res.json({ retcode: 0, message: "success", data: formattedData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createManga = async (req, res) => {
  const { 
    title, alternative_title, description, cover_image_url, 
    release_year, format, type, genres, authors, artists 
  } = req.body;

  if (!title || !format) {
    return res.status(400).json({ 
      retcode: 1, 
      message: "Title and Format are required!" 
    });
  }

  try {
    const newManga = await prisma.manga.create({
      data: {
        title,
        alternative_title,
        description,
        cover_image_url,
        release_year,
        format, 
        type,   
        genres: {
          connectOrCreate: (genres || []).map(name => ({
            where: { name },
            create: { name }
          }))
        },
        authors: {
          connectOrCreate: (authors || []).map(name => ({
            where: { name },
            create: { name }
          }))
        },
        artists: {
          connectOrCreate: (artists || []).map(name => ({
            where: { name },
            create: { name }
          }))
        }
      },
      include: { genres: true, authors: true, artists: true }
    });

    // Clear cache because a new manga is added
    cache.flushAll();

    res.status(201).json({ 
      retcode: 0, 
      message: "Comic created successfully!", 
      data: newManga 
    });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

// 7. Penambahan jumlah View otomatis
export const addView = async (req, res) => {
  const { chapter_id, manga_id } = req.body;
  if (!manga_id) {
    return res.status(400).json({ retcode: 1, message: "manga_id is required" });
  }

  try {
    // increment manga view
    await prisma.manga.update({
      where: { manga_id },
      data: { view_count: { increment: 1 } }
    });

    // increment chapter view if chapter_id is provided
    if (chapter_id) {
      await prisma.chapter.update({
        where: { chapter_id },
        data: { view_count: { increment: 1 } }
      });
    }

    return res.json({ retcode: 0, message: "View count updated successfully" });
  } catch (error) {
    console.error("View Count Error:", error);
    // Ignore error, do not break the app
    return res.status(500).json({ retcode: 1, message: "Failed updating view count" });
  }
};