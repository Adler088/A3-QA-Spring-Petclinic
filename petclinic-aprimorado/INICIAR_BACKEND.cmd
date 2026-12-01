@echo off
setlocal EnableExtensions
cd /d "%~dp0spring-petclinic-rest"

if defined JAVA_HOME set "JAVA_HOME=%JAVA_HOME:"=%"
if defined JAVA_HOME if not exist "%JAVA_HOME%\bin\java.exe" set "JAVA_HOME="

if not defined JAVA_HOME (
 for /d %%D in ("%ProgramFiles%\Java\jdk-21*" "%ProgramFiles%\Eclipse Adoptium\jdk-21*" "%ProgramFiles%\Microsoft\jdk-21*" "%ProgramFiles%\Amazon Corretto\jdk21*") do (
  if not defined JAVA_HOME if exist "%%~fD\bin\java.exe" set "JAVA_HOME=%%~fD"
 )
)

if not defined JAVA_HOME (
 for /f "delims=" %%J in ('where java.exe 2^>nul') do (
  if not defined JAVA_HOME for %%K in ("%%~dpJ..") do (
   if exist "%%~fK\bin\javac.exe" set "JAVA_HOME=%%~fK"
  )
 )
)

if not defined JAVA_HOME (
 echo ERRO: nao foi possivel encontrar uma instalacao do JDK.
 echo Instale o JDK 21 ou configure JAVA_HOME para a pasta do JDK sem aspas.
 pause
 exit /b 1
)

set "PATH=%JAVA_HOME%\bin;%PATH%"
echo JDK encontrado: %JAVA_HOME%
"%JAVA_HOME%\bin\java.exe" -version
if not exist "mvnw.cmd" (
 echo ERRO: mvnw.cmd nao encontrado. Extraia o ZIP inteiro.
 pause
 exit /b 1
)
echo Iniciando Spring Petclinic REST na porta 9966...
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0EXECUTAR_API_SEGURA.ps1"
if errorlevel 1 (
 echo.
 echo O backend nao iniciou. Confira a mensagem acima.
 pause
 exit /b 1
)
pause
