import os
import threading
import time
import webbrowser
from flask import Flask, jsonify, request, send_from_directory
import db_manager

app = Flask(__name__, static_folder='static', static_url_path='')

@app.route('/')
def index():
    """Servir a página inicial do sistema."""
    return app.send_static_file('index.html')

# ==========================================================================
# ROTAS DE LOCAIS DE ESTOQUE (WAREHOUSES)
# ==========================================================================

@app.route('/api/estoques', methods=['GET'])
def obter_estoques():
    """Retorna os locais de estoque pertencentes a um usuário."""
    try:
        usuario = request.args.get('usuario')
        if not usuario:
            return jsonify({"erro": "Usuario e obrigatorio."}), 400
        estoques = db_manager.ler_estoques(usuario)
        return jsonify(estoques)
    except Exception as e:
        return jsonify({"erro": f"Erro ao ler locais de estoque: {str(e)}"}), 500

@app.route('/api/estoques', methods=['POST'])
def criar_estoque():
    """Cadastra um novo local de estoque para o usuário conectado."""
    try:
        dados = request.json
        if not dados or 'nome' not in dados or 'usuario' not in dados:
            return jsonify({"erro": "Nome do estoque e usuario sao obrigatorios."}), 400
            
        nome = dados['nome']
        usuario = dados['usuario']
        
        sucesso, resultado = db_manager.cadastrar_estoque(nome, usuario)
        if sucesso:
            return jsonify(resultado), 201
        else:
            return jsonify({"erro": resultado}), 400
    except Exception as e:
        return jsonify({"erro": f"Erro ao criar local de estoque: {str(e)}"}), 500

@app.route('/api/estoques/<int:id_est>', methods=['PUT'])
def atualizar_estoque(id_est):
    """Renomeia um local de estoque."""
    try:
        dados = request.json
        if not dados or 'nome' not in dados:
            return jsonify({"erro": "Nome do estoque e obrigatorio."}), 400
            
        nome = dados['nome']
        sucesso, msg = db_manager.editar_estoque(id_est, nome)
        if sucesso:
            return jsonify({"mensagem": msg})
        else:
            return jsonify({"erro": msg}), 404
    except Exception as e:
        return jsonify({"erro": f"Erro ao renomear local de estoque: {str(e)}"}), 500

@app.route('/api/estoques/<int:id_est>', methods=['DELETE'])
def excluir_estoque(id_est):
    """Exclui um local de estoque (e lida com seus produtos)."""
    try:
        acao = request.args.get('acao')
        if not acao:
            return jsonify({"erro": "Acao e obrigatoria (apagar_tudo ou mover_produtos)."}), 400
            
        destino_id = request.args.get('destino_id')
        if acao == 'mover_produtos' and not destino_id:
            return jsonify({"erro": "ID do estoque de destino e obrigatorio para mover produtos."}), 400
            
        sucesso, msg = db_manager.excluir_estoque(id_est, acao, destino_id)
        if sucesso:
            return jsonify({"mensagem": msg})
        else:
            return jsonify({"erro": msg}), 404
    except Exception as e:
        return jsonify({"erro": f"Erro ao excluir local de estoque: {str(e)}"}), 500

@app.route('/api/estoques/transferir', methods=['POST'])
def transferir_produtos_estoque():
    """Transfere todos os produtos de um local para outro."""
    try:
        dados = request.json
        if not dados or 'origem_id' not in dados or 'destino_id' not in dados:
            return jsonify({"erro": "ID de origem e ID de destino sao obrigatorios."}), 400
            
        origem_id = dados['origem_id']
        destino_id = dados['destino_id']
        
        sucesso, msg = db_manager.transferir_produtos(origem_id, destino_id)
        if sucesso:
            return jsonify({"mensagem": msg})
        else:
            return jsonify({"erro": msg}), 400
    except Exception as e:
        return jsonify({"erro": f"Erro ao transferir produtos: {str(e)}"}), 500

# ==========================================================================
# ROTAS DE PRODUTOS (VINCULADOS A UM ESTOQUE ATIVO)
# ==========================================================================

