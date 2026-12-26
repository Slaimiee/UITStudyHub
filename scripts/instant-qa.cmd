@echo off
setlocal
set "UITSTUDYHUB_TEST=2"
set "WEBVIEW2_USER_DATA_FOLDER=%TEMP%\uitstudyhub-qa18-second-ef22114"
set "APP=%~dp0..\src-tauri\target\debug\uitstudyhub.exe"
if not exist "%APP%" (
  echo Build the desktop app first using npm run desktop:build.
  pause
  exit /b 1
)
if exist "%LOCALAPPDATA%\com.slaimiee.uitstudyhub\qa2\vault.json" (
  echo QA profile has a custom vault. Verify its location before testing.
  pause
  exit /b 2
)
start "" "%APP%"
