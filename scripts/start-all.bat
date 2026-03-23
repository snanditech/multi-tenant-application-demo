@echo off
setlocal EnableExtensions EnableDelayedExpansion

set "SCRIPT_DIR=%~dp0"
for %%I in ("%SCRIPT_DIR%..") do set "ROOT_DIR=%%~fI"
set "FRONTEND_DIR=%ROOT_DIR%\apps\tenant-a\frontend-angular"

where dotnet >nul 2>nul
if errorlevel 1 (
  echo Missing required command: dotnet
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo Missing required command: npm
  exit /b 1
)

if exist "%ROOT_DIR%\.env" (
  for /f "usebackq eol=# tokens=1,* delims==" %%A in ("%ROOT_DIR%\.env") do (
    if not "%%~A"=="" set "%%~A=%%~B"
  )
)

if "%APP2_CLIENT_SECRET%"=="" (
  echo Missing APP2_CLIENT_SECRET. Set it in %ROOT_DIR%\.env before running start-all.bat.
  exit /b 1
)

if not exist "%FRONTEND_DIR%\node_modules" (
  echo Installing frontend dependencies ^(node_modules not found^)...
  pushd "%FRONTEND_DIR%"
  call npm install
  if errorlevel 1 (
    popd
    exit /b 1
  )
  popd
)

echo Starting all services in parallel...

start "tenant-a-api" cmd /k "cd /d ""%ROOT_DIR%"" && set ""DownstreamApiB1__ClientSecret=%APP2_CLIENT_SECRET%"" && dotnet run --project apps\tenant-a\backend-dotnet-api\TenantA.Backend.Api.csproj --urls ""https://localhost:7002;http://localhost:5002"""
start "tenant-b-api-1" cmd /k "cd /d ""%ROOT_DIR%"" && dotnet run --project apps\tenant-b\backend-dotnet-api-1\TenantB.Backend.Api1.csproj --urls ""https://localhost:7003;http://localhost:5003"""
start "tenant-b-api-2" cmd /k "cd /d ""%ROOT_DIR%"" && dotnet run --project apps\tenant-b\backend-dotnet-api-2\TenantB.Backend.Api2.csproj --urls ""https://localhost:7004;http://localhost:5004"""
start "tenant-a-frontend" cmd /k "cd /d ""%FRONTEND_DIR%"" && npm start"

echo.
echo Started:
echo   - tenant-a-api      ^(https://localhost:7002^)
echo   - tenant-b-api-1    ^(https://localhost:7003^)
echo   - tenant-b-api-2    ^(https://localhost:7004^)
echo   - tenant-a-frontend ^(http://localhost:4200^)
echo.
echo Close each service window to stop that service.

endlocal