@app.route('/api/produtos', methods=['GET'])
def obter_produtos():
    """Retorna os produtos filtrados pelo local de estoque ativo."""
    try:
        estoque_id = request.args.get('estoque_id')
        if not estoque_id:
            return jsonify({"erro": "Identificador do estoque (estoque_id) e obrigatorio."}), 400
        produtos = db_manager.ler_produtos(estoque_id)
        return jsonify(produtos)
    except Exception as e:
        return jsonify({"erro": f"Erro ao ler produtos: {str(e)}"}), 500

@app.route('/api/produtos', methods=['POST'])
def criar_produto():
    """Cadastra um novo produto vinculado ao estoque ativo."""
    try:
        dados = request.json
        if not dados or 'nome' not in dados or 'quantidade' not in dados or 'preco_unitario' not in dados or 'estoque_id' not in dados:
            return jsonify({"erro": "Dados obrigatorios ausentes (nome, quantidade, preco_unitario, estoque_id)."}), 400
            
        nome = dados['nome']
        categoria = dados.get('categoria', 'Sem Categoria')
        quantidade = dados['quantidade']
        preco_unitario = dados['preco_unitario']
        estoque_minimo = dados.get('estoque_minimo', 5)
        localizacao = dados.get('localizacao', '')
        estoque_id = dados['estoque_id']
        
        novo_prod = db_manager.cadastrar_produto(
            nome=nome,
            categoria=categoria,
            quantidade=quantidade,
            preco_unitario=preco_unitario,
            estoque_minimo=estoque_minimo,
            localizacao=localizacao,
            estoque_id=estoque_id
        )
        return jsonify(novo_prod), 201
    except Exception as e:
        return jsonify({"erro": f"Erro ao cadastrar produto: {str(e)}"}), 500

@app.route('/api/produtos/<int:id_prod>', methods=['PUT'])
def atualizar_produto(id_prod):
    """Atualiza as informações básicas de um produto."""
    try:
        dados = request.json
        if not dados or 'nome' not in dados or 'preco_unitario' not in dados or 'estoque_id' not in dados:
            return jsonify({"erro": "Dados obrigatorios ausentes (nome, preco_unitario, estoque_id)."}), 400
            
        sucesso = db_manager.atualizar_produto_detalhes(
            id_prod=id_prod,
            nome=dados['nome'],
            categoria=dados.get('categoria', 'Sem Categoria'),
            preco_unitario=dados['preco_unitario'],
            estoque_minimo=dados.get('estoque_minimo', 5),
            localizacao=dados.get('localizacao', ''),
            estoque_id=dados['estoque_id']
        )
        
        if sucesso:
            return jsonify({"mensagem": "Produto atualizado com sucesso!"})
        else:
            return jsonify({"erro": "Produto não encontrado."}), 404
    except Exception as e:
        return jsonify({"erro": f"Erro ao atualizar produto: {str(e)}"}), 500

@app.route('/api/produtos/<int:id_prod>', methods=['DELETE'])
def deletar_produto(id_prod):
    """Exclui um produto do estoque ativo."""
    try:
        estoque_id = request.args.get('estoque_id')
        if not estoque_id:
            return jsonify({"erro": "ID do estoque e obrigatorio."}), 400
            
        sucesso = db_manager.excluir_produto(id_prod, estoque_id)
        if sucesso:
            return jsonify({"mensagem": "Produto excluido com sucesso!"})
        else:
            return jsonify({"erro": "Produto não encontrado neste estoque."}), 404
    except Exception as e:
        return jsonify({"erro": f"Erro ao excluir produto: {str(e)}"}), 500

# ==========================================================================
# ROTAS DE MOVIMENTAÇÕES E HISTÓRICO
# ==========================================================================

