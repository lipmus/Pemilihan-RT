@echo off
title Pemilihan RT - Start
cd /d "%~dp0"

echo ================================
echo   PEMILIHAN RT - START
echo   Backend  : http://localhost:5577
echo   Frontend : http://localhost:5578
echo ================================
echo.

if not exist backend\node_modules (
  echo [1/4] Install backend...
  pushd backend
  call npm install || (popd & pause & exit /b 1)
  popd
) else (echo [1/4] Backend deps OK.)

if not exist frontend\node_modules (
  echo [2/4] Install frontend...
  pushd frontend
  call npm install || (popd & pause & exit /b 1)
  popd
) else (echo [2/4] Frontend deps OK.)

echo [3/4] Start backend (port 5577)...
start "Pemilihan-RT-Backend" cmd /k "cd /d "%~dp0backend" && npm start"

echo [4/4] Start frontend (port 5578)...
start "Pemilihan-RT-Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo Menunggu server siap...
timeout /t 5 /nobreak >nul
start "" http://localhost:5578/admin

echo.
echo Selesai. Dua window baru terbuka (jangan ditutup).
pause
