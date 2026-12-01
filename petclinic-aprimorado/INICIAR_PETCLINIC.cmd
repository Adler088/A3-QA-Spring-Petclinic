@echo off
setlocal
echo Spring Petclinic - Interface Original Aprimorada
echo O frontend e o backend abrem em duas janelas.
start "Petclinic API - 9966" cmd /k ""%~dp0INICIAR_BACKEND.cmd""
start "Petclinic Angular - 4200" cmd /k ""%~dp0INICIAR_FRONTEND.cmd""
echo Aguarde os servidores iniciarem nas janelas abertas.
echo Frontend: http://localhost:4200
echo API: http://localhost:9966/petclinic/api/owners
echo Nao feche as duas janelas enquanto estiver utilizando.
pause
