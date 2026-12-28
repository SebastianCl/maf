@echo off
setlocal
set "bash=%ProgramFiles%\Git\bin\bash.exe"
if not exist "%bash%" set "bash=%LocalAppData%\Programs\Git\bin\bash.exe"
if not exist "%bash%" for /f "delims=" %%G in ('where git.exe 2^>nul') do if exist "%%~dpG..\bin\bash.exe" set "bash=%%~dpG..\bin\bash.exe"
if not exist "%bash%" (
    echo Instala Git para Windows desde https://git-scm.com/download/win y vuelve a abrir este archivo.
    pause
    exit /b 1
)
"%bash%" "%~dp0iniciar-maf.sh"
if errorlevel 1 (
    echo No se pudo iniciar MAF. Revisa el mensaje anterior.
    pause
    exit /b 1
)
