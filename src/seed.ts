import { migrate, db } from "./db";
import bcrypt from "bcryptjs";

migrate();

const adminExists = db
  .query("SELECT id FROM users WHERE username = ?")
  .get(process.env.ADMIN_USERNAME || "admin");

if (!adminExists) {
  const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD || "admin123", 10);
  db.query(
    "INSERT INTO users (username, password_hash, name, role) VALUES (?, ?, ?, ?)"
  ).run(
    process.env.ADMIN_USERNAME || "admin",
    hash,
    "Admin BMW Sigli",
    "admin"
  );
  console.log("Admin user dibuat:", process.env.ADMIN_USERNAME || "admin");
} else {
  console.log("Admin user sudah ada, dilewati.");
}

const categoryCount = (
  db.query("SELECT COUNT(*) AS c FROM categories").get() as { c: number }
).c;

if (categoryCount === 0) {
  const insertCat = db.prepare("INSERT INTO categories (name) VALUES (?)");
  const insertMenu = db.prepare(`
    INSERT INTO menus (name, description, price, category_id, image, alt, best_seller, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertAddon = db.prepare(
    "INSERT INTO menu_addons (menu_id, name, price) VALUES (?, ?, ?)"
  );

  const makananId = Number(insertCat.run("Makanan Utama").lastInsertRowid);
  const minumanId = Number(insertCat.run("Minuman").lastInsertRowid);
  const camilanId = Number(insertCat.run("Camilan").lastInsertRowid);

  const imgAyam =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuD1cMp7aqgypIJ0fRqpk14fuE5N4JLgZ_Q0V3tGilSnA6PCEKJL5Ku8QtHmCBSGkwH2nbxwNTux8ODm60pqWw5uCOeC3HM85PEpeHyjeU6NussVkGpd7I0t2NFZ9WUqikmz_9eD5VtIRlOU5F043Zl6K9mlJoGDgJNq3vfmYYKD0aE5FYBFlF575_K6ULfC0A6Eja4ab3biiS-NKvyA-tmjwcR--dDsNyTlt8OvwkYuTVxbrUlcJbQC";
  const imgRendang =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuBsgKFitLpofpyxxiuu-aNOhhQOTWlIXNQXu-1mmWgmb3CB-oOvMk6RH3YxlJ9vmPDFdU5OolDk8hHvLoqpDzq4CdR_-E__SVKK1KGviSldpe7KlQ44K8j36VQ0gB9wcMvZi4B4deeIvQBL0dffevhYhHr_LlCKYOyFaTGnatvd_Mf_GRyZwDLT0z9WJ0WvKF2InCMqJW8wDIA8xbGYLIOGkrZbZDpb7nG8GKaj-iRmjPhcSYiythxU";
  const imgKopi =
    "https://lh3.googleusercontent.com/aida-public/AB6AXuD4XzEovXFPYqC3RKZh73ytD7sfQlvWsMM2ujp6gWKQcMjmsUGMPDXLxjlV57O03YDPuXC6AHyV0RRcucjHhD8QGZvZUO4I0Oj9O1L98X4kSXQwozSeDQHeQxGtRVmtrdWJKZovEZAT50OlfDgD9jwg3sP4usetVUI1CaO3I7WDIX4l6Ba0BUvzFsanxKZ1DnJdCC-61lyYnphdgofsv3Rws0H9nIlQeTy3b0ebAj3XbsbG9nKkvFQi";

  const ayamId = Number(
    insertMenu.run(
      "Ayam Goreng Spesial",
      "Ayam goreng bumbu rempah tradisional yang gurih dan renyah.",
      15000,
      makananId,
      imgAyam,
      "Ayam goreng bumbu rempah di atas piring keramik",
      1,
      1
    ).lastInsertRowid
  );
  insertAddon.run(ayamId, "Tambah Telur", 5000);

  insertMenu.run(
    "Nasi Campur Artisan",
    "A curated selection of local flavors served with aromatic jasmine rice.",
    45000,
    makananId,
    imgRendang,
    "Nasi campur dengan rendang daging sapi",
    0,
    1
  );

  insertMenu.run(
    "Es Kopi Susu Gula Aren",
    "Signature iced coffee with traditional palm sugar.",
    28000,
    minumanId,
    imgKopi,
    "Es kopi susu gula aren dalam gelas tinggi",
    1,
    1
  );

  insertMenu.run(
    "Pisang Goreng Madu",
    "Pisang goreng renyah disiram madu dan taburan wijen.",
    12000,
    camilanId,
    imgAyam,
    "Pisang goreng dengan siraman madu",
    0,
    1
  );

  insertMenu.run(
    "Kopi Aceh Gayo",
    "Kopi hitam robusta Gayo yang pekat dan harum.",
    18000,
    minumanId,
    imgKopi,
    "Kopi hitam dalam cangkir",
    0,
    1
  );

  console.log("Data dummy (kategori + menu) berhasil di-seed.");
} else {
  console.log("Kategori sudah ada, seed menu dilewati.");
}

const reviewCount = (
  db.query("SELECT COUNT(*) AS c FROM reviews").get() as { c: number }
).c;

if (reviewCount === 0) {
  const insertReview = db.prepare(
    "INSERT INTO reviews (author, author_photo, rating, text, time) VALUES (?, ?, ?, ?, ?)"
  );
  const sampleReviews = [
    {
      author: "Aulia",
      rating: 5,
      text: "Kopi susu gula arennya mantap, tempatnya nyaman banget buat nongkrong.",
      time: "2 minggu lalu",
    },
    {
      author: "Rahmat",
      rating: 5,
      text: "Ayam gorengnya renyah dan gurih, pelayanannya ramah sekali.",
      time: "1 bulan lalu",
    },
    {
      author: "Cut Nanda",
      rating: 4,
      text: "Suasananya cozy, cocok buat kerja sambil ngopi di sore hari.",
      time: "1 bulan lalu",
    },
    {
      author: "Teuku",
      rating: 5,
      text: "Best seller ayam goreng spesial wajib dicoba kalau ke sini!",
      time: "2 bulan lalu",
    },
    {
      author: "Zulfa",
      rating: 5,
      text: "Es kopi susunya juara, harganya juga bersahabat di kantong.",
      time: "3 bulan lalu",
    },
    {
      author: "Muhammad",
      rating: 4,
      text: "Tempat nongkrong favorit di Sigli, ada wifi dan colokan juga.",
      time: "3 bulan lalu",
    },
  ];
  for (const r of sampleReviews) {
    insertReview.run(r.author, "", r.rating, r.text, r.time);
  }
  console.log(`Seed ${sampleReviews.length} testimoni pelanggan.`);
} else {
  console.log("Testimoni sudah ada, seed dilewati.");
}

console.log("Seed selesai.");