@app.route('/api/movimentacao', methods=['POST'])
def lancar_movimentacao():
    """Lança entrada, saída ou transferência de mercadoria entre locais."""
    try:
        dados = request.json
        if not dados or 'id_prod' not in dados or 'tipo' not in dados or 'quantidade' not in dados or 'estoque_id' not in dados:
            return jsonify({"erro": "Dados obrigatorios ausentes (id_prod, tipo, quantidade, estoque_id)."}), 400
            
        id_prod = dados['id_prod']
        tipo = dados['tipo']
        quantidade = dados['quantidade']
        motivo = dados.get('motivo', '')
        estoque_id = dados['estoque_id']
        
        if tipo == "Transferência":
            destino_id = dados.get('destino_id')
            if not destino_id:
                return jsonify({"erro": "ID do estoque de destino e obrigatorio para transferencia."}), 400
                
            sucesso, mensagem = db_manager.transferir_produto_individual(
                id_prod=id_prod,
                quantidade=quantidade,
                origem_id=estoque_id,
                destino_id=destino_id,
                motivo=motivo
            )
        else:
            sucesso, mensagem = db_manager.registrar_entrada_saida(
                id_prod=id_prod,
                tipo=tipo,
                quantidade_movimentada=quantidade,
                motivo=motivo,
                estoque_id=estoque_id
            )
        
        if sucesso:
            return jsonify({"mensagem": "Movimentacao registrada com sucesso!"})
        else:
            return jsonify({"erro": mensagem}), 400
    except Exception as e:
        return jsonify({"erro": f"Erro ao lancar movimentacao: {str(e)}"}), 500

@app.route('/api/historico', methods=['GET'])
def obter_historico():
    """Retorna o histórico de auditoria filtrado pelo estoque ativo."""
    try:
        estoque_id = request.args.get('estoque_id')
        if not estoque_id:
            return jsonify({"erro": "ID do estoque e obrigatorio."}), 400
        historico = db_manager.ler_historico(estoque_id)
        return jsonify(historico)
    except Exception as e:
        return jsonify({"erro": f"Erro ao ler historico: {str(e)}"}), 500

# ==========================================================================
# ROTAS DE AUTENTICAÇÃO E CADASTRO
# ==========================================================================

@app.route('/api/login', methods=['POST'])
def login():
    """Valida o login do usuário."""
    try:
        dados = request.json
        if not dados or 'usuario' not in dados or 'senha' not in dados:
            return jsonify({"erro": "Usuario e senha sao obrigatorios."}), 400
            
        usuario = dados['usuario']
        senha = dados['senha']
        
        if db_manager.validar_usuario(usuario, senha):
            return jsonify({"sucesso": True, "usuario": usuario, "mensagem": "Login realizado com sucesso!"})
        else:
            return jsonify({"erro": "Nome de usuario ou senha incorretos."}), 401
    except Exception as e:
        return jsonify({"erro": f"Erro ao autenticar: {str(e)}"}), 500

@app.route('/api/cadastro', methods=['POST'])
def cadastrar():
    """Cadastra um novo usuário no sistema."""
    try:
        dados = request.json
        if not dados or 'usuario' not in dados or 'senha' not in dados:
            return jsonify({"erro": "Usuario e senha sao obrigatorios."}), 400
            
        usuario = dados['usuario']
        senha = dados['senha']
        
        sucesso, msg = db_manager.cadastrar_usuario(usuario, senha)
        if sucesso:
            return jsonify({"mensagem": msg}), 201
        else:
            return jsonify({"erro": msg}), 400
    except Exception as e:
        return jsonify({"erro": f"Erro ao realizar cadastro: {str(e)}"}), 500

# ==========================================================================
# INTEGRAÇÃO COM WINDOWS EXCEL
# ==========================================================================

@app.route('/api/abrir-excel', methods=['POST'])
def abrir_excel():
    """Abre o arquivo Excel no computador do usuário."""
    try:
        caminho = os.path.abspath(db_manager.ARQUIVO_EXCEL)
        if os.path.exists(caminho):
            os.startfile(caminho)
            return jsonify({"mensagem": "A planilha do Excel está sendo aberta!"})
        else:
            return jsonify({"erro": "O arquivo Excel ainda não foi criado. Acesse o sistema e gere algum dado primeiro."}), 404
    except Exception as e:
        return jsonify({"erro": f"Não foi possível abrir o arquivo Excel automaticamente: {str(e)}"}), 500

def abrir_navegador():
    time.sleep(1.5)
    webbrowser.open_new("http://127.0.0.1:5000")

if __name__ == '__main__':
    db_manager.inicializar_arquivo()
    threading.Thread(target=abrir_navegador, daemon=True).start()
    
    print("Iniciando o servidor do estoque...")
    print("Abra seu navegador em: http://127.0.0.1:5000")
    
    app.run(host='127.0.0.1', port=5000, debug=False)
