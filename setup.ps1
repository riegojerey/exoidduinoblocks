# Setup script for ExoBlocks
# Installs dependencies, prepares a self-contained Arduino toolchain in
# arduino-data/ and builds the Windows installer and portable EXE.

$ErrorActionPreference = "Stop"

# Get absolute path where the script is running
$baseDir = (Get-Location).Path
Write-Host "🚀 Starting ExoBlocks Build in: $baseDir" -ForegroundColor Cyan

# Pinned Arduino CLI release. Update both values together; the SHA-256 is listed
# in the release's <version>-checksums.txt on GitHub.
$arduinoCliVersion = "1.6.1"
$arduinoCliSha256 = "af2575009a30a0e7963985322857c8ec2439f8ed026c06f293219ee314f99d87"

# Function to handle errors
function Handle-Error {
    param($ErrorMessage)
    Write-Host "❌ Error: $ErrorMessage" -ForegroundColor Red
    Write-Host "Please fix the error and run the script again."
    exit 1
}

# Run a native command and stop if it fails ($ErrorActionPreference does not
# cover exit codes of external programs in Windows PowerShell 5.1).
function Invoke-Checked {
    param([string]$Description, [scriptblock]$Command)
    & $Command
    if ($LASTEXITCODE -ne 0) { Handle-Error "$Description failed (exit code $LASTEXITCODE)" }
}

# Function to safely create path
function Create-SafePath {
    param($Path)
    $fullPath = [System.IO.Path]::GetFullPath($Path)
    if (-not (Test-Path $fullPath)) {
        New-Item -ItemType Directory -Force -Path $fullPath | Out-Null
        Write-Host "Created directory: $fullPath"
    }
    return $fullPath
}

# Function to clean up COM ports
function Clean-ComPorts {
    Write-Host "🔍 Checking for processes using COM ports..." -ForegroundColor Yellow
    
    # Kill any existing ExoBlocks processes
    $exoProcesses = Get-Process | Where-Object { $_.ProcessName -like "*ExoBlocks*" }
    if ($exoProcesses) {
        Write-Host "Found running ExoBlocks processes, stopping them..."
        $exoProcesses | ForEach-Object { 
            try {
                $_ | Stop-Process -Force
                Write-Host "Stopped process: $($_.ProcessName)"
            } catch {
                Write-Host "Warning: Could not stop process $($_.ProcessName)" -ForegroundColor Yellow
            }
        }
    }
    
    # Give the system a moment to release the ports
    Start-Sleep -Seconds 2
}

# Clean up COM ports before starting
Clean-ComPorts

# Check prerequisites
Write-Host "🔍 Checking prerequisites..." -ForegroundColor Yellow

# Electron 45 and @electron/rebuild 4 need Node.js 22.12 or newer
$requiredNodeVersion = "22.12.0"
$nodeVersion = (node -v).TrimStart('v')
if ([version]$nodeVersion -lt [version]$requiredNodeVersion) {
    Handle-Error "Node.js version $requiredNodeVersion or higher is required. Current version: $nodeVersion"
}

Write-Host "✅ Found Node.js $nodeVersion and npm $(npm -v)" -ForegroundColor Green

# Clean previous build
Write-Host "🧹 Cleaning previous build..." -ForegroundColor Yellow
if (Test-Path "node_modules") {
    Remove-Item -Recurse -Force "node_modules"
}
if (Test-Path "dist") {
    Remove-Item -Recurse -Force "dist"
}

# Create necessary directories
$arduinoDataDir = Create-SafePath (Join-Path $baseDir "arduino-data")
$librariesDir = Create-SafePath (Join-Path $arduinoDataDir "libraries")

# Install npm dependencies exactly as pinned in package-lock.json.
# (postinstall runs electron-builder install-app-deps for the serialport binding.)
Write-Host "📦 Installing npm dependencies..." -ForegroundColor Yellow
Invoke-Checked "npm ci" { npm ci }

# Download and setup Arduino CLI
Write-Host "📥 Setting up Arduino CLI $arduinoCliVersion..." -ForegroundColor Yellow

$arduinoCliPath = Join-Path $arduinoDataDir "arduino-cli.exe"

$installedVersion = ""
if (Test-Path $arduinoCliPath) {
    $installedVersion = (& $arduinoCliPath version 2>$null) -join " "
}

