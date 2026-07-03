import os
from datetime import datetime
import openpyxl
from openpyxl import Workbook

ARQUIVO_EXCEL = "estoque.xlsx"

def inicializar_arquivo():
    """Inicializa a planilha Excel com dados iniciais se não existir."""
    if os.path.exists(ARQUIVO_EXCEL):
        try:
            wb = openpyxl.load_workbook(ARQUIVO_EXCEL)
            modificado = False
            
            # Garantir abas básicas
            if "Produtos" not in wb.sheetnames:
                wb.create_sheet("Produtos")
                modificado = True
            if "Historico" not in wb.sheetnames:
                wb.create_sheet("Historico")
                modificado = True
            if "Usuarios" not in wb.sheetnames:
                ws_user = wb.create_sheet("Usuarios")
                ws_user.append(["Usuario", "Senha"])
                ws_user.append(["admin", "admin"])
                modificado = True
            if "LocaisEstoques" not in wb.sheetnames:
                ws_loc = wb.create_sheet("LocaisEstoques")
                ws_loc.append(["ID", "Nome do Estoque", "Criador"])
                ws_loc.append([1, "Loja Centro", "admin"])
                ws_loc.append([2, "Depósito", "admin"])
                modificado = True
                
            if modificado:
                wb.save(ARQUIVO_EXCEL)
            wb.close()
        except Exception as e:
            print(f"Erro ao verificar arquivo existente: {e}")
        return

    # Se o arquivo não existir, criar do zero com dados de teste
    wb = Workbook()
    
    # 1. Configurar aba de Produtos (com a coluna Estoque ID no final)
    ws_prod = wb.active
    ws_prod.title = "Produtos"
    headers_prod = ["ID", "Nome do Produto", "Categoria", "Quantidade em Estoque", "Preço Unitário (R$)", "Valor Total (R$)", "Estoque Mínimo", "Localização na Loja", "Estoque ID"]
    ws_prod.append(headers_prod)
    
    # 2. Configurar aba de Histórico (com a coluna Estoque ID no final)
    ws_hist = wb.create_sheet("Historico")
    headers_hist = ["Data e Hora", "ID Produto", "Nome do Produto", "Operação", "Quantidade Alterada", "Estoque Anterior", "Estoque Atual", "Motivo/Justificativa", "Estoque ID"]
    ws_hist.append(headers_hist)
    
    # 3. Configurar aba de Usuários
    ws_user = wb.create_sheet("Usuarios")
    headers_user = ["Usuario", "Senha"]
    ws_user.append(headers_user)
    ws_user.append(["admin", "admin"])
    
    # 4. Configurar aba de Locais de Estoque
    ws_loc = wb.create_sheet("LocaisEstoques")
    headers_loc = ["ID", "Nome do Estoque", "Criador"]
    ws_loc.append(headers_loc)
    ws_loc.append([1, "Loja Centro", "admin"])
    ws_loc.append([2, "Depósito", "admin"])
    
    # Carga de produtos iniciais para o admin
    produtos_exemplo = [
        [1, "Camiseta Básica Classic", "Vestuário", 50, 49.90, 2495.00, 10, "Corredor A - Prateleira 2", 1],
        [2, "Calça Jeans Slim Fit", "Vestuário", 25, 119.90, 2997.50, 5, "Corredor A - Prateleira 4", 1],
        [3, "Tênis Running Comfort", "Calçados", 15, 199.90, 2998.50, 5, "Vitrine Lateral", 2],
        [4, "Meia Algodão (Kit com 3)", "Acessórios", 100, 19.90, 1990.00, 15, "Gaveteiro Próximo ao Caixa", 1],
        [5, "Boné Sport Regulável", "Acessórios", 8, 35.00, 280.00, 10, "Corredor B - Prateleira 1", 2]
    ]
    for prod in produtos_exemplo:
        ws_prod.append(prod)
        
    # Carga de histórico correspondente
    historico_exemplo = [
        [datetime.now().strftime("%d/%m/%Y %H:%M:%S"), 1, "Camiseta Básica Classic", "Cadastro Inicial", 50, 0, 50, "Carga de estoque inicial", 1],
        [datetime.now().strftime("%d/%m/%Y %H:%M:%S"), 2, "Calça Jeans Slim Fit", "Cadastro Inicial", 25, 0, 25, "Carga de estoque inicial", 1],
        [datetime.now().strftime("%d/%m/%Y %H:%M:%S"), 3, "Tênis Running Comfort", "Cadastro Inicial", 15, 0, 15, "Carga de estoque inicial", 2],
        [datetime.now().strftime("%d/%m/%Y %H:%M:%S"), 4, "Meia Algodão (Kit com 3)", "Cadastro Inicial", 100, 0, 100, "Carga de estoque inicial", 1],
        [datetime.now().strftime("%d/%m/%Y %H:%M:%S"), 5, "Boné Sport Regulável", "Cadastro Inicial", 8, 0, 8, "Carga de estoque inicial", 2]
    ]
    for hist in historico_exemplo:
        ws_hist.append(hist)
        
    # Ajustar largura das colunas
    for ws in [ws_prod, ws_hist, ws_user, ws_loc]:
        for col in ws.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = openpyxl.utils.get_column_letter(col[0].column)
            ws.column_dimensions[col_letter].width = max(max_len + 3, 12)
            
    wb.save(ARQUIVO_EXCEL)
    wb.close()

# ==========================================================================
# GERENCIAMENTO DE LOCAIS DE ESTOQUE (PROPRIEDADE POR USUÁRIO)
# ==========================================================================

def ler_estoques(usuario):
    """Retorna os locais de estoque criados pelo usuário especificado."""
    inicializar_arquivo()
    estoques = []
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL, data_only=True)
    ws = wb["LocaisEstoques"]
    
    usuario_key = str(usuario).strip().lower()
    
    for row in range(2, ws.max_row + 1):
        id_val = ws.cell(row=row, column=1).value
        if id_val is None:
            continue
        criador = str(ws.cell(row=row, column=3).value or "").strip().lower()
        
        if criador == usuario_key:
            estoques.append({
                "id": int(id_val),
                "nome": str(ws.cell(row=row, column=2).value or "").strip(),
                "criador": str(ws.cell(row=row, column=3).value or "").strip()
            })
            
    wb.close()
    return estoques

def cadastrar_estoque(nome, usuario):
    """Cadastra um novo local de estoque para o usuário informado."""
    inicializar_arquivo()
    nome = nome.strip()
    usuario = usuario.strip()
    
    if not nome:
        return False, "O nome do estoque não pode ser vazio."
        
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL)
    ws = wb["LocaisEstoques"]
    
    # Achar próximo ID
    proximo_id = 1
    if ws.max_row > 1:
        ids = []
        for r in range(2, ws.max_row + 1):
            val = ws.cell(row=r, column=1).value
            if val is not None:
                ids.append(int(val))
        if ids:
            proximo_id = max(ids) + 1
            
    # Adicionar linha
    ws.append([proximo_id, nome, usuario])
    
    # Auto-ajustar largura das colunas
    for col in ws.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)
        
    wb.save(ARQUIVO_EXCEL)
    wb.close()
    
    return True, {"id": proximo_id, "nome": nome, "criador": usuario}

def editar_estoque(estoque_id, novo_nome):
    """Renomeia um local de estoque existente."""
    inicializar_arquivo()
    estoque_id = int(estoque_id)
    novo_nome = novo_nome.strip()
    
    if not novo_nome:
        return False, "O nome do estoque nao pode ser vazio."
        
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL)
    ws = wb["LocaisEstoques"]
    
    atualizado = False
    for r in range(2, ws.max_row + 1):
        val = ws.cell(row=r, column=1).value
        if val is not None and int(val) == estoque_id:
            ws.cell(row=r, column=2, value=novo_nome)
            atualizado = True
            break
            
    if atualizado:
        # Auto-ajustar largura das colunas
        for col in ws.columns:
            max_len = max(len(str(cell.value or '')) for cell in col)
            col_letter = openpyxl.utils.get_column_letter(col[0].column)
            ws.column_dimensions[col_letter].width = max(max_len + 3, 12)
            
        wb.save(ARQUIVO_EXCEL)
        wb.close()
        return True, "Local de estoque renomeado com sucesso!"
        
    wb.close()
    return False, "Local de estoque nao encontrado."

