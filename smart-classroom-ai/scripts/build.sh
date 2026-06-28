#!/bin/bash

# Production build for macOS/Linux
# Usage: ./scripts/build.sh [mac|linux|all]

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR"

BUILD_TARGET="${1:-all}"

echo "Building Smart Classroom AI..."

# Clean old builds
echo "Cleaning old builds..."
rm -rf dist dist-electron

# Install dependencies
echo "Installing dependencies..."
npm install

# Build React app
echo "Building React app..."
npm run build

if [ $? -ne 0 ]; then
    echo "Build failed!"
    exit 1
fi

# Build Electron
echo "Building Electron..."
case $BUILD_TARGET in
    mac)
        npx electron-builder --mac --publish never
        ;;
    linux)
        npx electron-builder --linux --publish never
        ;;
    all)
        npx electron-builder -mwl --publish never
        ;;
    *)
        echo "Unknown target: $BUILD_TARGET"
        echo "Usage: ./scripts/build.sh [mac|linux|all]"
        exit 1
        ;;
esac

if [ $? -ne 0 ]; then
    echo "Electron build failed!"
    exit 1
fi

echo "Build completed successfully!"
echo "Output: dist/ directory"
