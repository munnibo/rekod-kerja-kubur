# Rekod kerja kubur

App pengurusan servis penyelenggaraan kubur: client, kubur, jadual kerja, gambar dan bayaran.
Pengguna bercakap Bahasa Melayu santai; balas dalam bahasa yang sama, dengan ayat mudah.

App ini berjalan sebagai Claude artifact:

- Slug: `f3dcb3e6-3d12-4597-985c-bb846621ad33`
- Link: https://claude.ai/artifact/X7ZaqzCf6xPsTJMrGYiFnJ

## Cara buat perubahan

1. Ubah kod dalam repo ini: `index.html`, `src/style.css`, `src/main.js`. Jangan ubah `dist/`.
2. `npm install` (jika `node_modules` tiada), kemudian `npm run build`.
3. Uji perubahan dengan `npm run dev` atau Playwright, menggunakan rekod olok-olok.
4. Commit dan push ke `main`, tanpa pull request.
5. Kemas kini artifact di atas dengan `dist/index.html` sebagai `index.html`
   (alat `publish_files` pada server claude-artifacts, dengan `slug` dan `base_version`).

## Peraturan

- Jangan buat artifact baru. Database terikat pada artifact ini; artifact baru bermula kosong.
- Sebelum kemas kini, baca versi live. Jika ia mengandungi perubahan yang tiada dalam repo,
  masukkan perubahan itu ke dalam repo dahulu supaya tidak hilang.
- Database mengandungi rekod client sebenar. Jangan ubah atau padam rekod kecuali diminta,
  dan jangan masukkan nama, nombor telefon atau bayaran client ke dalam repo.
- Jika bentuk data berubah, rekod lama mesti masih boleh dibuka.

## Perkara teknikal

- JavaScript biasa, tanpa framework. Vite dan `vite-plugin-singlefile` menggabungkan semuanya
  dalam satu fail. Kod sengaja tidak dikecilkan supaya mudah dibaca.
- Koleksi database: `clients`, `graves`, `jobs`, `config` (dokumen `main`).
- `db`, `assets` (gambar) dan `downloads` (CSV) datang daripada `window.claude` dan hanya ada
  di dalam Claude. Dalam mod dev, `src/dev-claude.js` menggantikan `db` dengan localStorage;
  gambar dan muat turun tidak tersedia.