def excluir_estoque(estoque_id, acao, destino_id=None):
    """Exclui um local de estoque e gerencia os produtos vinculados a ele."""
    inicializar_arquivo()
    estoque_id = int(estoque_id)
    
    # 1. Carrega todos os locais de estoque para achar o local a ser deletado
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL)
    ws_loc = wb["LocaisEstoques"]
    
    linha_deletar = None
    nome_estoque_deletado = ""
    for r in range(2, ws_loc.max_row + 1):
        val = ws_loc.cell(row=r, column=1).value
        if val is not None and int(val) == estoque_id:
            linha_deletar = r
            nome_estoque_deletado = str(ws_loc.cell(row=r, column=2).value or "")
            break
            
    if not linha_deletar:
        wb.close()
        return False, "Local de estoque nao encontrado."
        
    # Deleta a linha do local de estoque
    ws_loc.delete_rows(linha_deletar)
    wb.save(ARQUIVO_EXCEL)
    wb.close()
    
    # 2. Gerenciar produtos daquele local de estoque
    todos_produtos = ler_todos_produtos()
    produtos_local = [p for p in todos_produtos if p["estoque_id"] == estoque_id]
    outros_produtos = [p for p in todos_produtos if p["estoque_id"] != estoque_id]
    
    if acao == "apagar_tudo":
        # Salva apenas os produtos dos outros locais (apaga os deste local)
        salvar_produtos_totais(outros_produtos)
        
        # Log de exclusao geral no historico (vinculado ao estoque_id deletado)
        if produtos_local:
            registrar_movimentacao_historico(
                id_prod=0,
                nome_prod="Multiplos Produtos",
                operacao="Exclusao de Local",
                quantidade_alterada=0,
                anterior=0,
                atual=0,
                motivo=f"Local '{nome_estoque_deletado}' deletado. Todos os seus {len(produtos_local)} produtos foram excluidos.",
                estoque_id=estoque_id
            )
            
    elif acao == "mover_produtos" and destino_id is not None:
        destino_id = int(destino_id)
        
        # Acha nome do estoque de destino para o log de historico
        nome_destino = ""
        wb = openpyxl.load_workbook(ARQUIVO_EXCEL, data_only=True)
        ws_loc = wb["LocaisEstoques"]
        for r in range(2, ws_loc.max_row + 1):
            val = ws_loc.cell(row=r, column=1).value
            if val is not None and int(val) == destino_id:
                nome_destino = str(ws_loc.cell(row=r, column=2).value or "")
                break
        wb.close()
        
        # Altera o estoque_id de todos os produtos do local deletado para o de destino
        for p in produtos_local:
            p["estoque_id"] = destino_id
            
        # Salva todos combinados
        salvar_produtos_totais(outros_produtos + produtos_local)
        
        # Log no historico do estoque de destino
        if produtos_local:
            registrar_movimentacao_historico(
                id_prod=0,
                nome_prod="Multiplos Produtos",
                operacao="Migracao por Exclusao",
                quantidade_alterada=0,
                anterior=0,
                atual=0,
                motivo=f"Local '{nome_estoque_deletado}' deletado. Todos os seus {len(produtos_local)} produtos foram movidos para '{nome_destino}'.",
                estoque_id=destino_id
            )
            
    return True, "Local de estoque excluido com sucesso!"

def transferir_produtos(origem_id, destino_id):
    """Transfere todos os produtos de um estoque para outro (sem excluir o local de origem)."""
    inicializar_arquivo()
    origem_id = int(origem_id)
    destino_id = int(destino_id)
    
    if origem_id == destino_id:
        return False, "O estoque de origem nao pode ser igual ao de destino."
        
    # Obter nomes dos estoques para o historico
    nome_origem = ""
    nome_destino = ""
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL, data_only=True)
    ws_loc = wb["LocaisEstoques"]
    for r in range(2, ws_loc.max_row + 1):
        val = ws_loc.cell(row=r, column=1).value
        if val is not None:
            val_int = int(val)
            if val_int == origem_id:
                nome_origem = str(ws_loc.cell(row=r, column=2).value or "")
            if val_int == destino_id:
                nome_destino = str(ws_loc.cell(row=r, column=2).value or "")
    wb.close()
    
    todos = ler_todos_produtos()
    produtos_origem = [p for p in todos if p["estoque_id"] == origem_id]
    outros_produtos = [p for p in todos if p["estoque_id"] != origem_id]
    
    if not produtos_origem:
        return True, "Nao ha produtos no estoque de origem para transferir."
        
    # Mapear todos para o estoque de destino
    for p in produtos_origem:
        p["estoque_id"] = destino_id
        
    # Salvar tudo
    salvar_produtos_totais(outros_produtos + produtos_origem)
    
    # Log de historico no local de destino
    registrar_movimentacao_historico(
        id_prod=0,
        nome_prod="Multiplos Produtos",
        operacao="Transferencia Geral",
        quantidade_alterada=0,
        anterior=0,
        atual=0,
        motivo=f"Transferidos {len(produtos_origem)} produtos do local '{nome_origem}' para '{nome_destino}'.",
        estoque_id=destino_id
    )
    
    # Log de historico no local de origem
    registrar_movimentacao_historico(
        id_prod=0,
        nome_prod="Multiplos Produtos",
        operacao="Transferencia Geral",
        quantidade_alterada=0,
        anterior=0,
        atual=0,
        motivo=f"Todos os {len(produtos_origem)} produtos foram transferidos para o local '{nome_destino}'.",
        estoque_id=origem_id
    )
    
    return True, "Produtos transferidos com sucesso!"

# ==========================================================================
# GERENCIAMENTO DE PRODUTOS (FILTRADO POR ESTOQUE ID)
# ==========================================================================

def ler_todos_produtos():
    """Lê absolutamente todos os produtos de todas as contas no Excel."""
    inicializar_arquivo()
    produtos = []
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL, data_only=True)
    ws = wb["Produtos"]
    
    for row in range(2, ws.max_row + 1):
        id_val = ws.cell(row=row, column=1).value
        if id_val is None:
            continue
            
        try:
            qty = int(ws.cell(row=row, column=4).value or 0)
        except ValueError:
            qty = 0
            
        try:
            preco = float(ws.cell(row=row, column=5).value or 0.0)
        except ValueError:
            preco = 0.0
            
        try:
            est_min = int(ws.cell(row=row, column=7).value or 5)
        except ValueError:
            est_min = 5
            
        try:
            est_id = int(ws.cell(row=row, column=9).value or 0)
        except ValueError:
            est_id = 0
            
        prod = {
            "id": int(id_val),
            "nome": str(ws.cell(row=row, column=2).value or "").strip(),
            "categoria": str(ws.cell(row=row, column=3).value or "Sem Categoria").strip(),
            "quantidade": qty,
            "preco_unitario": preco,
            "valor_total": qty * preco,
            "estoque_minimo": est_min,
            "localizacao": str(ws.cell(row=row, column=8).value or "").strip(),
            "estoque_id": est_id
        }
        produtos.append(prod)
        
    wb.close()
    return produtos

def ler_produtos(estoque_id):
    """Retorna apenas os produtos vinculados ao estoque informado."""
    todos = ler_todos_produtos()
    return [p for p in todos if p["estoque_id"] == int(estoque_id)]

def salvar_produtos_totais(todos_produtos):
    """Sobrescreve a tabela inteira do Excel com a lista combinada de produtos."""
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL)
    ws = wb["Produtos"]
    
    # Limpar dados antigos mantendo cabeçalho
    while ws.max_row > 1:
        ws.delete_rows(2)
        
    for prod in todos_produtos:
        valor_total = prod["quantidade"] * prod["preco_unitario"]
        ws.append([
            prod["id"],
            prod["nome"],
            prod["categoria"],
            prod["quantidade"],
            prod["preco_unitario"],
            valor_total,
            prod["estoque_minimo"],
            prod["localizacao"],
            prod["estoque_id"]
        ])
        
    for col in ws.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)
        
    wb.save(ARQUIVO_EXCEL)
    wb.close()

def salvar_produtos_lista(produtos_filtrados, estoque_id):
    """Salva a lista de produtos de um estoque mantendo os produtos de outros estoques intactos."""
    estoque_id = int(estoque_id)
    todos = ler_todos_produtos()
    # Mantém produtos dos outros depósitos
    outros = [p for p in todos if p["estoque_id"] != estoque_id]
    # Combina e salva
    combinados = outros + produtos_filtrados
    salvar_produtos_totais(combinados)

def obter_proximo_id():
    todos = ler_todos_produtos()
    if not todos:
        return 1
    return max(p["id"] for p in todos) + 1

def cadastrar_produto(nome, categoria, quantidade, preco_unitario, estoque_minimo, localizacao, estoque_id):
    """Cadastra um produto vinculado ao estoque especificado."""
    estoque_id = int(estoque_id)
    # Lista ativa daquele estoque
    produtos_local = ler_produtos(estoque_id)
    
    # ID global incremental para não colidir
    proximo_id = obter_proximo_id()
    
    quantidade = max(0, int(quantidade or 0))
    preco_unitario = max(0.0, float(preco_unitario or 0.0))
    estoque_minimo = max(0, int(estoque_minimo or 5))
    
    novo_prod = {
        "id": proximo_id,
        "nome": nome.strip(),
        "categoria": categoria.strip() or "Sem Categoria",
        "quantidade": quantidade,
        "preco_unitario": preco_unitario,
        "valor_total": quantidade * preco_unitario,
        "estoque_minimo": estoque_minimo,
        "localizacao": localizacao.strip(),
        "estoque_id": estoque_id
    }
    
    produtos_local.append(novo_prod)
    salvar_produtos_lista(produtos_local, estoque_id)
    
    # Log no histórico de movimentação
    registrar_movimentacao_historico(
        id_prod=proximo_id,
        nome_prod=nome.strip(),
        operacao="Cadastro Inicial",
        quantidade_alterada=quantidade,
        anterior=0,
        atual=quantidade,
        motivo="Cadastro de novo produto no sistema",
        estoque_id=estoque_id
    )
    return novo_prod

def atualizar_produto_detalhes(id_prod, nome, categoria, preco_unitario, estoque_minimo, localizacao, estoque_id):
    """Atualiza os dados de cadastro básico do produto sem alterar quantidades."""
    estoque_id = int(estoque_id)
    produtos_local = ler_produtos(estoque_id)
    atualizado = False
    
    for prod in produtos_local:
        if prod["id"] == int(id_prod):
            prod["nome"] = nome.strip()
            prod["categoria"] = categoria.strip() or "Sem Categoria"
            prod["preco_unitario"] = max(0.0, float(preco_unitario or 0.0))
            prod["estoque_minimo"] = max(0, int(estoque_minimo or 5))
            prod["localizacao"] = localizacao.strip()
            prod["valor_total"] = prod["quantidade"] * prod["preco_unitario"]
            atualizado = True
            break
            
    if atualizado:
        salvar_produtos_lista(produtos_local, estoque_id)
        registrar_movimentacao_historico(
            id_prod=id_prod,
            nome_prod=nome.strip(),
            operacao="Alteracao de Cadastro",
            quantidade_alterada=0,
            anterior=0,
            atual=0,
            motivo="Atualizacao de dados basicos do produto",
            estoque_id=estoque_id
        )
        return True
    return False

def excluir_produto(id_prod, estoque_id):
    """Exclui o produto mantendo a integridade dos outros locais."""
    estoque_id = int(estoque_id)
    produtos_local = ler_produtos(estoque_id)
    
    filtrados = [p for p in produtos_local if p["id"] != int(id_prod)]
    prod_excluido = next((p for p in produtos_local if p["id"] == int(id_prod)), None)
    
    if len(filtrados) < len(produtos_local):
        salvar_produtos_lista(filtrados, estoque_id)
        if prod_excluido:
            registrar_movimentacao_historico(
                id_prod=id_prod,
                nome_prod=prod_excluido["nome"],
                operacao="Exclusao",
                quantidade_alterada=prod_excluido["quantidade"],
                anterior=prod_excluido["quantidade"],
                atual=0,
                motivo="Remocao do produto do sistema",
                estoque_id=estoque_id
            )
        return True
    return False

def registrar_entrada_saida(id_prod, tipo, quantidade_movimentada, motivo, estoque_id):
    """Lança movimentações físicas filtradas pelo local de estoque ativo."""
    estoque_id = int(estoque_id)
    produtos_local = ler_produtos(estoque_id)
    produto = next((p for p in produtos_local if p["id"] == int(id_prod)), None)
    
    if not produto:
        return False, "Produto nao encontrado."
        
    quantidade_movimentada = max(1, int(quantidade_movimentada))
    anterior = produto["quantidade"]
    
    if tipo == "Entrada":
        novo_total = anterior + quantidade_movimentada
        operacao = "Entrada"
    elif tipo == "Saída":
        if anterior < quantidade_movimentada:
            return False, f"Estoque insuficiente. Disponivel: {anterior} unidades."
        novo_total = anterior - quantidade_movimentada
        operacao = "Saída"
    else:
        return False, "Operacao invalida."
        
    produto["quantidade"] = novo_total
    produto["valor_total"] = novo_total * produto["preco_unitario"]
    
    salvar_produtos_lista(produtos_local, estoque_id)
    
    registrar_movimentacao_historico(
        id_prod=id_prod,
        nome_prod=produto["nome"],
        operacao=operacao,
        quantidade_alterada=quantidade_movimentada,
        anterior=anterior,
        atual=novo_total,
        motivo=motivo.strip() or f"Movimentacao de {operacao.lower()}",
        estoque_id=estoque_id
    )
    return True, "Sucesso"

