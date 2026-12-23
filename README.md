# SisKubur (versi Cloudflare)

> Dihentikan sebelum siap. App yang digunakan ialah versi Claude di branch `main`.

Branch `cloudflare`. Versi Claude yang asal kekal di branch `main`.

| Bahagian | Di mana |
|---|---|
| App | `index.html`, `src/` (Vite) |
| Server | `worker/` (Cloudflare Workers) |
| Rekod | D1, binding `DB` |
| Gambar | Workers KV, binding `GAMBAR` (tidak perlu R2 atau kad) |
| Login | Satu kata laluan, Secret `APP_PASSWORD` (sekurang-kurangnya 12 aksara) |

## Pasang di Cloudflare

1. Buka akaun di https://dash.cloudflare.com.
2. Workers & Pages > Create > sambungkan GitHub > pilih repo ini. Nama Worker: `rekod-kerja-kubur` (mesti sama dengan `name` dalam `wrangler.jsonc`).
   - Git branch: `cloudflare` (Cloudflare isi `main` secara automatik; tukar sebelum deploy,
     atau kemudian di Settings > Build > Branch control)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. Selepas deploy pertama, database dan simpanan gambar dicipta sendiri. App akan papar
   "Kata laluan app belum disediakan": ini betul, semua rekod terkunci sehingga langkah 4.
4. Dalam Worker > Settings > Variables and Secrets, tambah `APP_PASSWORD` (jenis Secret).
5. Buka app, log masuk, uji dengan rekod olok-olok, kemudian pulihkan sandaran di Tetapan.

Selepas itu setiap push ke branch `cloudflare` akan deploy sendiri.

## Di komputer

    npm install
    cp .dev.vars.example .dev.vars
    npm run dev      # http://localhost:8787, rekod ujian sahaja
    npm test

`.dev.vars` mengandungi kata laluan ujian untuk localhost sahaja.
