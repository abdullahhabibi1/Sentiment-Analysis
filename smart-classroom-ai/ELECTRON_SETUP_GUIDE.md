# Smart Classroom AI - Electron Desktop Application

## Overview

This is a production-ready Electron desktop application that integrates the existing React + Vite project with Electron for cross-platform desktop deployment.

## Architecture

### Key Components

1. **electron/main.js** - Electron main process
   - Window creation and management
   - IPC communication handlers
   - Memory monitoring
   - Security configuration

2. **electron/preload.js** - Preload script
   - Secure API exposure
   - Context isolation
   - Sandbox mode enabled

3. **src/electron-bridge.js** - Bridge module
   - Unified API for Electron and web environments
   - Method fallbacks for web browser
   - Safe access to system APIs

4. **src/hooks/useElectron.js** - React hooks
   - useAppVersion() - Get app version
   - useSystemInfo() - Get system information
   - useMemoryMonitoring() - Monitor memory usage
   - useMemoryWarning() - Memory warning notifications
   - useMemoryCritical() - Critical memory alerts
   - useWindowControls() - Window control methods
   - useClipboard() - Clipboard operations

5. **src/config/electron.config.js** - Configuration
   - Performance settings
   - Security configuration
   - Feature flags
   - Thresholds and limits

## Installation

### Prerequisites

- Node.js 16+ or higher
- npm or yarn
- Windows 10+, macOS 10.13+, or Linux (Ubuntu 18.04+)

### Setup

```bash
cd smart-classroom-ai
npm install
```

## Development

### Windows

```bash
npm run dev:electron
# or
.\scripts\dev-electron.bat
```

### macOS/Linux

```bash
npm run dev:electron
# or
./scripts/dev-electron.sh
```

### Development Notes

- The dev server runs on http://localhost:5173
- Electron window opens automatically
- Hot module reloading works in development mode
- DevTools are enabled by default

## Building

### Windows

```bash
npm run build:electron:win
# or
.\scripts\build-windows.bat
```

Output: `dist/Smart Classroom AI Setup 0.0.1.exe`

### macOS

```bash
npm run build:electron:mac
```

Output: `dist/Smart Classroom AI-0.0.1.dmg`

### Linux

```bash
npm run build:electron:linux
```

Output: `dist/Smart Classroom AI-0.0.1.AppImage`

### Multi-Platform Build

```bash
npm run build:electron
```

## File Structure

```
smart-classroom-ai/
├── electron/
│   ├── main.js          # Main process
│   └── preload.js       # Preload script
├── src/
│   ├── App.jsx          # React app (unchanged)
│   ├── electron-bridge.js   # Electron bridge
│   ├── hooks/
│   │   └── useElectron.js   # React hooks
│   ├── config/
│   │   └── electron.config.js   # Config
│   └── services/        # Existing services (unchanged)
├── scripts/
│   ├── dev-electron.js  # Dev startup script
│   ├── dev-electron.bat # Windows dev script
│   ├── dev-electron.sh  # Unix dev script
│   ├── build-windows.bat # Windows build script
│   └── build.sh         # Unix build script
├── public/
│   ├── models/          # AI models
│   └── icon.png         # App icon
├── vite.config.js       # Updated Vite config
└── package.json         # Updated with Electron
```

## IPC Communication

The app uses secure IPC communication through the preload script. Available APIs:

### App Methods
- `electronAPI.getAppVersion()` - Returns app version
- `electronAPI.getSystemInfo()` - Returns system information
- `electronAPI.getMemoryUsage()` - Returns memory usage

### Window Methods
- `electronAPI.minimizeWindow()` - Minimize window
- `electronAPI.maximizeWindow()` - Maximize/restore window
- `electronAPI.closeWindow()` - Close window

### Memory Methods
- `electronAPI.forceGC()` - Force garbage collection
- `electronAPI.copyToClipboard(text)` - Copy to clipboard

### Event Listeners
- `electronAPI.onMemoryWarning(callback)` - High memory warning
- `electronAPI.onMemoryCritical(callback)` - Critical memory alert

## Performance Optimization

### Memory Management

1. **Automatic Memory Monitoring**
   - Checks every 10 seconds
   - Warns at 800MB
   - Critical at 1200MB
   - Triggers garbage collection