def transferir_produto_individual(id_prod, quantidade, origem_id, destino_id, motivo):
    """Transfere uma quantidade específica de um produto de um local de estoque para outro."""
    inicializar_arquivo()
    id_prod = int(id_prod)
    quantidade = int(quantidade)
    origem_id = int(origem_id)
    destino_id = int(destino_id)
    motivo = motivo.strip()
    
    if quantidade <= 0:
        return False, "A quantidade para transferencia deve ser maior que zero."
        
    if origem_id == destino_id:
        return False, "O estoque de origem nao pode ser igual ao de destino."
        
    # 1. Carrega todos os produtos
    todos = ler_todos_produtos()
    
    # 2. Localiza o produto na origem
    prod_origem = next((p for p in todos if p["id"] == id_prod and p["estoque_id"] == origem_id), None)
    if not prod_origem:
        return False, "Produto de origem nao encontrado no local ativo."
        
    if prod_origem["quantidade"] < quantidade:
        return False, f"Estoque insuficiente na origem. Disponivel: {prod_origem['quantidade']} unidades."
        
    # 3. Localiza se existe o produto no destino (mesmo nome, case-insensitive)
    nome_prod_busca = prod_origem["nome"].strip().lower()
    prod_destino = next((p for p in todos if p["nome"].strip().lower() == nome_prod_busca and p["estoque_id"] == destino_id), None)
    
    origem_anterior = prod_origem["quantidade"]
    origem_atual = origem_anterior - quantidade
    
    # Atualiza saldo na origem
    prod_origem["quantidade"] = origem_atual
    prod_origem["valor_total"] = origem_atual * prod_origem["preco_unitario"]
    
    destino_anterior = 0
    destino_atual = quantidade
    destino_id_prod = 0
    
    if prod_destino:
        # Produto existe no destino, apenas adiciona
        destino_anterior = prod_destino["quantidade"]
        destino_atual = destino_anterior + quantidade
        prod_destino["quantidade"] = destino_atual
        prod_destino["valor_total"] = destino_atual * prod_destino["preco_unitario"]
        destino_id_prod = prod_destino["id"]
    else:
        # Produto nao existe no destino, cria nova linha
        destino_id_prod = max([p["id"] for p in todos]) + 1 if todos else 1
        novo_prod = {
            "id": destino_id_prod,
            "nome": prod_origem["nome"],
            "categoria": prod_origem["categoria"],
            "quantidade": quantidade,
            "preco_unitario": prod_origem["preco_unitario"],
            "valor_total": quantidade * prod_origem["preco_unitario"],
            "estoque_minimo": prod_origem["estoque_minimo"],
            "localizacao": prod_origem["localizacao"],
            "estoque_id": destino_id
        }
        todos.append(novo_prod)
        
    # 4. Salva a lista consolidada
    salvar_produtos_totais(todos)
    
    # 5. Obter nomes dos estoques para o log
    nome_origem = "Local Origem"
    nome_destino = "Local Destino"
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL, data_only=True)
    ws_loc = wb["LocaisEstoques"]
    for r in range(2, ws_loc.max_row + 1):
        val = ws_loc.cell(row=r, column=1).value
        if val is not None:
            val_int = int(val)
            if val_int == origem_id:
                nome_origem = str(ws_loc.cell(row=r, column=2).value or "")
            if val_int == destino_id:
                nome_destino = str(ws_loc.cell(row=r, column=2).value or "")
    wb.close()
    
    # 6. Gravar Histórico na origem (Saída)
    motivo_origem = f"Transferido {quantidade} un. para '{nome_destino}'. Motivo: {motivo}"
    registrar_movimentacao_historico(
        id_prod=id_prod,
        nome_prod=prod_origem["nome"],
        operacao="Saída",
        quantidade_alterada=quantidade,
        anterior=origem_anterior,
        atual=origem_atual,
        motivo=motivo_origem,
        estoque_id=origem_id
    )
    
    # 7. Gravar Histórico no destino (Entrada)
    motivo_destino = f"Recebido {quantidade} un. de '{nome_origem}'. Motivo: {motivo}"
    registrar_movimentacao_historico(
        id_prod=destino_id_prod,
        nome_prod=prod_origem["nome"],
        operacao="Entrada",
        quantidade_alterada=quantidade,
        anterior=destino_anterior,
        atual=destino_atual,
        motivo=motivo_destino,
        estoque_id=destino_id
    )
    
    return True, "Sucesso"

