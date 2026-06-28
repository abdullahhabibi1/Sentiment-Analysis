@echo off
REM Production build for Windows
REM Usage: build-windows.bat

echo Building Smart Classroom AI for Windows...

cd /d %~dp0..

echo Cleaning old builds...
if exist dist rmdir /s /q dist
if exist dist-electron rmdir /s /q dist-electron
if exist "dist Smart Classroom AI" rmdir /s /q "dist Smart Classroom AI"

echo Installing dependencies...
call npm install

echo Building React app...
call npm run build

if %ERRORLEVEL% NEQ 0 (
    echo Build failed!
    pause
    exit /b 1
)

echo Building Electron for Windows...
call npx electron-builder --win --publish never

if %ERRORLEVEL% NEQ 0 (
    echo Electron build failed!
    pause
    exit /b 1
)

echo Build completed successfully!
echo Output: dist\*.exe

pause
