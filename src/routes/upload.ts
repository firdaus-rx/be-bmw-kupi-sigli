import { Elysia, t } from "elysia";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { extractUser, jwtPlugin, requireAuth } from "../lib/auth";

const uploadDir = join(import.meta.dir, "..", "..", "uploads");
mkdirSync(uploadDir, { recursive: true });

const ALLOWED = ["jpg", "jpeg", "png", "webp", "gif"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export const uploadRoutes = new Elysia({ prefix: "/api/upload" }).guard(
  {},
  (app) =>
    app
      .use(jwtPlugin)
      .derive(async ({ jwt, headers }) => ({
        user: await extractUser(jwt as never, headers as never),
      }))
      .onBeforeHandle(requireAuth)
      .post(
      "/",
      async ({ body, set }) => {
        const file = body.file;
        const ext =
          (file.name.split(".").pop() || "jpg").toLowerCase();

        if (!ALLOWED.includes(ext)) {
          set.status = 400;
          return {
            error: true,
            message: "Tipe file tidak didukung (jpg/png/webp/gif)",
          };
        }
        if (file.size > MAX_SIZE) {
          set.status = 400;
          return { error: true, message: "Ukuran gambar maksimal 5MB" };
        }

        const filename = `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}.${ext}`;
        await Bun.write(join(uploadDir, filename), file);

        return { error: false, url: `/uploads/${filename}` };
      },
      {
        body: t.Object({ file: t.File() }),
      }
    )
);
