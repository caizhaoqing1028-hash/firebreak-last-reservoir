@echo off
cd /d "%~dp0"
node serve.mjs --play
if errorlevel 1 pause
