import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Claude artifact: semua kod digabung dalam satu dist/index.html.
// Tidak dikecilkan supaya kod masih mudah dibaca dan diubah oleh Claude.
export default defineConfig({
  plugins: [viteSingleFile()],
  build: { target: 'es2022', cssTarget: 'esnext', minify: false, cssMinify: false },
});
