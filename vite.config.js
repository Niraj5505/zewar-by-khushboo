import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function apiDevPlugin() {
  return {
    name: 'api-dev-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        try {
          const urlPath = req.url.split('?')[0].replace(/^\/api\//, '');
          const absolutePath = path.resolve(__dirname, 'api', `${urlPath}.js`);

          if (fs.existsSync(absolutePath)) {
            const fileUrl = pathToFileURL(absolutePath).href;
            const handlerModule = await import(`${fileUrl}?t=${Date.now()}`);
            if (handlerModule && typeof handlerModule.default === 'function') {
              await handlerModule.default(req, res);
            } else {
              next();
            }
          } else {
            next();
          }
        } catch (err) {
          console.error('API Dev Middleware Error:', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Populate process.env for backend API serverless functions in dev mode
  Object.assign(process.env, env);

  return {
    plugins: [react(), apiDevPlugin()],
    base: '/',
    server: {
      port: 5173,
      host: true,
    },
  };
});
