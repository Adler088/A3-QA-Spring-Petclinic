@echo off
cd /d "%~dp0spring-petclinic-rest"
call mvnw.cmd test
pause
