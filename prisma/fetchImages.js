import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Fungsi delay acak agar tidak terbaca sebagai robot (2-7 detik)
const smartDelay = () => {
  const ms = Math.floor(Math.random() * (7000 - 2000 + 1)) + 2000;
  return new Promise(resolve => setTimeout(resolve, ms));
};

async function fetchAndStoreImages(chapterId) {
  const url = `https://api.sansekai.my.id/api/komik/getimage?chapter_id=${chapterId}`;
  
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json'
      }
    });

    const result = await response.json();

    // JIKA TERDETEKSI BLACKLIST, STOP TOTAL SCRIPT-NYA
    if (result.error === "Forbidden" || result.message?.includes("blacklist")) {
      console.error("🛑 BAHAYA: IP Kamu terdeteksi blacklist lagi! Script dihentikan otomatis.");
      process.exit(1); // Keluar dari program Node.js
    }

    if (result.retcode !== 0 || !result.data?.chapter?.data) {
      console.log(`⚠️ Chapter ${chapterId} masih kosong di server sumber. Skip.`);
      return false;
    }

    const images = result.data.chapter.data;

    await prisma.$transaction([
      prisma.chapterImage.deleteMany({ where: { chapter_id: chapterId } }),
      prisma.chapterImage.createMany({
        data: images.map((imgUrl) => ({
          chapter_id: chapterId,
          image_url: imgUrl,
        })),
      }),
    ]);

    console.log(`✅ Berhasil Mengisi: Chapter ${chapterId} (${images.length} gambar)`);
    return true;
  } catch (error) {
    console.error(`❌ Koneksi Error pada ${chapterId}:`, error.message);
    return false;
  }
}

async function main() {
  try {
    // 1. QUERY HANYA YANG GAGAL (yang tidak punya gambar sama sekali)
    const failedChapters = await prisma.chapter.findMany({
      where: {
        images: { none: {} } 
      },
      select: { chapter_id: true },
      take: 500 // Batasi 50 dulu per run agar IP tidak cepat panas
    });

    if (failedChapters.length === 0) {
      console.log("🎊 Semua data sudah lengkap! Tidak ada yang gagal.");
      return;
    }

    console.log(`🚀 Ditemukan ${failedChapters.length} chapter yang belum ada gambarnya. Mulai proses...`);

    for (const ch of failedChapters) {
      const success = await fetchAndStoreImages(ch.chapter_id);
      
      if (success) {
        await smartDelay(); // Jeda hanya jika berhasil
      } else {
        // Jika gagal karena alasan selain blacklist (misal internet putus sebentar)
        await new Promise(res => setTimeout(res, 7000)); 
      }
    }

    console.log("🏁 Batch ini selesai. Jalankan lagi nanti untuk batch berikutnya.");
  } catch (error) {
    console.error("❌ Fatal Error:", error.message);
    return;
  } finally {
    await prisma.$disconnect();
  }
}

main();