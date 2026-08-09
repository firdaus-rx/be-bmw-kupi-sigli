import { Elysia } from "elysia";
import { jwt } from "@elysiajs/jwt";

export const JWT_SECRET =
  process.env.JWT_SECRET || "bmw-sigli-dev-secret-change-me-in-prod";

export const jwtPlugin = jwt({
  name: "jwt",
  secret: JWT_SECRET,
  exp: "7d",
});

export interface AuthUser {
  id: number;
  username: string;
  role: string;
}

/** Memverifikasi header Authorization (Bearer) dan mengembalikan user atau null. */
export async function extractUser(
  jwt: { verify(token: string): Promise<unknown> },
  headers: { authorization?: string }
): Promise<AuthUser | null> {
  const auth = headers.authorization ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return null;

  const payload = (await jwt.verify(token)) as {
    sub?: unknown;
    username?: unknown;
    role?: unknown;
  } | null;

  if (!payload || typeof payload.sub !== "string") return null;

  return {
    id: Number(payload.sub),
    username: String(payload.username ?? ""),
    role: String(payload.role ?? "admin"),
  };
}

/** beforeHandle untuk membatasi akses hanya pada pengguna terautentikasi. */
export function requireAuth({ user, set }: { user: AuthUser | null; set: { status: number } }) {
  if (!user) {
    set.status = 401;
    return { error: true, message: "Unauthorized" };
  }
}

/**
 * Scaffold untuk route terproteksi:
 * tambahkan derive user + guard lalu chain handler di dalamnya.
 */
export function protectedScope(app: Elysia): Elysia {
  return app
    .use(jwtPlugin)
    .derive(async ({ jwt, headers }) => ({
      user: await extractUser(jwt as never, headers as never),
    }))
    .onBeforeHandle(requireAuth);
}
