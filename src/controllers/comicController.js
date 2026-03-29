import prisma from '../utils/prisma.js';

// 1. Ambil komik rekomendasi berdasarkan tipe (manga, manhwa, manhua)
export const getRecommended = async (req, res) => {
  const { type } = req.query; // Tipe: manga, manhwa, manhua

  // 1. Validasi Input: Karena 'type' required, kita cegah sebelum ke Database
  if (!type) {
    return res.status(400).json({ 
      retcode: 1, 
      message: "Query parameter 'type' is required (manga, manhwa, or manhua)" 
    });
  }

  try {
    const data = await prisma.manga.findMany({
      where: {
        is_recommended: true,
        // 2. Gunakan shortcut: format: type otomatis diterjemahkan sebagai 'equals'
        // Ini lebih bersih dan menghindari error 'undefined' di level objek
        format: type 
      },
      include: { 
        genres: true // Mengambil data genre sesuai struktur JSON
      }
    });

    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    // Error handling jika ada masalah koneksi database
    res.status(500).json({ retcode: 1, message: error.message });
  }
};

// 2. Ambil komik terbaru berdasarkan tipe project/mirror
export const getLatest = async (req, res) => {
  const { type } = req.query; // Tipe: project, mirror
  try {
    const data = await prisma.manga.findMany({
      where: { type: { equals: type, mode: 'insensitive' } },
      orderBy: { updated_at: 'desc' },
      take: 24
    });
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 3. Pencarian komik berdasarkan nama
export const getSearch = async (req, res) => {
  const { name } = req.query; // Query pencarian
  try {
    const data = await prisma.manga.findMany({
      where: { title: { contains: name, mode: 'insensitive' } }
    });
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 4. Komik populer dengan pagination
export const getPopular = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = 10;
  try {
    const data = await prisma.manga.findMany({
      orderBy: { view_count: 'desc' },
      skip: (page - 1) * limit,
      take: limit
    });
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 5. Detail komik berdasarkan manga_id
export const getDetail = async (req, res) => {
  const { manga_id } = req.query; // Contoh: badacf54-5e5e-4548-9470-7f533e88fc77
  try {
    const data = await prisma.manga.findUnique({
      where: { manga_id },
      include: { genres: true, authors: true, artists: true }
    });
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 6. List Chapter berdasarkan manga_id
export const getChapterList = async (req, res) => {
  const { manga_id } = req.query;
  try {
    const data = await prisma.chapter.findMany({
      where: { manga_id },
      orderBy: { chapter_number: 'desc' }
    });
    res.json({ retcode: 0, message: "success", data });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// 7. Ambil gambar per chapter
export const getImages = async (req, res) => {
  const { chapter_id } = req.query; // Didapat dari endpoint chapterlist
  try {
    const chapterData = await prisma.chapter.findUnique({
      where: { chapter_id },
      include: { images: true }
    });
    
    // Format output agar sesuai dengan kebutuhan frontend/JSON
    const formattedData = {
      ...chapterData,
      chapter: {
        data: chapterData.images.map(img => img.image_url)
      }
    };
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

  // Validasi minimal: Judul dan Format wajib ada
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
        format, // manga, manhwa, manhua
        type,   // project, mirror
        // Menangani relasi Many-to-Many secara otomatis
        genres: {
          connectOrCreate: genres.map(name => ({
            where: { name },
            create: { name }
          }))
        },
        authors: {
          connectOrCreate: authors.map(name => ({
            where: { name },
            create: { name }
          }))
        },
        artists: {
          connectOrCreate: artists.map(name => ({
            where: { name },
            create: { name }
          }))
        }
      },
      include: { genres: true, authors: true, artists: true }
    });

    res.status(201).json({ 
      retcode: 0, 
      message: "Comic created successfully!", 
      data: newManga 
    });
  } catch (error) {
    res.status(500).json({ retcode: 1, message: error.message });
  }
};