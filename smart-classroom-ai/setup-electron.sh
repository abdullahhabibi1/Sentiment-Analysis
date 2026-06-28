#!/bin/bash
# Quick Setup Script for Smart Classroom AI on Electron

echo "🚀 Smart Classroom AI - Electron Setup Script"
echo "=============================================="
echo ""

# Check Node.js and npm
echo "📦 Checking Node.js and npm..."
node --version
npm --version
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📥 Installing dependencies..."
    npm install
    echo "✅ Dependencies installed"
else
    echo "✅ Dependencies already installed"
fi
echo ""

# Build the React app
echo "🏗️  Building React frontend..."
npm run build
if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
else
    echo "❌ Build failed!"
    exit 1
fi
echo ""

# Start Electron
echo "🎬 Starting Electron..."
echo ""
echo "═════════════════════════════════════════════════════════"
echo "✨ Electron app is starting..."
echo ""
echo "📝 To test integration:"
echo "   1. Open DevTools (Ctrl+Shift+I)"
echo "   2. Go to Console tab"
echo "   3. Run: testIntegration()"
echo "   4. Check Results:"
echo "      ✅ = Passed"
echo "      ❌ = Failed"
echo ""
echo "📁 Files will be saved to:"
echo "   - Downloads folder (PDFs, CSVs, JSONs)"
echo "   - Documents/SmartClassroom/Sessions/ (session data)"
echo "═════════════════════════════════════════════════════════"
echo ""

npm run start:electron
