@echo off
setlocal

echo ===================================================
echo Starting Legal Ally AI Document Analyzer Backend...
echo ===================================================
echo.

:: ---------------------------------------------------
:: 1. Start Docker Desktop if not running
:: ---------------------------------------------------
echo [1/6] Checking Docker Desktop...

docker info >nul 2>&1

if %errorlevel% neq 0 (
    echo Docker Desktop is not running.
    echo Starting Docker Desktop...

    start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"

    echo Waiting for Docker Engine to start...

    :wait_docker
    timeout /t 5 /nobreak >nul
    docker info >nul 2>&1

    if %errorlevel% neq 0 (
        echo Still waiting for Docker...
        goto wait_docker
    )
)

echo Docker is running.

:: ---------------------------------------------------
:: 2. Start/Create Qdrant
:: ---------------------------------------------------
echo.
echo [2/6] Checking Qdrant container...

docker inspect qdrant >nul 2>&1

if %errorlevel% neq 0 (
    echo Creating Qdrant container...
    docker run -d ^
        -p 6333:6333 ^
        --name qdrant ^
        qdrant/qdrant
) else (
    echo Starting existing Qdrant container...
    docker start qdrant >nul 2>&1
)

echo Waiting for Qdrant to initialize...
timeout /t 10 /nobreak >nul

:: Verify Qdrant
curl -s http://localhost:6333/collections >nul 2>&1

if %errorlevel% neq 0 (
    echo.
    echo ERROR: Qdrant failed to start.
    echo Check Docker logs:
    echo docker logs qdrant
    pause
    exit /b 1
)

echo Qdrant is running.

:: ---------------------------------------------------
:: 3. Start Ollama
:: ---------------------------------------------------
echo.
echo [3/6] Checking Ollama...

curl -s http://localhost:11434/api/tags >nul 2>&1

if %errorlevel% neq 0 (
    echo Starting Ollama...
    start "" ollama serve

    echo Waiting for Ollama...
    timeout /t 5 /nobreak >nul
)

echo Preloading qwen3:8b...
start /min ollama run qwen3:8b "hello" >nul 2>&1

:: ---------------------------------------------------
:: 4. Activate Conda
:: ---------------------------------------------------
echo.
echo [4/6] Activating conda environment...

call C:\Users\trish\miniconda3\Scripts\activate.bat ml

if %errorlevel% neq 0 (
    echo WARNING: Could not activate ml environment.
)

:: ---------------------------------------------------
:: 5. Install Requirements
:: ---------------------------------------------------
echo.
echo [5/6] Installing requirements...

pip install -r requirements.txt

if %errorlevel% neq 0 (
    echo Failed to install requirements.
    pause
    exit /b 1
)

:: ---------------------------------------------------
:: 6. Start FastAPI
:: ---------------------------------------------------
echo.
echo [6/6] Launching FastAPI...

python -m uvicorn main:app --reload --port 8000

pause