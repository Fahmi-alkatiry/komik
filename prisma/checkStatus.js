import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkDatabaseStatus() {
  console.log("📊 Melakukan Audit Kelengkapan Data Komik...");

  try {
    // 1. Hitung total manga
    const totalManga = await prisma.manga.count();

    // 2. Hitung total chapter
    const totalChapters = await prisma.chapter.count();

    // 3. Hitung chapter yang SUDAH punya gambar
    const chaptersWithImages = await prisma.chapter.count({
      where: {
        images: { some: {} }
      }
    });

    // 4. Hitung chapter yang MASIH KOSONG (Gagal fetch sebelumnya)
    const chaptersEmpty = await prisma.chapter.count({
      where: {
        images: { none: {} }
      }
    });

    // 5. Ambil daftar chapter kosong (ambil 5 contoh saja)
    const sampleEmpty = await prisma.chapter.findMany({
      where: { images: { none: {} } },
      select: { chapter_id: true, chapter_number: true, manga: { select: { title: true } } },
      take: 5
    });

    console.log("-----------------------------------------");
    console.log(`📚 Total Komik    : ${totalManga}`);
    console.log(`📑 Total Chapter  : ${totalChapters}`);
    console.log(`✅ Chapter Beres  : ${chaptersWithImages} (${((chaptersWithImages/totalChapters)*100).toFixed(2)}%)`);
    console.log(`❌ Chapter Kosong : ${chaptersEmpty}`);
    console.log("-----------------------------------------");

    if (chaptersEmpty > 0) {
      console.log("🔍 Contoh Chapter yang belum ada gambarnya:");
      sampleEmpty.forEach(ch => {
        console.log(`- ${ch.manga.title} [Ch. ${ch.chapter_number}] (ID: ${ch.chapter_id})`);
      });
      console.log("\n💡 SARAN: Jalankan lagi script 'fetchImages.js' untuk mengisi yang kosong.");
    } else {
      console.log("🎊 SEMPURNA! Semua gambar chapter sudah tersimpan 100%.");
    }

  } catch (error) {
    console.error("❌ Gagal melakukan audit:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkDatabaseStatus();