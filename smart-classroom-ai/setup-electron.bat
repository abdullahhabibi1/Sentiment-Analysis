@echo off
REM ============================================
REM Smart Classroom AI - Electron Setup Script
REM Windows Batch Version
REM ============================================

echo.
echo 🚀 Smart Classroom AI - Electron Setup Script
echo =============================================
echo.

REM Check Node.js and npm
echo 📦 Checking Node.js and npm...
node --version
npm --version
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo 📥 Installing dependencies...
    call npm install
    echo ✅ Dependencies installed
) else (
    echo ✅ Dependencies already installed
)
echo.

REM Build the React app
echo 🏗️  Building React frontend...
call npm run build
if errorlevel 1 (
    echo ❌ Build failed!
    pause
    exit /b 1
)
echo ✅ Build successful!
echo.

REM Start Electron
echo 🎬 Starting Electron...
echo.
echo ═════════════════════════════════════════════════════════
echo ✨ Electron app is starting...
echo.
echo 📝 To test integration:
echo    1. Open DevTools (Ctrl+Shift+I)
echo    2. Go to Console tab
echo    3. Run: testIntegration()
echo    4. Check Results:
echo       ✅ = Passed
echo       ❌ = Failed
echo.
echo 📁 Files will be saved to:
echo    - Downloads folder (PDFs, CSVs, JSONs)
echo    - Documents\SmartClassroom\Sessions\ (session data)
echo ═════════════════════════════════════════════════════════
echo.

call npm run start:electron
pause
