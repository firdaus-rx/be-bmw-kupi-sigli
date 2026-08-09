import { Elysia } from "elysia";
import { db } from "../db";

// Testimoni pelanggan disimpan di database SQLite (gratis, tanpa API eksternal).
// Kelola isinya langsung di tabel `reviews` atau lewat seed.
export const reviewRoutes = new Elysia({ prefix: "/api/reviews" }).get("/", () => {
  const rows = db
    .query(
      "SELECT id, author, author_photo, rating, text, time FROM reviews ORDER BY id ASC"
    )
    .all();
  return { error: false, reviews: rows };
});