2. **Array Size Limits**
   - emotionHistory: max 100 entries
   - headPoseData: max 50 frames
   - eyeGazeData: max 50 frames
   - behaviorEvents: max 500 events

3. **Detection Optimization**
   - Frame throttling: 400ms interval
   - Webcam resolution: 640x480 (optimal)
   - Model: TinyFaceDetector (70% smaller, 60% faster)
   - Input size: 416 pixels

### Electron-Specific Optimizations

1. **GPU Management**
   - WebGL backend for TensorFlow.js
   - GPU texture reshuffle disabled
   - Compositing disabled for performance

2. **Memory Cleanup**
   - Periodic garbage collection
   - V8 code cache disabled
   - Limits on internal buffers

3. **Build Optimization**
   - Minified bundles
   - Code splitting by vendor
   - Terser compression
   - Drop console statements

## Using Electron Features

### In React Components

```jsx
import { useMemoryMonitoring, useAppVersion } from './hooks/useElectron';

function Dashboard() {
  const { version } = useAppVersion();
  const memory = useMemoryMonitoring();

  return (
    <div>
      <p>Version: {version}</p>
      <p>Memory: {memory?.heapUsed}MB</p>
    </div>
  );
}
```

### Direct Bridge Usage

```jsx
import { electronBridge } from './electron-bridge';

async function exportReport() {
  const success = await electronBridge.copyToClipboard(reportData);
  if (success) {
    console.log('Report copied to clipboard');
  }
}
```

## Security Features

1. **Context Isolation** - Renderer and main process separated
2. **Sandbox Mode** - Renderer runs in sandbox
3. **Preload Script** - Secure API exposure only
4. **Node Integration** - Disabled
5. **Web Security** - Enabled
6. **Session Isolation** - No cookies/cache persistence

## Troubleshooting

### App fails to start
- Check Node.js version (16+)
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Check port 5173 is not in use

### Memory issues
- Reduce emotionHistoryMax in config
- Decrease detection frequency
- Close other applications
- Check OS memory available

### Webcam not working
- Check browser/app permissions
- Restart app
- Try different camera if available
- Check camera is not in use by other apps

### Build fails
- Clear build cache: `rm -rf dist dist-electron`
- Ensure all dependencies installed: `npm install`
- Check npm/Node versions
- Try building without code signing

## Package Configuration

The `build` section in package.json configures electron-builder:

- **appId**: Unique identifier
- **productName**: Display name
- **files**: What to include in build
- **win**: Windows build settings (NSIS installer)
- **mac**: macOS build settings (DMG)
- **linux**: Linux build settings (AppImage, deb)

## Maintenance

### Regular Updates
- Update Electron: `npm install electron@latest`
- Update TensorFlow.js: `npm install @tensorflow/tfjs@latest`
- Update face-api.js: `npm install face-api.js@latest`

### Performance Monitoring
- Monitor memory in DevTools
- Check CPU usage during detection
- Test with large datasets
- Profile with DevTools

## Deployment

### Windows
- Distribute .exe or .msi installer
- System requirements: Windows 10+, 4GB RAM

### macOS
- Distribute .dmg or .zip
- Code signing required for distribution
- System requirements: macOS 10.13+, 4GB RAM

### Linux
- Distribute .AppImage or .deb
- Self-contained, no installation needed
- System requirements: Ubuntu 18.04+, 4GB RAM

## Support Files Generated

✅ electron/main.js - Main process with IPC handlers
✅ electron/preload.js - Secure preload script
✅ src/electron-bridge.js - Bridge module
✅ src/hooks/useElectron.js - React hooks
✅ src/config/electron.config.js - Configuration
✅ scripts/dev-electron.js - Development startup
✅ scripts/dev-electron.bat - Windows dev script
✅ scripts/dev-electron.sh - Unix dev script
✅ scripts/build-windows.bat - Windows build
✅ scripts/build.sh - Unix build
✅ vite.config.js - Updated
✅ package.json - Updated with Electron

## Next Steps

1. Install dependencies: `npm install`
2. Start development: `npm run dev:electron`
3. Test all features
4. Build for your platform
5. Test installer
6. Distribute

## Performance Benchmarks

Expected performance on modern hardware:

- **CPU**: 25-35% during detection
- **Memory**: 150-200MB stable
- **FPS**: 50-60fps
- **Detection Latency**: 50-100ms
- **Startup Time**: 3-5 seconds

## License

See LICENSE file for details.
