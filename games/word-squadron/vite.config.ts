import { defineConfig } from 'vite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Windows에서 node_modules/.vite 캐시 EPERM이 나서 캐시를 임시 폴더로 옮깁니다.
export default defineConfig({
  base: './',
  cacheDir: join(tmpdir(), 'word-squadron-vite'),
  server: { port: 5182, fs: { allow: ['..'] } },
  build: { outDir: '../../public/word-squadron', emptyOutDir: true, assetsInlineLimit: 0, modulePreload: false },
});
