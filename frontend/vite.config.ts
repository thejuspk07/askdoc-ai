import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const apiUrl = process.env.VITE_API_URL ?? loadEnv(mode, __dirname, 'VITE_').VITE_API_URL ?? '';
  return {
    plugins: [
      // Serve raw single-file index.html without Vite rewriting importmap bare specifiers
      // so the standalone index.html works identically in Vite dev, Vite build, and python -m http.server.
      {
        name: 'serve-standalone-index-html',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '/').split('?')[0];
            if (urlPath === '/' || urlPath === '/index.html') {
              const htmlPath = path.resolve(__dirname, 'index.html');
              const html = fs.readFileSync(htmlPath, 'utf-8');
              res.statusCode = 200;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              res.end(html);
              return;
            }
            next();
          });
        },
        resolveId(id) {
          if (id === 'three' || id.startsWith('three/') || /^https?:\/\//.test(id)) {
            return {id, external: true};
          }
          return null;
        },
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const srcHtml = path.resolve(__dirname, 'index.html');
          if (fs.existsSync(distDir) && fs.existsSync(srcHtml)) {
            fs.copyFileSync(srcHtml, path.join(distDir, 'index.html'));
            fs.writeFileSync(path.join(distDir, 'config.js'), 'window.ASKDOC_CONFIG = ' + JSON.stringify({apiUrl}) + ';\n');
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        external: ['three', /^three\/.*/, /^https?:\/\/.*/],
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

