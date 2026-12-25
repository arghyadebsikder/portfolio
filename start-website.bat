@echo off
rem Double-click to see the website on this computer.
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install the LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

node -e "const [a,b,c]=process.versions.node.split('.').map(Number); process.exit(a>22||(a===22&&(b>23||(b===23&&c>=4)))?0:1)"
if errorlevel 1 (
  echo Your Node.js is too old for this site. Install the current LTS version from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

if not exist node_modules\astro\package.json (
  echo First run: installing what the site needs. This takes a minute or two.
  call npm ci
  if errorlevel 1 (
    echo Installing failed. Check your internet connection and run this file again.
    pause
    exit /b 1
  )
)

echo Starting the website. Close this window to stop it.
call npm run dev -- --open
pause
