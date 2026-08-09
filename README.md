# BMW Sigli — Backend

Backend API untuk aplikasi menu kafe **BMW Sigli**, dibangun dengan **Bun + Elysia + bun:sqlite**.

## 🛠 Tech Stack

- [Bun](https://bun.sh) (runtime + SQLite native)
- [Elysia](https://elysiajs.com) (framework web)
- bun:sqlite (database lokal)
- `@elysiajs/jwt` — autentikasi JWT
- `bcryptjs` — hashing password
- `@elysiajs/static` — penyajian file upload
- `@elysiajs/cors` — CORS

## ✨ Fitur

- Login admin (JWT, 7 hari)
- `GET/PATCH /api/auth/me` — profil & ganti password
- CRUD kategori
- CRUD menu + add-ons (nested)
- Filter menu: `category`, `bestseller`, `search`
- Upload gambar menu (`multipart/form-data`)
- Validasi input (Elysia `t` schema)
- Error handling terpusat (400/401/404/409/500)

## 📁 Struktur

```
backend/
├── data/                  # database SQLite (bmw-sigli.db, otomatis dibuat)
├── uploads/               # hasil upload gambar (otomatis dibuat)
└── src/
    ├── index.ts           # entry: CORS, static, routes, onError
    ├── db.ts              # koneksi & skema (migrate)
    ├── seed.ts            # seed admin + data dummy
    ├── lib/auth.ts        # JWT plugin + guard (protectedScope)
    └── routes/
        ├── auth.ts        # login, me, update profil
        ├── categories.ts  # CRUD kategori
        ├── menus.ts       # CRUD menu + add-ons
        └── upload.ts      # upload gambar
```

## 🚀 Menjalankan

```bash
cd backend
bun install
bun run seed      # buat admin & data dummy (sekali saja)
bun run dev       # server di http://localhost:3000
```

Script:

| Script | Fungsi |
| --- | --- |
| `dev` | Jalankan server dengan `--hot` (auto-reload) |
| `start` | Jalankan server untuk produksi |
| `seed` | Isi admin default + data dummy |

## 🔑 Akun Default (dari seed)

| Username | Password |
| --- | --- |
| `admin` | `admin123` |

Dapat diubah saat seed lewat env `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

## ⚙️ Environment Variables

| Variabel | Default | Keterangan |
| --- | --- | --- |
| `PORT` | `3000` | Port server |
| `JWT_SECRET` | *(dev only)* | Secret JWT. **Wajib diganti** untuk produksi |
| `CORS_ORIGIN` | `true` (allow all) | Daftar origin dipisah koma, mis. `http://localhost:5173` |
| `ADMIN_USERNAME` | `admin` | Username admin saat seed |
| `ADMIN_PASSWORD` | `admin123` | Password admin saat seed |

## 🗄 Skema Database

```sql
users(id, username UNIQUE, password_hash, name, role, created_at)
categories(id, name UNIQUE, created_at)
menus(id, name, description, price, category_id FK→categories, image, alt, best_seller, is_active, created_at)
menu_addons(id, menu_id FK→menus ON DELETE CASCADE, name, price)
```

- `menus.category_id` → `ON DELETE RESTRICT` (kategori berisi menu tidak bisa dihapus)
- `menu_addons.menu_id` → `ON DELETE CASCADE` (add-on ikut terhapus saat menu dihapus)

## 📡 Endpoint API

Semua endpoint diawali `/api`.

### Auth
| Method | Endpoint | Auth | Deskripsi |
| --- | --- | --- | --- |
| POST | `/auth/login` | - | Login → `{ token, user }` |
| GET | `/auth/me` | ✅ | Profil user saat ini |
| PATCH | `/auth/me` | ✅ | Update `name`, `username`; ganti password (`current_password` + `new_password`) |

### Kategori
| Method | Endpoint | Auth | Deskripsi |
| --- | --- | --- | --- |
| GET | `/categories` | - | Daftar kategori + jumlah menu |
| GET | `/categories/:id` | - | Detail kategori |
| POST | `/categories` | ✅ | Tambah kategori |
| PATCH | `/categories/:id` | ✅ | Update kategori |
| DELETE | `/categories/:id` | ✅ | Hapus (409 bila masih ada menu) |

### Menu
| Method | Endpoint | Auth | Deskripsi |
| --- | --- | --- | --- |
| GET | `/menus` | - | List menu aktif. Query: `category`, `bestseller=true`, `search` |
| GET | `/menus/:id` | - | Detail menu + add-ons |
| POST | `/menus` | ✅ | Tambah menu (termasuk array `addons`) |
| PATCH | `/menus/:id` | ✅ | Update menu & add-ons |
| DELETE | `/menus/:id` | ✅ | Hapus menu |

### Upload
| Method | Endpoint | Auth | Deskripsi |
| --- | --- | --- | --- |
| POST | `/upload` | ✅ | Upload gambar (`multipart/form-data`, field `file`). JPG/PNG/WebP/GIF, maks 5MB → `{ url: "/uploads/..." }` |

### Lainnya
| Method | Endpoint | Deskripsi |
| --- | --- | --- |
| GET | `/` | Info API (daftar endpoint) |
| GET | `/api/health` | Health check |
| GET | `/uploads/*` | File gambar statis |

## 🔐 Autentikasi

Guard dipakai pada route yang butuh login. Kirim token:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'

# Pakai token:
curl http://localhost:3000/api/categories \
  -H "Authorization: Bearer <token>"
```

> `POST /api/auth/register` sengaja **dinonaktifkan**. Admin dibuat via `bun run seed` atau langsung ke database.

## 🧪 Contoh

```bash
# Tambah menu dengan add-on
curl -X POST http://localhost:3000/api/menus \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sate Ayam",
    "description": "Sate ayam bumbu kacang",
    "price": 20000,
    "category_id": 1,
    "best_seller": true,
    "addons": [ { "name": "Lontong", "price": 3000 } ]
  }'

# Upload gambar
curl -X POST http://localhost:3000/api/upload \
  -H "Authorization: Bearer <token>" \
  -F "file=@menu.jpg"
```

---

Frontend ada di folder `../frontend` — lihat `frontend/README.md`.
