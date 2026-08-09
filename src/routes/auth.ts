import { Elysia, t } from "elysia";
import bcrypt from "bcryptjs";
import { db } from "../db";
import { extractUser, jwtPlugin, requireAuth } from "../lib/auth";

export const authRoutes = new Elysia({ prefix: "/api/auth" })
  .use(jwtPlugin)
  .post(
    "/login",
    async ({ body, jwt, set }) => {
      const row = db
        .query("SELECT * FROM users WHERE username = ?")
        .get(body.username.trim()) as
        | { id: number; username: string; password_hash: string; name: string; role: string }
        | undefined;

      if (!row || !bcrypt.compareSync(body.password, row.password_hash)) {
        set.status = 401;
        return { error: true, message: "Username atau password salah" };
      }

      const token = await jwt.sign({
        sub: String(row.id),
        username: row.username,
        role: row.role,
      });

      return {
        error: false,
        token,
        user: { id: row.id, username: row.username, name: row.name, role: row.role },
      };
    },
    {
      body: t.Object({
        username: t.String(),
        password: t.String(),
      }),
    }
  )

  // ===== Protected: profil saya =====
  .guard({}, (app) =>
    app
      .use(jwtPlugin)
      .derive(async ({ jwt, headers }) => ({
        user: await extractUser(jwt as never, headers as never),
      }))
      .onBeforeHandle(requireAuth)
      .get("/me", ({ user }) => {
        const row = db
          .query(
            "SELECT id, username, name, role, created_at FROM users WHERE id = ?"
          )
          .get(user!.id);
        if (!row) {
          return { error: true, message: "User tidak ditemukan" };
        }
        return { error: false, user: row };
      })
      .patch(
        "/me",
        ({ user, body, set }) => {
          const id = user!.id;
          const existing = db
            .query("SELECT username, password_hash FROM users WHERE id = ?")
            .get(id) as { username: string; password_hash: string } | undefined;

          if (!existing) {
            set.status = 404;
            return { error: true, message: "User tidak ditemukan" };
          }

          if (body.username !== undefined) {
            const uname = body.username.trim();
            if (uname.length < 3) {
              set.status = 400;
              return { error: true, message: "Username minimal 3 karakter" };
            }
            const dup = db
              .query("SELECT id FROM users WHERE username = ? AND id != ?")
              .get(uname, id);
            if (dup) {
              set.status = 409;
              return { error: true, message: "Username sudah dipakai" };
            }
            db.query("UPDATE users SET username = ? WHERE id = ?").run(
              uname,
              id
            );
          }

          if (body.name !== undefined) {
            db.query("UPDATE users SET name = ? WHERE id = ?").run(
              body.name.trim(),
              id
            );
          }

          if (body.new_password) {
            if (body.new_password.length < 6) {
              set.status = 400;
              return {
                error: true,
                message: "Password baru minimal 6 karakter",
              };
            }
            if (
              !body.current_password ||
              !bcrypt.compareSync(body.current_password, existing.password_hash)
            ) {
              set.status = 400;
              return { error: true, message: "Password saat ini salah" };
            }
            db.query("UPDATE users SET password_hash = ? WHERE id = ?").run(
              bcrypt.hashSync(body.new_password, 10),
              id
            );
          }

          const row = db
            .query(
              "SELECT id, username, name, role, created_at FROM users WHERE id = ?"
            )
            .get(id);
          return { error: false, user: row };
        },
        {
          body: t.Object({
            name: t.Optional(t.String()),
            username: t.Optional(t.String()),
            current_password: t.Optional(t.String()),
            new_password: t.Optional(t.String()),
          }),
        }
      )
  );
