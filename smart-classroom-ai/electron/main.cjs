const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const { spawn } = require('child_process');

// ── Auto-start Flask voice server ──────────────────────────────────────────
let flaskProcess = null;

const startFlaskServer = () => {
  // Find Python in the project .venv or system Python
  const projectRoot = path.join(__dirname, '../..');
  const venvPython = path.join(projectRoot, '.venv', 'Scripts', 'python.exe');
  const pythonCmd = fs.existsSync(venvPython) ? venvPython : 'python';
  const serverScript = path.join(projectRoot, 'voice_server.py');

  if (!fs.existsSync(serverScript)) {
    console.warn('[FLASK] voice_server.py not found at:', serverScript);
    return;
  }

  console.log('[FLASK] Starting voice_server.py with:', pythonCmd);
  flaskProcess = spawn(pythonCmd, [serverScript], {
    cwd: projectRoot,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  flaskProcess.stdout.on('data', (d) => console.log('[FLASK]', d.toString().trim()));
  flaskProcess.stderr.on('data', (d) => console.log('[FLASK]', d.toString().trim()));
  flaskProcess.on('exit', (code) => console.log('[FLASK] Process exited with code', code));
};

const stopFlaskServer = () => {
  if (flaskProcess) {
    console.log('[FLASK] Stopping voice_server.py...');
    flaskProcess.kill('SIGTERM');
    flaskProcess = null;
  }
};
// ────────────────────────────────────────────────────────────────────────────

// Start dev server
const startDevServer = () => {
  return new Promise((resolve) => {
    const PORT = 5174;
    const DIST_DIR = path.join(__dirname, '../dist');
    
    const server = http.createServer((req, res) => {
      // Add CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
      
      if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }
      
      let pathname = req.url === '/' ? '/index.html' : req.url;
      let filePath = path.join(DIST_DIR, pathname);
      
      if (!filePath.startsWith(DIST_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      
      fs.readFile(filePath, (err, data) => {
        if (err) {
          const indexPath = path.join(filePath, 'index.html');
          fs.readFile(indexPath, (err2, data2) => {
            if (err2) {
              res.writeHead(404);
              res.end('Not Found');
              return;
            }
            const ext = path.extname(indexPath).toLowerCase();
            const types = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'};
            res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
            res.end(data2);
          });
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const types = {'.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf'};
        res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });
    
    server.on('listening', () => {
      const actualPort = server.address().port;
      console.log(`[DEV-SERVER] Started on http://localhost:${actualPort}`);
      resolve(actualPort);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.warn(`[DEV-SERVER] Port ${PORT} already in use, trying to find another free port...`);
        server.listen(0);
      } else {
        console.error('[DEV-SERVER] Server error:', err);
      }
    });

    server.listen(PORT);
  });
};

// Always use production build (dist folder)
const isDev = false;

// Disable GPU to prevent black screen rendering issues and WebGL context loss
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-gpu-compositing');

let mainWindow;

const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true, // Enabled for security - HTTP protocol doesn't have CORS restrictions
      preload: path.join(__dirname, 'preload.cjs'),
      // Allow styles and scripts for development
      webSecurity: process.env.NODE_ENV === 'production' ? true : false,
    },
  });

  const distPath = path.join(__dirname, '../dist/index.html');
  // Use localhost HTTP server instead of file:// for proper module loading
  const startUrl = `http://localhost:${devServerPort}`;

  console.log('Loading URL:', startUrl);
  console.log('Dist Path:', distPath);
  console.log('File exists:', fs.existsSync(distPath));
  console.log('Dir contents:', fs.readdirSync(path.dirname(distPath)));


  mainWindow.loadURL(startUrl);

  // Log when page is ready
  mainWindow.webContents.on('did-finish-load', () => {
    console.log('✅ Page loaded successfully');
    
    mainWindow.webContents.send('page-loaded');
  });

  // Capture native console output - parameters are: (level_obj, numeric_level, message, source)
  mainWindow.webContents.on('console-message', (levelObj, numericLevel, message, sourceId) => {
    // numericLevel: 0=verbose, 1=info, 2=warning, 3=error
    const levelNames = { '0': 'VERBOSE', '1': 'INFO', '2': 'WARNING', '3': 'ERROR' };
    const levelStr = levelNames[String(numericLevel)] || `LEVEL_${numericLevel}`;
    console.log(`[RENDERER] [${levelStr}] ${message}`);
  });

  mainWindow.webContents.on('render-process-gone', (event, details) => {
    console.error('Render process gone:', details);
  });

  // Open DevTools for debugging
  mainWindow.webContents.openDevTools();

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
};

let devServerPort = null;

app.on('ready', async () => {
  startFlaskServer();
  devServerPort = await startDevServer();
  createWindow();
});

app.on('window-all-closed', () => {
  stopFlaskServer();
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

ipcMain.on('console-log', (event, { level, message }) => {
  console.log(`[RENDERER] [${level.toUpperCase()}] ${message}`);
});

// IPC Handlers for file operations
ipcMain.handle('save-file', async (event, { content, filename, format }) => {
  try {
    const downloadsPath = path.join(os.homedir(), 'Downloads');
    const timestamp = new Date().toISOString().split('T')[0];
    const finalFilename = `${timestamp}-${filename}.${format}`;
    const filepath = path.join(downloadsPath, finalFilename);

    // Create directory if it doesn't exist
    if (!fs.existsSync(downloadsPath)) {
      fs.mkdirSync(downloadsPath, { recursive: true });
    }

    if (format === 'pdf') {
      fs.writeFileSync(filepath, Buffer.from(content, 'base64'));
    } else {
      fs.writeFileSync(filepath, content, 'utf8');
    }

    console.log('File saved:', filepath);
    return { success: true, path: filepath, filename: finalFilename };
  } catch (error) {
    console.error('Save file error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('show-save-dialog', async (event, options) => {
  try {
    const result = await dialog.showSaveDialog(mainWindow, options);
    return result;
  } catch (error) {
    console.error('Save dialog error:', error);
    return { cancelled: true, error: error.message };
  }
});

ipcMain.handle('get-app-version', () => {
  const version = app.getVersion();
  console.log('App version:', version);
  return version;
});

ipcMain.handle('get-system-info', () => {
  const info = {
    platform: process.platform,
    arch: process.arch,
    homeDir: os.homedir(),
    tmpDir: os.tmpdir(),
  };
  console.log('System info:', info);
  return info;
});

// ============================================
// Additional IPC Handlers for ElectronBridge
// ============================================

ipcMain.handle('get-memory-usage', () => {
  const memory = process.memoryUsage();
  console.log('Memory usage:', memory);
  return {
    heapUsed: Math.round(memory.heapUsed / 1024 / 1024),
    heapTotal: Math.round(memory.heapTotal / 1024 / 1024),
    external: Math.round(memory.external / 1024 / 1024),
    rss: Math.round(memory.rss / 1024 / 1024),
  };
});

ipcMain.handle('save-pdf', async (event, { content, filename }) => {
  try {
    const downloadsPath = path.join(os.homedir(), 'Downloads');
    const finalFilename = filename || `report-${Date.now()}.pdf`;
    const filepath = path.join(downloadsPath, finalFilename);

    if (!fs.existsSync(downloadsPath)) {
      fs.mkdirSync(downloadsPath, { recursive: true });
    }

    fs.writeFileSync(filepath, Buffer.from(content, 'base64'));
    console.log('PDF saved:', filepath);
    return { success: true, path: filepath, filename: finalFilename };
  } catch (error) {
    console.error('Save PDF error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('save-csv', async (event, { content, filename }) => {
  try {
    const downloadsPath = path.join(os.homedir(), 'Downloads');
    const finalFilename = filename || `data-${Date.now()}.csv`;
    const filepath = path.join(downloadsPath, finalFilename);

    if (!fs.existsSync(downloadsPath)) {
      fs.mkdirSync(downloadsPath, { recursive: true });
    }

    fs.writeFileSync(filepath, content, 'utf8');
    console.log('CSV saved:', filepath);
    return { success: true, path: filepath, filename: finalFilename };
  } catch (error) {
    console.error('Save CSV error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('save-json', async (event, { data, filename }) => {
  try {
    const downloadsPath = path.join(os.homedir(), 'Downloads');
    const finalFilename = filename || `data-${Date.now()}.json`;
    const filepath = path.join(downloadsPath, finalFilename);

    if (!fs.existsSync(downloadsPath)) {
      fs.mkdirSync(downloadsPath, { recursive: true });
    }

    fs.writeFileSync(filepath, JSON.stringify(data, null, 2), 'utf8');
    console.log('JSON saved:', filepath);
    return { success: true, path: filepath, filename: finalFilename };
  } catch (error) {
    console.error('Save JSON error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('read-file', async (event, { filepath }) => {
  try {
    const content = fs.readFileSync(filepath, 'utf8');
    console.log('File read:', filepath);
    return { success: true, content };
  } catch (error) {
    console.error('Read file error:', error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle('show-open-dialog', async (event, options) => {
  try {
    const result = await dialog.showOpenDialog(mainWindow, options);
    return result;
  } catch (error) {
    console.error('Open dialog error:', error);
    return { cancelled: true, error: error.message };
  }
});

ipcMain.handle('get-app-path', () => {
  const appPath = app.getAppPath();
  console.log('App path:', appPath);
  return appPath;
});

ipcMain.handle('create-session-dir', async (event, { sessionName }) => {
  try {
    const sessionsPath = path.join(os.homedir(), 'Documents', 'SmartClassroom', 'Sessions');
    const sessionPath = path.join(sessionsPath, sessionName);

    if (!fs.existsSync(sessionPath)) {
      fs.mkdirSync(sessionPath, { recursive: true });
    }

    console.log('Session directory created:', sessionPath);
    return { success: true, path: sessionPath };
  } catch (error) {
    console.error('Create session dir error:', error);
    return { success: false, error: error.message };
  }
});

// Menu
const createMenu = () => {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Exit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => app.quit(),
        },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { label: 'Undo', accelerator: 'CmdOrCtrl+Z', selector: 'undo:' },
        { label: 'Redo', accelerator: 'Shift+CmdOrCtrl+Z', selector: 'redo:' },
        { type: 'separator' },
        { label: 'Cut', accelerator: 'CmdOrCtrl+X', selector: 'cut:' },
        { label: 'Copy', accelerator: 'CmdOrCtrl+C', selector: 'copy:' },
        { label: 'Paste', accelerator: 'CmdOrCtrl+V', selector: 'paste:' },
      ],
    },
    {
      label: 'View',
      submenu: [
        {
          label: 'Reload',
          accelerator: 'CmdOrCtrl+R',
          click: () => mainWindow.webContents.reload(),
        },
        {
          label: 'Toggle DevTools',
          accelerator: 'CmdOrCtrl+Shift+I',
          click: () => mainWindow.webContents.toggleDevTools(),
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
};

app.on('ready', createMenu);
