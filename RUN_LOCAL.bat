@echo off
SETLOCAL

cd /d "%~dp0"

echo Stopping any existing Student Performance containers...
docker-compose down

echo Cleaning previous frontend image cache (if any)...
docker image rm projects-frontend:latest -f >NUL 2>&1

echo Rebuilding images without cache...
docker-compose build --no-cache

echo Starting Student Performance Prediction System...
docker-compose up -d

IF %ERRORLEVEL% NEQ 0 (
    echo Failed to start Docker containers. Ensure Docker Desktop is running.
    pause
    EXIT /B 1
)

echo Opening application in your default browser...
start "" "http://localhost:3000"

echo System is starting in the background. You can close this window if you like.
ENDLOCAL

