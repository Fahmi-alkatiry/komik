import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Fungsi delay untuk menghindari rate limit API
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchAndStoreChapters(mangaId) {
  const url = `https://api.sansekai.my.id/api/komik/chapterlist?manga_id=${mangaId}`;
  
  try {
    const response = await fetch(url);
    const result = await response.json();

    if (result.retcode !== 0 || !result.data) {
      console.log(`⚠️ Skip ID ${mangaId}: ${result.message || 'No data'}`);
      return;
    }

    const chapters = result.data;
    console.log(`📥 Memproses ${chapters.length} chapter untuk Manga ID: ${mangaId}`);

    // Gunakan loop untuk menyimpan setiap chapter
    for (const ch of chapters) {
      await prisma.chapter.upsert({
        where: { chapter_id: ch.chapter_id },
        update: {
          view_count: ch.view_count,
          chapter_title: ch.chapter_title || "",
        },
        create: {
          chapter_id: ch.chapter_id,
          manga_id: ch.manga_id,
          chapter_number: parseFloat(ch.chapter_number),
          chapter_title: ch.chapter_title || "",
          view_count: ch.view_count,
          release_date: new Date(ch.release_date),
        }
      });
    }
  } catch (error) {
    console.error(`❌ Error pada Manga ID ${mangaId}:`, error.message);
  }
}

async function main() {
  try {
    // 1. Ambil semua Manga ID dari database lokal
    const allMangas = await prisma.manga.findMany({
      select: { manga_id: true, title: true }
    });

    console.log(`🚀 Menemukan ${allMangas.length} komik di database. Mulai fetch chapter...`);

    // 2. Iterasi setiap manga untuk ambil chapternya
    for (const manga of allMangas) {
      console.log(`🔍 Fetching chapters untuk: ${manga.title}...`);
      await fetchAndStoreChapters(manga.manga_id);
      
      // Jeda 1 detik antar manga agar lebih aman dari blokir
      await delay(1000);
    }

    console.log("🏁 Selesai! Semua chapter berhasil disinkronkan.");
  } catch (error) {
    console.error("❌ Terjadi kesalahan fatal:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();