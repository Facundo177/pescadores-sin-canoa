import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, 'data');

/**
 * Plugin liviano para exponer los catálogos de /data/ tanto en desarrollo
 * (vite dev) como en compilación (vite build).
 */
function servirDataCompartida() {
  return {
    name: 'servir-data-compartida',
    configureServer(server) {
      server.middlewares.use('/data', (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0].replace(/^\/+/, '');
        const filePath = path.resolve(dataDir, cleanUrl);
        if (!filePath.startsWith(dataDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          return next();
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        fs.createReadStream(filePath).pipe(res);
      });
    },
    writeBundle(options) {
      const outDir = options.dir || path.resolve(__dirname, 'dist');
      const targetDir = path.join(outDir, 'data');
      fs.mkdirSync(targetDir, { recursive: true });
      for (const nombreArchivo of ['niveles.json', 'palabras-imagenes.json']) {
        const srcFile = path.join(dataDir, nombreArchivo);
        if (!fs.existsSync(srcFile)) {
          throw new Error(`Falta el archivo de datos requerido: ${srcFile}`);
        }
        fs.copyFileSync(srcFile, path.join(targetDir, nombreArchivo));
      }

      const assetsSrc = path.resolve(__dirname, 'web', 'assets');
      const assetsDest = path.join(outDir, 'assets');
      if (fs.existsSync(assetsSrc)) {
        fs.cpSync(assetsSrc, assetsDest, { recursive: true });
      }
    }
  };
}

export default defineConfig({
  root: 'web',
  envDir: '..',
  publicDir: false,
  plugins: [react(), servirDataCompartida()],
  server: {
    fs: {
      allow: ['..']
    }
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true
  },
  test: {
    root: '.',
    include: ['tests/**/*.test.js']
  }
});
