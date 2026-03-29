import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const manga_id = '44b1c34e-1d54-4a00-8541-d2cc68f0aec5'; // One Piece
  const url = `https://api.sansekai.my.id/api/komik/detail?manga_id=${manga_id}`;

  console.log(`📡 Fetching data dari API untuk ID: ${manga_id}...`);

  try {
    const response = await fetch(url);
    const result = await response.json();

    if (result.retcode !== 0) {
      throw new Error(result.message);
    }

    const item = result.data;
    const tax = item.taxonomy;

    // Menggunakan upsert: Jika data ada, update; jika tidak, buat baru.
    const upsertedManga = await prisma.manga.upsert({
      where: { manga_id: item.manga_id },
      update: {
        view_count: item.view_count,
        user_rate: item.user_rate,
        rank: item.rank,
        is_recommended: item.is_recommended,
        status: item.status,
      },
      create: {
        manga_id: item.manga_id,
        title: item.title,
        alternative_title: item.alternative_title,
        description: item.description,
        cover_image_url: item.cover_image_url,
        cover_portrait_url: item.cover_portrait_url || "",
        release_year: item.release_year,
        status: item.status,
        country_id: item.country_id,
        view_count: item.view_count,
        user_rate: item.user_rate,
        is_recommended: item.is_recommended,
        rank: item.rank,
        // Mapping taxonomy ke field string
        format: tax.Format?.[0]?.name || "Manga",
        type: tax.Type?.[0]?.name || "Mirror",
        // Relasi Many-to-Many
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

    console.log(`✅ Berhasil menyimpan/update komik: ${upsertedManga.title}`);

  } catch (error) {
    console.error("❌ Gagal melakukan seeding:", error.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();