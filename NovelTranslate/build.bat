@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"
title Build NovelTranslate APK

echo ========================================
echo   NovelTranslate - Build APK Debug
echo ========================================
echo.

rem Android Gradle Plugin 8.13 requires JDK 17.
set "JAVA_OK="
if defined JAVA_HOME (
    call :UseJdk "%JAVA_HOME%"
    if not defined JAVA_OK set "JAVA_HOME="
)

if not defined JAVA_OK (
    for %%J in (
        "%ProgramFiles%\Android\Android Studio\jbr"
        "%ProgramFiles%\Android Studio\jbr"
        "%ProgramFiles(x86)%\Android\Android Studio\jbr"
        "%LOCALAPPDATA%\Programs\Android Studio\jbr"
        "%ProgramFiles%\Java\jdk-17"
        "%ProgramFiles%\Eclipse Adoptium\jdk-17"
    ) do (
        if not defined JAVA_OK call :UseJdk "%%~J"
    )
)

if not defined JAVA_OK (
    where java >nul 2>&1
    if not errorlevel 1 call :UsePathJava
)

if not defined JAVA_OK (
    echo [GAGAL] JDK 17 tidak ditemukan.
    echo Pasang Android Studio atau JDK 17, lalu jalankan build.bat lagi.
    echo Android Studio biasanya sudah menyertakan JDK pada folder jbr.
    goto :Failed
)

if defined JAVA_HOME (
    echo [OK] JDK 17: %JAVA_HOME%
) else (
    echo [OK] JDK 17 ditemukan melalui PATH.
)

rem Find the usual Android SDK locations. Gradle can also read local.properties.
if not defined ANDROID_SDK_ROOT if defined ANDROID_HOME set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
if not defined ANDROID_SDK_ROOT if exist "%LOCALAPPDATA%\Android\Sdk\platforms\android-36\android.jar" set "ANDROID_SDK_ROOT=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME if defined ANDROID_SDK_ROOT set "ANDROID_HOME=%ANDROID_SDK_ROOT%"

if defined ANDROID_SDK_ROOT (
    if not exist "%ANDROID_SDK_ROOT%\platforms\android-36\android.jar" (
        echo [GAGAL] Android SDK Platform 36 tidak ditemukan di:
        echo         %ANDROID_SDK_ROOT%
        echo Buka Android Studio ^> SDK Manager, lalu pasang Android SDK Platform 36.
        goto :Failed
    )
    echo [OK] Android SDK: %ANDROID_SDK_ROOT%
) else (
    if not exist "%~dp0local.properties" (
        echo [GAGAL] Android SDK tidak ditemukan.
        echo Pasang Android Studio dan Android SDK Platform 36, atau atur ANDROID_SDK_ROOT.
        goto :Failed
    )
    echo [INFO] Menggunakan lokasi SDK dari local.properties.
)

echo.
echo [BUILD] Gradle sedang membuat APK. Build pertama perlu internet untuk mengunduh Gradle dan dependensi.
echo.
call gradlew.bat --no-daemon assembleDebug
if errorlevel 1 (
    echo.
    echo [GAGAL] Build tidak berhasil. Baca pesan Gradle di atas.
    goto :Failed
)

set "APK_SOURCE=%~dp0app\build\outputs\apk\debug\app-debug.apk"
set "OUTPUT_DIR=%~dp0build-output"
set "APK_FINAL=%OUTPUT_DIR%\NovelTranslate-debug.apk"
if not exist "%APK_SOURCE%" (
    echo [GAGAL] Gradle selesai tetapi APK tidak ditemukan:
    echo         %APK_SOURCE%
    goto :Failed
)
if not exist "%OUTPUT_DIR%" mkdir "%OUTPUT_DIR%"
copy /Y "%APK_SOURCE%" "%APK_FINAL%" >nul
if errorlevel 1 (
    echo [GAGAL] APK berhasil dibuat, tetapi tidak dapat disalin ke folder build-output.
    echo APK asli: %APK_SOURCE%
    goto :Failed
)

echo.
echo ========================================
echo BUILD BERHASIL
echo APK: %APK_FINAL%
echo ========================================
start "" explorer.exe "%OUTPUT_DIR%"
pause
exit /b 0

:UseJdk
if not exist "%~1\bin\java.exe" exit /b 1
set "JAVA_VERSION="
for /f "tokens=3" %%V in ('"%~1\bin\java.exe" -version 2^>^&1 ^| findstr /i "version"') do if not defined JAVA_VERSION set "JAVA_VERSION=%%~V"
for /f "tokens=1 delims=." %%M in ("%JAVA_VERSION%") do set "JAVA_MAJOR=%%M"
if not "%JAVA_MAJOR%"=="17" exit /b 1
set "JAVA_HOME=%~1"
set "PATH=%JAVA_HOME%\bin;%PATH%"
set "JAVA_OK=1"
exit /b 0

:UsePathJava
set "JAVA_VERSION="
for /f "tokens=3" %%V in ('java -version 2^>^&1 ^| findstr /i "version"') do if not defined JAVA_VERSION set "JAVA_VERSION=%%~V"
for /f "tokens=1 delims=." %%M in ("%JAVA_VERSION%") do set "JAVA_MAJOR=%%M"
if not "%JAVA_MAJOR%"=="17" exit /b 1
set "JAVA_OK=1"
exit /b 0

:Failed
echo.
pause
exit /b 1
