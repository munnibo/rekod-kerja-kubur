# SisKubur, versi Cloudflare (branch `cloudflare`)

App pengurusan servis penyelenggaraan kubur. Pengguna bercakap Bahasa Melayu santai; balas dengan ayat mudah.
Branch `main` ialah versi lama yang berjalan sebagai Claude artifact `f3dcb3e6-3d12-4597-985c-bb846621ad33`.
**Jangan publish kod branch ini ke artifact itu**: ia perlukan server Cloudflare.

## Cara buat perubahan

1. Ubah `index.html`, `src/` atau `worker/`. Jangan ubah `dist/`.
2. `npm run build`, `npm test`, dan uji dalam pelayar melalui `npm run dev` (rekod olok-olok).
3. Push ke `cloudflare`. Setelah repo disambungkan, Cloudflare deploy sendiri.

## Peraturan

- `worker/auth.js` mesti menolak semua permintaan jika `APP_PASSWORD` tidak disediakan. Jangan longgarkan.
- Jangan masukkan rekod client, sandaran atau kunci ke dalam repo.
- Simpanan guna semakan versi (409 `conflict`) supaya bayaran tidak tertindih. Kekalkan.
- Jika bentuk data berubah, rekod dan sandaran lama mesti masih boleh dibuka.
- Design: hijau `#0f5132`, kuning `#ffd24a`, tulisan jelas, butang sekurang-kurangnya 44px, telefon dahulu.
