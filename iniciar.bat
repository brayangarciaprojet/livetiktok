@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Migraciones LIVE
where node >nul 2>nul
if errorlevel 1 (
  echo Falta instalar Node.js. Se abrira la pagina: descarga la version LTS, instalala y vuelve a abrir este archivo.
  start "" https://nodejs.org/es/download
  pause
  exit /b 1
)
if not exist node_modules (
  echo Instalando por primera vez, espera un momento...
  call npm install --omit=dev
  if errorlevel 1 ( echo No se pudo instalar. Revisa tu internet. & pause & exit /b 1 )
)
echo Preparando las voces...
call npm run voces
start "" /b node servidor\abrir.js
call npm start
pause
