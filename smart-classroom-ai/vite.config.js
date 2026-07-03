import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// Custom plugin to enhance HTML for Electron compatibility
const electronHtmlPlugin = {
  name: 'electron-html-plugin',
  apply: 'build',
  closeBundle() {
    const indexPath = path.join(__dirname, 'dist', 'index.html')
    if (fs.existsSync(indexPath)) {
      let html = fs.readFileSync(indexPath, 'utf-8')
      
      // Remove ALL crossorigin attributes
      html = html.replace(/\s+crossorigin([^>]*)?/g, '$1')
      
      const titleMatch = html.match(/<title>([^<]*)<\/title>/)
      const title = titleMatch ? titleMatch[1] : 'AI Smart Classroom'
      
      const metaViewportMatch = html.match(/<meta name="viewport"[^>]*>/)
      const metaViewport = metaViewportMatch ? metaViewportMatch[0] : '<meta name="viewport" content="width=device-width, initial-scale=1.0" />'
      
      // Extract CSS link
      const cssMatch = html.match(/<link rel="stylesheet"[^>]*href="[^"]*"[^>]*>/)
      const cssLink = cssMatch ? cssMatch[0] : ''
      
      // Dynamically find the actual index JS bundle (hash changes each build)
      const assetsDir = path.join(__dirname, 'dist', 'assets')
      const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : []
      const indexJsFile = assetFiles.find(f => f.startsWith('index-') && f.endsWith('.js') && !f.includes('.es-'))
      const indexJsPath = indexJsFile ? `./assets/${indexJsFile}` : null
      
      if (!indexJsPath) {
        console.error('[VITE] ERROR: Could not find index-*.js bundle in dist/assets/')
        return
      }
      
      console.log(`[VITE] Using JS bundle: ${indexJsFile}`)
      
      // Build clean HTML with dynamically resolved bundle path
      html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="./vite.svg" />
    ${metaViewport}
    <title>${title}</title>
    <script>
      window.__moduleDebug = {
        htmlLoaded: new Date(),
        handlersInstalled: false,
        moduleLoaded: false,
        moduleFailed: false,
        errorMessage: null,
        importErrors: []
      };
      window.appLogs = [];
      const originalLog = console.log;
      const originalError = console.error;
      console.log = function(...args) {
        window.appLogs.push({ type: 'log', args, time: new Date() });
        originalLog.apply(console, args);
      };
      console.error = function(...args) {
        window.appLogs.push({ type: 'error', args, time: new Date() });
        originalError.apply(console, args);
      };
      window.addEventListener('error', (event) => {
        console.error('[GLOBAL-ERROR]', event.message, event.filename, event.lineno);
        window.__moduleDebug.moduleFailed = true;
        window.__moduleDebug.errorMessage = event.message;
      }, true);
      window.addEventListener('unhandledrejection', (event) => {
        console.error('[UNHANDLED-REJECTION]', event.reason);
        window.__moduleDebug.moduleFailed = true;
        window.__moduleDebug.errorMessage = String(event.reason);
      });
      window.__moduleDebug.handlersInstalled = true;
      console.log('[HTML] Error handlers installed');
    </script>
    ${cssLink}
  </head>
  <body>
    <div id="root"></div>
    <script type="module">
      console.log('[MODULE-START] Main module starting');
      window.__moduleDebug.moduleLoadStarted = new Date();
      try {
        import('${indexJsPath}').then(() => {
          console.log('[MODULE-SUCCESS] App module imported successfully');
          window.__moduleDebug.moduleLoaded = true;
          window.__moduleDebug.moduleLoadEnded = new Date();
        }).catch(err => {
          console.error('[MODULE-IMPORT-ERROR]', err.message);
          window.__moduleDebug.moduleFailed = true;
          window.__moduleDebug.errorMessage = err.message;
          window.__moduleDebug.moduleLoadEnded = new Date();
        });
      } catch (err) {
        console.error('[MODULE-CATCH-ERROR]', err.message);
        window.__moduleDebug.moduleFailed = true;
        window.__moduleDebug.errorMessage = err.message;
        window.__moduleDebug.moduleLoadEnded = new Date();
      }
    </script>
    <script>
      setTimeout(() => {
        console.log('[HTML-DEBUG]', JSON.stringify(window.__moduleDebug, null, 2));
        if (window.appLogs && window.appLogs.length > 0) {
          console.log('[HTML-CHECK] App logs found:', window.appLogs.length, 'entries');
        } else {
          console.error('[HTML-CHECK] No app logs detected after 1.5s');
        }
      }, 1500);
    </script>
  </body>
</html>`
      
      fs.writeFileSync(indexPath, html, 'utf-8')
      console.log('[VITE] Enhanced HTML for Electron compatibility')
    }
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), electronHtmlPlugin],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'esnext',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
      },
    },
    rollupOptions: {
      output: {
        manualChunks: {
          'ai-models': ['face-api.js', '@tensorflow/tfjs', '@mediapipe/tasks-vision'],
          'react-vendor': ['react', 'react-dom'],
          'recharts': ['recharts'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
  server: {
    port: 5173,
    strictPort: false,
    hmr: {
      protocol: 'http',
      host: 'localhost',
      port: 5173,
    },
    watch: {
      // Ignore certain files to prevent unnecessary reloads
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**', '**/dist-electron/**'],
    },
  },
  preview: {
    port: 5173,
  },
  optimizeDeps: {
    include: ['face-api.js', '@tensorflow/tfjs', '@mediapipe/tasks-vision', 'react', 'react-dom', 'recharts'],
  },
})