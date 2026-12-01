@echo off
cd /d "%~dp0spring-petclinic-angular"
call npm.cmd audit --json > "%~dp0auditoria_npm.json"
call npm.cmd audit
pause