if ($installedVersion -notmatch "Version: $([regex]::Escape($arduinoCliVersion)) ") {
    $arduinoCliUrl = "https://github.com/arduino/arduino-cli/releases/download/v$arduinoCliVersion/arduino-cli_${arduinoCliVersion}_Windows_64bit.zip"
    $tempZip = Join-Path $arduinoDataDir "arduino-cli-download.zip"
    $tempExtract = Join-Path $arduinoDataDir "arduino-cli-extract"

    try {
        Write-Host "Downloading from: $arduinoCliUrl"
        Invoke-WebRequest -Uri $arduinoCliUrl -OutFile $tempZip

        $actualHash = (Get-FileHash -Algorithm SHA256 $tempZip).Hash.ToLower()
        if ($actualHash -ne $arduinoCliSha256) {
            throw "SHA-256 mismatch for Arduino CLI download (expected $arduinoCliSha256, got $actualHash)"
        }
        Write-Host "Checksum verified. Extracting..."

        if (Test-Path $tempExtract) { Remove-Item -Recurse -Force $tempExtract }
        Expand-Archive -Path $tempZip -DestinationPath $tempExtract -Force
        $extractedExe = Get-ChildItem -Path $tempExtract -Filter "arduino-cli.exe" -Recurse | Select-Object -First 1
        if (-not $extractedExe) { throw "arduino-cli.exe not found in the downloaded archive" }
        Copy-Item -Path $extractedExe.FullName -Destination $arduinoCliPath -Force
    } catch {
        Handle-Error "Failed to download or extract Arduino CLI: $_"
    } finally {
        if (Test-Path $tempZip) { Remove-Item $tempZip -Force }
        if (Test-Path $tempExtract) { Remove-Item -Recurse -Force $tempExtract }
    }
}
Write-Host "✅ $((& $arduinoCliPath version) -join ' ')" -ForegroundColor Green

# Arduino CLI config. The app (electron/main.js) also sets the
# ARDUINO_DIRECTORIES_* variables to arduino-data when it runs the CLI.
$configPath = Join-Path $arduinoDataDir "arduino-cli.yaml"
@"
board_manager:
  additional_urls: []
"@ | Set-Content $configPath

# arduino-cli resolves relative directories against the working directory, so
# point it at arduino-data explicitly: cores and libraries must land there to be
# bundled with the app (not in this machine's %LOCALAPPDATA%\Arduino15).
$env:ARDUINO_DIRECTORIES_DATA = $arduinoDataDir
$env:ARDUINO_DIRECTORIES_USER = $arduinoDataDir
$env:ARDUINO_DIRECTORIES_DOWNLOADS = Join-Path $arduinoDataDir "downloads"

Write-Host "Initializing Arduino CLI (core update and AVR core install)..."
Invoke-Checked "arduino-cli core update-index" { & $arduinoCliPath core update-index --config-file "$configPath" }

# Install core packages - Essential for offline compilation.
# arduino:avr = Uno, Nano, Mega, Leonardo; arduino:megaavr = Nano Every.
foreach ($core in @("arduino:avr", "arduino:megaavr")) {
    Write-Host "Installing $core core..."
    Invoke-Checked "arduino-cli core install $core" { & $arduinoCliPath core install $core --config-file "$configPath" }
}

# Install the libraries the generated sketches #include (into arduino-data/libraries).
# Encoder is Paul Stoffregen's library (the Encoder block uses its API).
Write-Host "Installing required Arduino libraries..."
$requiredLibraries = @("Servo", "Stepper", "Firmata", "NewPing", "PID", "Encoder")
foreach ($lib in $requiredLibraries) {
    Write-Host "Installing library: $lib"
    Invoke-Checked "arduino-cli lib install $lib" { & $arduinoCliPath lib install $lib --config-file "$configPath" }
}
Write-Host "Required libraries installation step completed."

$avrCore = Join-Path $arduinoDataDir "packages\arduino\hardware\avr"
if (-not (Test-Path $avrCore)) {
    Handle-Error "arduino:avr core was not installed into $arduinoDataDir"
}

# Build the application
Write-Host "🏗️ Building the application..." -ForegroundColor Yellow

# Build both portable and installer versions
Write-Host "Building application (both portable and installer)..."
Invoke-Checked "electron-builder" { npx electron-builder --win --publish never }

# Verify build outputs
$appVersion = (Get-Content package.json -Raw | ConvertFrom-Json).version
$portableExe = Join-Path $baseDir "dist\ExoBlocks-$appVersion-portable.exe"
$installerExe = Join-Path $baseDir "dist\ExoBlocks Setup $appVersion.exe"

if (-not (Test-Path $portableExe)) {
    Handle-Error "Portable EXE file was not generated at: $portableExe"
}

if (-not (Test-Path $installerExe)) {
    Handle-Error "Installer EXE was not generated at: $installerExe"
}

Write-Host "`n✨ Build process completed! ✨" -ForegroundColor Cyan
Write-Host "Generated files:"
Write-Host "📦 Portable EXE: $portableExe" -ForegroundColor Green
Write-Host "💿 Installer EXE: $installerExe" -ForegroundColor Green
