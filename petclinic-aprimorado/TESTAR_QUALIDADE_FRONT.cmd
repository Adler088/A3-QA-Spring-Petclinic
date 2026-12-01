@echo off
cd /d "%~dp0spring-petclinic-angular"
call npm.cmd run build
if errorlevel 1 goto end
call npm.cmd run test:ci
:end
pause
