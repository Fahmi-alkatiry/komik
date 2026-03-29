import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Fungsi bantuan untuk memberi jeda (agar API tidak memblokir IP kamu)
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchAndStoreManga(mangaId) {
  const detailUrl = `https://api.sansekai.my.id/api/komik/detail?manga_id=${mangaId}`;
  
  try {
    const response = await fetch(detailUrl);
    const result = await response.json();

    if (result.retcode !== 0) return;

    const item = result.data;
    const tax = item.taxonomy;

    await prisma.manga.upsert({
      where: { manga_id: item.manga_id },
      update: {
        view_count: item.view_count,
        user_rate: item.user_rate,
        updated_at: new Date(),
      },
      create: {
        manga_id: item.manga_id,
        title: item.title,
        alternative_title: item.alternative_title,
        description: item.description,
        cover_image_url: item.cover_image_url,
        release_year: item.release_year,
        format: tax.Format?.[0]?.name || "Manga",
        type: tax.Type?.[0]?.name || "Mirror",
        status: item.status,
        genres: {
          connectOrCreate: tax.Genre.map(g => ({
            where: { name: g.name },
            create: { name: g.name }
          }))
        },
        authors: {
          connectOrCreate: tax.Author.map(a => ({
            where: { name: a.name },
            create: { name: a.name }
          }))
        },
        artists: {
          connectOrCreate: tax.Artist.map(ar => ({
            where: { name: ar.name },
            create: { name: ar.name }
          }))
        }
      }
    });
    console.log(`✅ Berhasil: ${item.title}`);
  } catch (error) {
    console.error(`❌ Gagal pada ID ${mangaId}:`, error.message);
  }
}

async function main() {
  // Kamu bisa mengganti type=project atau type=mirror sesuai kebutuhan
  const listUrl = 'https://api.sansekai.my.id/api/komik/latest?type=project';
  
  console.log("🚀 Memulai proses fetch komik terbaru...");

  try {
    const response = await fetch(listUrl);
    const listData = await response.json();

    if (!listData.data || listData.data.length === 0) {
      console.log("⚠️ Tidak ada data ditemukan.");
      return;
    }

    const comics = listData.data;
    console.log(`📦 Ditemukan ${comics.length} komik. Mulai sinkronisasi...`);

    for (const comic of comics) {
      await fetchAndStoreManga(comic.manga_id);
      // Jeda 500ms antar request supaya aman
      await delay(500);
    }

    console.log("🏁 Semua data berhasil disinkronkan!");
  } catch (error) {
    console.error("❌ Terjadi kesalahan utama:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();