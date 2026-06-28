# Electron Integration - Quick Reference

## File Locations

| File | Purpose |
|------|---------|
| `electron/main.js` | Main process, window creation, IPC handlers |
| `electron/preload.js` | Preload script, secure API exposure |
| `src/electron-bridge.js` | Bridge module for Electron/web compatibility |
| `src/hooks/useElectron.js` | React hooks for Electron features |
| `src/config/electron.config.js` | Electron configuration |
| `vite.config.js` | Updated Vite configuration |
| `package.json` | Updated with Electron dependencies |

## Command Reference

### Development
```bash
npm run dev              # Web dev server (port 5173)
npm run dev:electron    # Electron + Vite dev
./scripts/dev-electron.sh
./scripts/dev-electron.bat
```

### Building
```bash
npm run build           # React build only
npm run build:electron  # Full Electron build
npm run build:electron:win   # Windows
npm run build:electron:mac   # macOS
npm run build:electron:linux # Linux
```

### Utilities
```bash
npm run lint            # Check linting
npm run preview         # Preview build
./scripts/electron-build.sh check   # Check requirements
./scripts/electron-build.sh clean   # Clean builds
```

## React Hooks

### useAppVersion()
Get application version
```jsx
const { version, loading } = useAppVersion();
```

### useSystemInfo()
Get system information
```jsx
const { systemInfo, loading } = useSystemInfo();
// { platform, arch, cpus, totalMemory, freeMemory }
```

### useMemoryMonitoring()
Monitor memory usage
```jsx
const memory = useMemoryMonitoring();
// { heapUsed, heapTotal, external, rss }
```

### useMemoryWarning()
Listen to memory warnings (800MB)
```jsx
const warning = useMemoryWarning();
// { type: 'warning', message, data }
```

### useMemoryCritical()
Listen to critical memory alerts (1200MB)
```jsx
const critical = useMemoryCritical();
// { type: 'critical', message, data }
```

### useWindowControls()
Control window
```jsx
const { minimize, maximize, close } = useWindowControls();
minimize();
maximize();
close();
```

### useClipboard()
Clipboard operations
```jsx
const { copy } = useClipboard();
await copy("text to copy");
```

## Direct API Usage

```javascript
import { electronBridge } from './electron-bridge';

// Async operations
const version = await electronBridge.getAppVersion();
const sysInfo = await electronBridge.getSystemInfo();
const memory = await electronBridge.getMemoryUsage();
const result = await electronBridge.copyToClipboard(text);

// Sync operations
electronBridge.minimizeWindow();
electronBridge.maximizeWindow();
electronBridge.closeWindow();
electronBridge.forceGC();

// Event listeners
electronBridge.onMemoryWarning(data => console.log(data));
electronBridge.onMemoryCritical(data => console.log(data));
```

## Configuration

Location: `src/config/electron.config.js`

Key settings:
- `window` - Window size and properties
- `performance` - Memory limits, detection settings
- `features` - Feature flags
- `logging` - Log configuration

## Directory Structure

```
smart-classroom-ai/
├── electron/
│   ├── main.js              # Main process
│   └── preload.js           # Preload
├── src/
│   ├── electron-bridge.js   # Bridge
│   ├── hooks/
│   │   └── useElectron.js   # Hooks
│   ├── config/
│   │   └── electron.config.js # Config
│   ├── services/            # AI services (unchanged)
│   ├── App.jsx              # React app (unchanged)
│   └── ...
├── scripts/
│   ├── dev-electron.js
│   ├── dev-electron.bat
│   ├── dev-electron.sh
│   ├── build-windows.bat
│   ├── build.sh
│   ├── electron-build.ps1
│   └── electron-build.sh
├── public/
│   ├── models/              # AI models
│   └── icon.png             # App icon
├── vite.config.js           # Updated
└── package.json             # Updated
```

## Memory Management

Auto-triggers at:
- **800MB** - Warning (onMemoryWarning event)
- **1200MB** - Critical (onMemoryCritical event)

Manual control:
```javascript
electronBridge.forceGC(); // Force garbage collection
```

## Performance Settings

Adjust in `electron.config.js`:

```javascript
performance: {
  emotionHistoryMax: 100,    // Emotion entries
  headPoseDataMax: 50,       // Head pose frames
  eyeGazeDataMax: 50,        // Eye gaze frames
  behaviorEventsMax: 500,    // Event log entries
  detectionInterval: 400,    // Detection frequency (ms)
}
```

## Building for Distribution

### Windows
```bash
npm run build:electron:win
# Output: dist/Smart Classroom AI Setup 0.0.1.exe
```

### macOS
```bash
npm run build:electron:mac
# Output: dist/Smart Classroom AI-0.0.1.dmg
```

### Linux
```bash
npm run build:electron:linux
# Output: dist/Smart Classroom AI-0.0.1.AppImage
```

## Troubleshooting

| Issue | Solution |
|-------|----------|
| App won't start | Clear node_modules, run npm install |
| Port 5173 in use | Change port in vite.config.js |
| Memory leak | Check emotionHistoryMax, reduce detection |
| Build fails | Clear dist/ and dist-electron/ |
| Webcam not working | Check permissions, restart app |

## IPC Communication

Secure communication through preload script:

```javascript
// In main process (electron/main.js)
ipcMain.handle('my-event', (event, data) => {
  return { result: true };
});

// In renderer process (React)
const result = await electronBridge.api?.myEvent?.(data);
```

## Security Features

✓ Context isolation enabled
✓ Sandbox mode active
✓ No Node integration
✓ Secure IPC only
✓ Web security enabled
✓ No remote module

## Git Configuration

Add to `.gitignore`:
```
dist-electron
out
*.exe
*.app
*.dmg
*.AppImage
*.deb
```

## Environment Variables

Development:
```bash
NODE_ENV=development
VITE_DEV_SERVER_URL=http://localhost:5173
```

Production:
```bash
NODE_ENV=production
```

## Performance Targets

- CPU: 25-35%
- Memory: 150-200MB
- FPS: 50-60
- Latency: 50-100ms
- Startup: 3-5s

## Support Matrix

| OS | Status | Method |
|----|--------|--------|
| Windows 10+ | ✓ Supported | NSIS installer |
| macOS 10.13+ | ✓ Supported | DMG |
| Ubuntu 18.04+ | ✓ Supported | AppImage, DEB |

## Next Steps

1. Install dependencies: `npm install`
2. Start development: `npm run dev:electron`
3. Test features with DevTools
4. Build: `npm run build:electron`
5. Test installer
6. Distribute

## Documentation Links

- [ELECTRON_SETUP_GUIDE.md](ELECTRON_SETUP_GUIDE.md) - Detailed guide
- [README_ELECTRON.md](README_ELECTRON.md) - Quick start
- [README.md](README.md) - Original project info
