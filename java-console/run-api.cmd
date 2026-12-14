@echo off
setlocal
cd /d "%~dp0"

rem Reuse the API when another UTix launcher already started it.
powershell -NoProfile -Command "try { $null = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8765/api/events' -TimeoutSec 2; exit 0 } catch { exit 1 }"
if not errorlevel 1 (
    echo UTix API is already running at http://127.0.0.1:8765/api
    exit /b 0
)

if not exist "config.local.properties" (
    echo UTix database configuration is missing.
    echo Copy config.example.properties to config.local.properties and enter your local MySQL settings.
    exit /b 1
)

set "UTIX_JAVA_HOME="
if defined JAVA_HOME if exist "%JAVA_HOME%\bin\javac.exe" set "UTIX_JAVA_HOME=%JAVA_HOME%"
if not defined UTIX_JAVA_HOME (
    for /d %%D in ("%ProgramFiles%\Java\jdk-*") do if exist "%%~fD\bin\javac.exe" set "UTIX_JAVA_HOME=%%~fD"
)
if not defined UTIX_JAVA_HOME (
    echo A JDK with javac was not found. Install JDK 21 or set JAVA_HOME.
    exit /b 1
)

set "UTIX_JAVAC=%UTIX_JAVA_HOME%\bin\javac.exe"
set "UTIX_JAVA=%UTIX_JAVA_HOME%\bin\java.exe"
set "UTIX_JDBC_JAR="
for %%F in (lib\mysql-connector-j*.jar) do if exist "%%~fF" set "UTIX_JDBC_JAR=%%~fF"
if not defined UTIX_JDBC_JAR (
    echo MySQL Connector/J was not found in the lib folder.
    exit /b 1
)

if not exist "out" mkdir "out"
echo Compiling UTix API...
"%UTIX_JAVAC%" --release 21 --add-modules jdk.httpserver -cp "lib\*" -sourcepath src -d out src\utix\ApiServer.java
if errorlevel 1 exit /b 1

echo Starting UTix API on 127.0.0.1:8765...
"%UTIX_JAVA%" --add-modules jdk.httpserver -cp "out;lib\*" utix.ApiServer
exit /b %ERRORLEVEL%
