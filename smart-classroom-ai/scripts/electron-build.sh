#!/usr/bin/env bash
# Electron Build Helper Script for Unix-like systems
# This script helps manage the Electron build process

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

print_header() {
    echo -e "${YELLOW}=== $1 ===${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

check_requirements() {
    print_header "Checking requirements"

    if ! command -v node &> /dev/null; then
        print_error "Node.js not found"
        exit 1
    fi
    print_success "Node.js $(node -v)"

    if ! command -v npm &> /dev/null; then
        print_error "npm not found"
        exit 1
    fi
    print_success "npm $(npm -v)"

    if [ ! -d "$PROJECT_DIR/node_modules" ]; then
        print_error "node_modules not found"
        echo "Run 'npm install' first"
        exit 1
    fi
    print_success "Dependencies installed"
}

clean_builds() {
    print_header "Cleaning old builds"
    rm -rf "$PROJECT_DIR/dist"
    rm -rf "$PROJECT_DIR/dist-electron"
    rm -rf "$PROJECT_DIR/out"
    print_success "Cleaned"
}

build_react() {
    print_header "Building React app"
    cd "$PROJECT_DIR"
    npm run build
    if [ $? -ne 0 ]; then
        print_error "React build failed"
        exit 1
    fi
    print_success "React build complete"
}

build_electron() {
    print_header "Building Electron"
    cd "$PROJECT_DIR"
    
    if [ -z "$1" ]; then
        print_error "Please specify platform: mac, linux, or all"
        exit 1
    fi

    case "$1" in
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
            print_error "Unknown platform: $1"
            exit 1
            ;;
    esac

    if [ $? -ne 0 ]; then
        print_error "Electron build failed"
        exit 1
    fi
    print_success "Electron build complete"
}

dev_electron() {
    print_header "Starting Electron development"
    cd "$PROJECT_DIR"
    
    # Start Vite dev server in background
    npm run dev &
    VITE_PID=$!
    
    # Wait for Vite to start
    sleep 5
    
    # Start Electron
    electron .
    
    # Cleanup
    kill $VITE_PID 2>/dev/null || true
}

show_usage() {
    echo "Smart Classroom AI - Electron Build Helper"
    echo ""
    echo "Usage: $0 <command>"
    echo ""
    echo "Commands:"
    echo "  check      - Check requirements"
    echo "  clean      - Clean old builds"
    echo "  build-react - Build React app only"
    echo "  build mac  - Build for macOS"
    echo "  build linux - Build for Linux"
    echo "  build all  - Build for all platforms"
    echo "  dev        - Start development mode"
    echo "  help       - Show this help"
}

case "${1:-help}" in
    check)
        check_requirements
        ;;
    clean)
        clean_builds
        ;;
    build-react)
        check_requirements
        build_react
        ;;
    build)
        check_requirements
        clean_builds
        build_react
        build_electron "$2"
        ;;
    dev)
        check_requirements
        dev_electron
        ;;
    help)
        show_usage
        ;;
    *)
        print_error "Unknown command: $1"
        show_usage
        exit 1
        ;;
esac
