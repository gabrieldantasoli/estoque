@echo off
title EstoquePratico - Iniciando Sistema

echo ======================================================
echo           INICIANDO O ESTOQUE PRATICO
echo ======================================================
echo.
echo Ola! Estamos preparando tudo para voce.
echo Este processo pode demorar alguns segundos na primeira vez.
echo.

where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERRO] O Python nao foi encontrado no seu computador!
    echo Para usar este sistema, voce precisa instalar o Python.
    echo Baixe em: https://www.python.org/downloads/
    echo Certifique-se de marcar a opcao Add Python to PATH durante a instalacao.
    echo.
    pause
    exit /b
)

if not exist .venv (
    echo [1/3] Criando o ambiente de execucao seguro...
    python -m venv .venv
    if %errorlevel% neq 0 (
        echo Erro ao criar ambiente de execucao.
        pause
        exit /b
    )
)

call .venv\Scripts\activate

echo [2/3] Verificando e instalando as ferramentas Flask e OpenPyXL...
python -m pip install --upgrade pip >nul 2>nul
pip install flask openpyxl >nul 2>nul
if %errorlevel% neq 0 (
    echo Houve um problema ao baixar as ferramentas da internet.
    echo Verifique sua conexao com a rede e tente novamente.
    pause
    exit /b
)

echo [3/3] Tudo pronto! Abrindo o sistema no seu navegador...
echo.
echo ======================================================
echo ATENCAO: NAO FECHE ESTA JANELA ENQUANTO ESTIVER USANDO!
echo Quando terminar de usar o sistema, pode fechar esta tela.
echo ======================================================
echo.

python app.py
pause
