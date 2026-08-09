import { Elysia, t } from "elysia";
import { db } from "../db";
import { extractUser, jwtPlugin, requireAuth } from "../lib/auth";

export const categoryRoutes = new Elysia({ prefix: "/api/categories" })
  // ===== Public =====
  .get("/", () => {
    const rows = db
      .query(
        `SELECT c.id, c.name, c.created_at,
                (SELECT COUNT(*) FROM menus m WHERE m.category_id = c.id) AS menu_count
         FROM categories c
         ORDER BY c.id ASC`
      )
      .all();
    return rows;
  })
  .get("/:id", ({ params }) => {
    const row = db
      .query("SELECT * FROM categories WHERE id = ?")
      .get(params.id);
    if (!row) {
      return { error: true, message: "Kategori tidak ditemukan" };
    }
    return row;
  })

  // ===== Protected =====
  .guard({}, (app) =>
    app
      .use(jwtPlugin)
      .derive(async ({ jwt, headers }) => ({
        user: await extractUser(jwt as never, headers as never),
      }))
      .onBeforeHandle(requireAuth)
      .post(
        "/",
        ({ body, set }) => {
          const name = body.name.trim();
          if (!name) {
            set.status = 400;
            return { error: true, message: "Nama kategori wajib diisi" };
          }
          const exists = db
            .query("SELECT id FROM categories WHERE name = ?")
            .get(name);
          if (exists) {
            set.status = 409;
            return { error: true, message: "Kategori sudah ada" };
          }
          const result = db
            .query("INSERT INTO categories (name) VALUES (?)")
            .run(name);
          const row = db
            .query("SELECT * FROM categories WHERE id = ?")
            .get(Number(result.lastInsertRowid));
          return { error: false, category: row };
        },
        { body: t.Object({ name: t.String() }) }
      )
      .patch(
        "/:id",
        ({ params, body, set }) => {
          const exists = db
            .query("SELECT id FROM categories WHERE id = ?")
            .get(params.id);
          if (!exists) {
            set.status = 404;
            return { error: true, message: "Kategori tidak ditemukan" };
          }
          const name = body.name.trim();
          if (!name) {
            set.status = 400;
            return { error: true, message: "Nama kategori wajib diisi" };
          }
          db.query("UPDATE categories SET name = ? WHERE id = ?").run(
            name,
            params.id
          );
          const row = db
            .query("SELECT * FROM categories WHERE id = ?")
            .get(params.id);
          return { error: false, category: row };
        },
        { body: t.Object({ name: t.String() }) }
      )
      .delete("/:id", ({ params, set }) => {
        const menuCount = (
          db
            .query("SELECT COUNT(*) AS c FROM menus WHERE category_id = ?")
            .get(params.id) as { c: number }
        ).c;
        if (menuCount > 0) {
          set.status = 409;
          return {
            error: true,
            message: `Tidak bisa dihapus, masih ada ${menuCount} menu di kategori ini`,
          };
        }
        const result = db
          .query("DELETE FROM categories WHERE id = ?")
          .run(params.id);
        if (Number(result.changes) === 0) {
          set.status = 404;
          return { error: true, message: "Kategori tidak ditemukan" };
        }
        return { error: false, message: "Kategori dihapus" };
      })
  );
