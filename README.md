# SisKubur (versi Cloudflare)

Branch `cloudflare`. Versi Claude yang asal kekal di branch `main`.

| Bahagian | Di mana |
|---|---|
| App | `index.html`, `src/` (Vite) |
| Server | `worker/` (Cloudflare Workers) |
| Rekod | D1, binding `DB` |
| Gambar | Workers KV, binding `GAMBAR` (tidak perlu R2 atau kad) |
| Login | Cloudflare Access |

## Pasang di Cloudflare

1. Buka akaun di https://dash.cloudflare.com.
2. Workers & Pages > Create > sambungkan GitHub > pilih repo ini. Nama Worker: `rekod-kerja-kubur` (mesti sama dengan `name` dalam `wrangler.jsonc`).
   - Git branch: `cloudflare` (Cloudflare isi `main` secara automatik; tukar sebelum deploy,
     atau kemudian di Settings > Build > Branch control)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
3. Selepas deploy pertama, database dan simpanan gambar dicipta sendiri. App akan papar
   "Log masuk belum disediakan": ini betul, semua rekod terkunci sehingga langkah 5.
4. Worker > tab Access > Protect this Worker behind Access > All traffic, dan benarkan hanya email yang dipilih.
5. Dalam Worker > Settings > Variables, isi dua nilai (jenis Text), kemudian deploy:
   - `TEAM_DOMAIN`: `https://NAMA-TEAM.cloudflareaccess.com`
   - `POLICY_AUD`: Application Audience (AUD) Tag daripada aplikasi Access
6. Buka app, log masuk, uji dengan rekod olok-olok, kemudian pulihkan sandaran di Tetapan.

Selepas itu setiap push ke branch `cloudflare` akan deploy sendiri.

## Di komputer

    npm install
    cp .dev.vars.example .dev.vars
    npm run dev      # http://localhost:8787, rekod ujian sahaja
    npm test

`.dev.vars` memintas login di localhost sahaja. Jangan masukkannya ke Cloudflare.