# ==========================================================================
# HISTÓRICO DE MOVIMENTAÇÕES
# ==========================================================================

def registrar_movimentacao_historico(id_prod, nome_prod, operacao, quantidade_alterada, anterior, atual, motivo, estoque_id):
    """Grava histórico com registro do Estoque ID."""
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL)
    ws = wb["Historico"]
    
    data_hora = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
    ws.append([
        data_hora,
        int(id_prod),
        nome_prod,
        operacao,
        int(quantidade_alterada),
        int(anterior),
        int(atual),
        motivo,
        int(estoque_id)
    ])
    
    for col in ws.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)
        
    wb.save(ARQUIVO_EXCEL)
    wb.close()

def ler_historico(estoque_id):
    """Retorna apenas o histórico de movimentações daquele estoque específico."""
    inicializar_arquivo()
    historico = []
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL, data_only=True)
    ws = wb["Historico"]
    
    estoque_id = int(estoque_id)
    
    for row in range(2, ws.max_row + 1):
        data_val = ws.cell(row=row, column=1).value
        if data_val is None:
            continue
            
        try:
            row_est_id = int(ws.cell(row=row, column=9).value or 0)
        except ValueError:
            row_est_id = 0
            
        if row_est_id == estoque_id:
            hist = {
                "data_hora": str(data_val),
                "id_prod": int(ws.cell(row=row, column=2).value or 0),
                "nome_prod": str(ws.cell(row=row, column=3).value or "").strip(),
                "operacao": str(ws.cell(row=row, column=4).value or "").strip(),
                "quantidade_alterada": int(ws.cell(row=row, column=5).value or 0),
                "anterior": int(ws.cell(row=row, column=6).value or 0),
                "atual": int(ws.cell(row=row, column=7).value or 0),
                "motivo": str(ws.cell(row=row, column=8).value or "").strip()
            }
            historico.append(hist)
            
    wb.close()
    return historico[::-1]

# ==========================================================================
# GERENCIAMENTO DE USUÁRIOS
# ==========================================================================

def ler_usuarios():
    inicializar_arquivo()
    usuarios = {}
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL, data_only=True)
    ws = wb["Usuarios"]
    for row in range(2, ws.max_row + 1):
        user = ws.cell(row=row, column=1).value
        senha = ws.cell(row=row, column=2).value
        if user:
            usuarios[str(user).strip().lower()] = str(senha or "")
    wb.close()
    return usuarios

def validar_usuario(usuario, senha):
    usuarios = ler_usuarios()
    usuario_key = str(usuario).strip().lower()
    if usuario_key in usuarios:
        return usuarios[usuario_key] == str(senha)
    return False

def cadastrar_usuario(usuario, senha):
    inicializar_arquivo()
    usuario = str(usuario).strip()
    usuario_key = usuario.lower()
    
    if not usuario or not senha:
        return False, "Usuario e senha nao podem ser vazios."
        
    usuarios = ler_usuarios()
    if usuario_key in usuarios:
        return False, "Este nome de usuario ja esta sendo usado."
        
    wb = openpyxl.load_workbook(ARQUIVO_EXCEL)
    ws = wb["Usuarios"]
    ws.append([usuario, str(senha)])
    
    for col in ws.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = openpyxl.utils.get_column_letter(col[0].column)
        ws.column_dimensions[col_letter].width = max(max_len + 3, 12)
        
    wb.save(ARQUIVO_EXCEL)
    wb.close()
    return True, "Cadastro realizado com sucesso!"
