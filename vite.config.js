import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

function apiDevPlugin() {
  return {
    name: 'api-dev-middleware',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url.startsWith('/api/')) {
          return next();
        }

        try {
          const handlerModule = await import(`./api/index.js?t=${Date.now()}`);
          if (handlerModule && typeof handlerModule.default === 'function') {
            await handlerModule.default(req, res);
          } else {
            next();
          }
        } catch (err) {
          console.error('API Dev Middleware Error:', err);
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Internal API Server Error', details: err.message }));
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
