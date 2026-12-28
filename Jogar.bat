@echo off
title Simuladores
cd /d "%~dp0"
start "" http://localhost:18950/
node tools\servidor.mjs
pause
