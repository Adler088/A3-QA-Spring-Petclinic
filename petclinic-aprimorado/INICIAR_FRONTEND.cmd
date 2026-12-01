@echo off
setlocal
cd /d "%~dp0spring-petclinic-angular"
where node >nul 2>&1
if errorlevel 1 (
 echo ERRO: Node.js nao encontrado. Instale Node.js 24 LTS.
 pause
 exit /b 1
)
where npm.cmd >nul 2>&1
if errorlevel 1 (
 echo ERRO: npm nao encontrado.
 pause
 exit /b 1
)
if not exist node_modules\@angular\cli\bin\ng.js (
 echo Instalando dependencias Angular... Necessario internet na primeira execucao.
 call npm.cmd ci
 if errorlevel 1 (
  echo ERRO: npm ci falhou. Verifique Node.js 24, internet e o erro acima.
  pause
  exit /b 1
 )
)
echo Abrindo frontend classico na porta 4200...
call npm.cmd start
if errorlevel 1 (
 echo O frontend nao iniciou. Confira a mensagem acima.
 pause
 exit /b 1
)
pause
