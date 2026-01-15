
# DeepSafe Combined - Local Runner

Write-Host "Starting DeepSafe Combined..." -ForegroundColor Cyan

# Check for Python virtual environment
if (!(Test-Path "backend\venv")) {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Yellow
    python -m venv backend\venv
}

# Ensure pip is installed and upgraded
Write-Host "Ensuring pip is installed..." -ForegroundColor Yellow
$env:PIP_TRUSTED_HOST = "pypi.org pypi.python.org files.pythonhosted.org"
# Fix strict SSL/TLS issues caused by bad system environment variables
$env:SSL_CERT_FILE = ""
$env:REQUESTS_CA_BUNDLE = ""
$env:CURL_CA_BUNDLE = ""

& "backend\venv\Scripts\python.exe" -m pip install --upgrade pip --trusted-host pypi.org --trusted-host pypi.python.org --trusted-host files.pythonhosted.org

# Install Critical Deps FIRST (So the server can at least start)
Write-Host "Installing Core Backend Dependencies (FastAPI, Uvicorn)..." -ForegroundColor Yellow
& "backend\venv\Scripts\python.exe" -m pip install fastapi uvicorn python-multipart --trusted-host pypi.org --trusted-host pypi.python.org --trusted-host files.pythonhosted.org

# 1. Install PyTorch (Heavy)
Write-Host "Installing PyTorch..." -ForegroundColor Yellow
& "backend\venv\Scripts\python.exe" -m pip install torch torchvision --trusted-host pypi.org --trusted-host pypi.python.org --trusted-host files.pythonhosted.org

# 2. Install Computer Vision & Utils (Robustness check)
Write-Host "Installing OpenCV, Numpy, Matplotlib..." -ForegroundColor Yellow
& "backend\venv\Scripts\python.exe" -m pip install numpy opencv-python matplotlib Pillow --trusted-host pypi.org --trusted-host pypi.python.org --trusted-host files.pythonhosted.org

# 3. Install CLIP separately
Write-Host "Installing CLIP..." -ForegroundColor Yellow
& "backend\venv\Scripts\python.exe" -m pip install git+https://github.com/openai/CLIP.git --trusted-host pypi.org --trusted-host pypi.python.org --trusted-host files.pythonhosted.org --trusted-host github.com

# Check for Model
$modelFiles = Get-ChildItem "backend\models\*.pt"
if (!$modelFiles) {
    Write-Host "CRITICAL ERROR: No .pt model file found in backend\models!" -ForegroundColor Red
    Write-Host "Please download the model from Google Drive (see README) and place it in backend/models/" -ForegroundColor Red
    Write-Host "Press any key to exit..."
    $null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
    exit 1
}

# Start Backend (Using python -m uvicorn is more robust than looking for uvicorn.exe)
Write-Host "Starting Backend..." -ForegroundColor Green
Start-Process -FilePath "backend\venv\Scripts\python.exe" -ArgumentList "-m uvicorn app.main:app --reload --reload-dir app --port 8000" -WorkingDirectory "backend" -NoNewWindow

# Start Frontend (Use npm.cmd for Windows)
Write-Host "Starting Frontend..." -ForegroundColor Green
$npmCmd = if ($IsWindows -or $env:OS -like "*Windows*") { "npm.cmd" } else { "npm" }
Start-Process -FilePath $npmCmd -ArgumentList "run dev" -WorkingDirectory "frontend" -NoNewWindow

Write-Host "DeepSafe is running!" -ForegroundColor Cyan
Write-Host "Backend: http://localhost:8000"
Write-Host "Frontend: http://localhost:5173"
