# Electron Build Helper Script for Windows
# This script helps manage the Electron build process

param(
    [string]$Command = "help",
    [string]$Platform = ""
)

function Print-Header {
    Write-Host "=== $args ===" -ForegroundColor Yellow
}

function Print-Success {
    Write-Host "✓ $args" -ForegroundColor Green
}

function Print-Error {
    Write-Host "✗ $args" -ForegroundColor Red
}

function Check-Requirements {
    Print-Header "Checking requirements"

    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Print-Error "Node.js not found"
        exit 1
    }
    $nodeVersion = & node -v
    Print-Success "Node.js $nodeVersion"

    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        Print-Error "npm not found"
        exit 1
    }
    $npmVersion = & npm -v
    Print-Success "npm $npmVersion"

    $nodeModulesPath = Join-Path $PSScriptRoot ".." "node_modules"
    if (-not (Test-Path $nodeModulesPath)) {
        Print-Error "node_modules not found"
        Write-Host "Run 'npm install' first"
        exit 1
    }
    Print-Success "Dependencies installed"
}

function Clean-Builds {
    Print-Header "Cleaning old builds"
    $projectDir = Split-Path $PSScriptRoot
    
    $dirs = @("$projectDir\dist", "$projectDir\dist-electron", "$projectDir\out")
    foreach ($dir in $dirs) {
        if (Test-Path $dir) {
            Remove-Item -Recurse -Force $dir
        }
    }
    Print-Success "Cleaned"
}

function Build-React {
    Print-Header "Building React app"
    $projectDir = Split-Path $PSScriptRoot
    Push-Location $projectDir
    
    npm run build
    if ($LASTEXITCODE -ne 0) {
        Print-Error "React build failed"
        Pop-Location
        exit 1
    }
    Print-Success "React build complete"
    Pop-Location
}

function Build-Electron {
    param($Platform)
    
    Print-Header "Building Electron"
    $projectDir = Split-Path $PSScriptRoot
    Push-Location $projectDir
    
    switch ($Platform) {
        "win" {
            & npx electron-builder --win --publish never
        }
        "all" {
            & npx electron-builder -mwl --publish never
        }
        default {
            Print-Error "Usage: electron-build build [win|all]"
            Pop-Location
            exit 1
        }
    }

    if ($LASTEXITCODE -ne 0) {
        Print-Error "Electron build failed"
        Pop-Location
        exit 1
    }
    Print-Success "Electron build complete"
    Pop-Location
}

function Dev-Electron {
    Print-Header "Starting Electron development"
    $projectDir = Split-Path $PSScriptRoot
    Push-Location $projectDir
    
    # Start Vite in new process
    Start-Process -NoNewWindow -FilePath npm -ArgumentList "run dev"
    
    # Wait for Vite to start
    Start-Sleep -Seconds 5
    
    # Start Electron
    & electron .
    
    Pop-Location
}

function Show-Usage {
    Write-Host "Smart Classroom AI - Electron Build Helper" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Usage: .\electron-build.ps1 -Command <command>"
    Write-Host ""
    Write-Host "Commands:"
    Write-Host "  check       - Check requirements"
    Write-Host "  clean       - Clean old builds"
    Write-Host "  build-react - Build React app only"
    Write-Host "  build       - Full build (requires -Platform win|all)"
    Write-Host "  dev         - Start development mode"
    Write-Host "  help        - Show this help"
    Write-Host ""
    Write-Host "Examples:"
    Write-Host "  .\electron-build.ps1 -Command check"
    Write-Host "  .\electron-build.ps1 -Command build -Platform win"
    Write-Host "  .\electron-build.ps1 -Command build -Platform all"
}

try {
    switch ($Command) {
        "check" {
            Check-Requirements
        }
        "clean" {
            Clean-Builds
        }
        "build-react" {
            Check-Requirements
            Build-React
        }
        "build" {
            Check-Requirements
            Clean-Builds
            Build-React
            Build-Electron $Platform
        }
        "dev" {
            Check-Requirements
            Dev-Electron
        }
        "help" {
            Show-Usage
        }
        default {
            Print-Error "Unknown command: $Command"
            Show-Usage
            exit 1
        }
    }
}
catch {
    Print-Error "Error: $_"
    exit 1
}
