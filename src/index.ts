import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { staticPlugin } from "@elysiajs/static";
import { migrate } from "./db";
import { authRoutes } from "./routes/auth";
import { categoryRoutes } from "./routes/categories";
import { menuRoutes } from "./routes/menus";
import { uploadRoutes } from "./routes/upload";
import { reviewRoutes } from "./routes/reviews";

migrate();

const PORT = Number(process.env.PORT || 3000);

const app = new Elysia()
  .use(
    cors({
      origin: process.env.CORS_ORIGIN?.split(",") ?? true,
      credentials: true,
    })
  )
  .get("/api/health", () => ({ ok: true, service: "bmw-sigli-api", time: new Date().toISOString() }))
  .use(
    staticPlugin({
      assets: "uploads",
      prefix: "/uploads",
    })
  )
  .use(authRoutes)
  .use(categoryRoutes)
  .use(menuRoutes)
  .use(uploadRoutes)
  .use(reviewRoutes)
  .onError(({ code, set, error }) => {
    if (code === "VALIDATION") {
      set.status = 400;
      return { error: true, message: error.message };
    }
    if (code === "NOT_FOUND") {
      set.status = 404;
      return { error: true, message: "Not Found" };
    }
    console.error("[error]", error);
    set.status = 500;
    return { error: true, message: "Internal Server Error" };
  })
  .get("/", () => ({
    ok: true,
    service: "bmw-sigli-api",
    docs: {
      auth: ["POST /api/auth/login", "POST /api/auth/register"],
      categories: [
        "GET /api/categories",
        "POST /api/categories (auth)",
        "PATCH /api/categories/:id (auth)",
        "DELETE /api/categories/:id (auth)",
      ],
      menus: [
        "GET /api/menus?category=&bestseller=&search=",
        "POST /api/menus (auth)",
        "PATCH /api/menus/:id (auth)",
        "DELETE /api/menus/:id (auth)",
      ],
    },
  }));

app.listen(PORT, () => {
  console.log(`🚀 BMW Sigli API berjalan di http://localhost:${PORT}`);
});

export type App = typeof app;
