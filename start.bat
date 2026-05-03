@echo off
chcp 65001 >nul
title Ritual Uchet - Startup
echo Запуск системы Ритуал Учет...

:: Переход в директорию, где лежит сам батник
cd /d "%~dp0"

:: Проверка наличия папки node_modules (если нет - установка)
if not exist "node_modules\" (
    echo Зависимости не найдены. Установка...
    call npm install
)

:: Проверка наличия папки dist (если нет - сборка)
if not exist "dist\" (
    echo Приложение не собрано. Выполняется сборка (Build)...
    call npm run build
)

:: Запуск приложения
echo Сервер запускается...
start http://localhost:3000
call npm start

pause
