import { Elysia, t } from "elysia";
import type { SQLQueryBindings } from "bun:sqlite";
import { db } from "../db";
import { extractUser, jwtPlugin, requireAuth } from "../lib/auth";

interface MenuWithAddons {
  id: number;
  name: string;
  description: string;
  price: number;
  category_id: number;
  category_name: string;
  image: string;
  alt: string;
  best_seller: number;
  is_active: number;
  created_at: string;
  addons: { id: number; name: string; price: number }[];
}

function listMenus(where: string = "", params: SQLQueryBindings[] = []): MenuWithAddons[] {
  const rows = db
    .query(
      `SELECT m.*, c.name AS category_name
       FROM menus m
       JOIN categories c ON c.id = m.category_id
       ${where}
       ORDER BY m.best_seller DESC, m.id ASC`
    )
    .all(...params) as MenuWithAddons[];

  const addonStmt = db.query(
    "SELECT id, name, price FROM menu_addons WHERE menu_id = ? ORDER BY id ASC"
  );

  return rows.map((row) => ({
    ...row,
    best_seller: Number(row.best_seller),
    is_active: Number(row.is_active),
    addons: addonStmt.all(row.id) as { id: number; name: string; price: number }[],
  }));
}

function getMenu(id: number): MenuWithAddons | null {
  const list = listMenus("WHERE m.id = ?", [id]);
  return list[0] ?? null;
}

export const menuRoutes = new Elysia({ prefix: "/api/menus" })
  // ===== Public =====
  .get("/", ({ query }) => {
    const clauses: string[] = ["m.is_active = 1"];
    const params: SQLQueryBindings[] = [];

    if (query.category) {
      clauses.push("m.category_id = ?");
      params.push(Number(query.category));
    }
    if (query.bestseller === "true") {
      clauses.push("m.best_seller = 1");
    }
    if (query.search) {
      clauses.push("m.name LIKE ?");
      params.push(`%${query.search}%`);
    }

    return listMenus(
      clauses.length ? `WHERE ${clauses.join(" AND ")}` : "",
      params
    );
  })
  .get("/:id", ({ params, set }) => {
    const menu = getMenu(Number(params.id));
    if (!menu) {
      set.status = 404;
      return { error: true, message: "Menu tidak ditemukan" };
    }
    return menu;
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
          const category = db
            .query("SELECT id FROM categories WHERE id = ?")
            .get(body.category_id);
          if (!category) {
            set.status = 400;
            return { error: true, message: "Kategori tidak valid" };
          }
          if (!body.name.trim()) {
            set.status = 400;
            return { error: true, message: "Nama menu wajib diisi" };
          }

          const result = db
            .query(
              `INSERT INTO menus (name, description, price, category_id, image, alt, best_seller, is_active)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .run(
              body.name.trim(),
              (body.description ?? "").trim(),
              body.price,
              body.category_id,
              body.image ?? "",
              body.alt ?? "",
              body.best_seller ? 1 : 0,
              body.is_active === undefined ? 1 : body.is_active ? 1 : 0
            );
          const id = Number(result.lastInsertRowid);

          const addonStmt = db.prepare(
            "INSERT INTO menu_addons (menu_id, name, price) VALUES (?, ?, ?)"
          );
          for (const a of body.addons || []) {
            if (a.name.trim()) addonStmt.run(id, a.name.trim(), a.price);
          }

          return { error: false, menu: getMenu(id) };
        },
        {
          body: t.Object({
            name: t.String(),
            description: t.Optional(t.String()),
            price: t.Number(),
            category_id: t.Number(),
            image: t.Optional(t.String()),
            alt: t.Optional(t.String()),
            best_seller: t.Optional(t.Boolean()),
            is_active: t.Optional(t.Boolean()),
            addons: t.Optional(
              t.Array(t.Object({ name: t.String(), price: t.Number() }))
            ),
          }),
        }
      )
      .patch(
        "/:id",
        ({ params, body, set }) => {
          const existing = getMenu(Number(params.id));
          if (!existing) {
            set.status = 404;
            return { error: true, message: "Menu tidak ditemukan" };
          }

          if (body.category_id !== undefined) {
            const category = db
              .query("SELECT id FROM categories WHERE id = ?")
              .get(body.category_id);
            if (!category) {
              set.status = 400;
              return { error: true, message: "Kategori tidak valid" };
            }
          }

          db.query(
            `UPDATE menus SET
               name = COALESCE(?, name),
               description = COALESCE(?, description),
               price = COALESCE(?, price),
               category_id = COALESCE(?, category_id),
               image = COALESCE(?, image),
               alt = COALESCE(?, alt),
               best_seller = COALESCE(?, best_seller),
               is_active = COALESCE(?, is_active)
             WHERE id = ?`
      ).run(
        body.name?.trim() ?? null,
        body.description?.trim() ?? null,
        body.price ?? null,
        body.category_id ?? null,
        body.image ?? null,
        body.alt ?? null,
        body.best_seller === undefined ? null : body.best_seller ? 1 : 0,
        body.is_active === undefined ? null : body.is_active ? 1 : 0,
        params.id
      );

          if (body.addons !== undefined) {
            db.query("DELETE FROM menu_addons WHERE menu_id = ?").run(params.id);
            const addonStmt = db.prepare(
              "INSERT INTO menu_addons (menu_id, name, price) VALUES (?, ?, ?)"
            );
            for (const a of body.addons) {
              if (a.name.trim()) addonStmt.run(params.id, a.name.trim(), a.price);
            }
          }

          return { error: false, menu: getMenu(Number(params.id)) };
        },
        {
          body: t.Object({
            name: t.Optional(t.String()),
            description: t.Optional(t.String()),
            price: t.Optional(t.Number()),
            category_id: t.Optional(t.Number()),
            image: t.Optional(t.String()),
            alt: t.Optional(t.String()),
            best_seller: t.Optional(t.Boolean()),
            is_active: t.Optional(t.Boolean()),
            addons: t.Optional(
              t.Array(t.Object({ name: t.String(), price: t.Number() }))
            ),
          }),
        }
      )
      .delete("/:id", ({ params, set }) => {
        const result = db.query("DELETE FROM menus WHERE id = ?").run(params.id);
        if (Number(result.changes) === 0) {
          set.status = 404;
          return { error: true, message: "Menu tidak ditemukan" };
        }
        return { error: false, message: "Menu dihapus" };
      })
  );
