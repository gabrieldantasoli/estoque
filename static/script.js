// ==========================================================================
// LÓGICA E INTEGRAÇÃO - ESTOQUE PRÁTICO
// ==========================================================================

// Estado global do aplicativo
let produtosGlobais = [];
let historicoGlobal = [];
let listaEstoques = [];
let idEstoqueAtivo = null;

let chartCategoriasInstance = null;
let chartProdutosInstance = null;

// Elementos da Interface
const toast = document.getElementById('toast');
const toastMensagem = document.getElementById('toastMensagem');

// Ao carregar a página
document.addEventListener('DOMContentLoaded', () => {
    inicializarNavegacao();
    configurarEventosModais();
    configurarFormularios();
    configurarFiltros();
    configurarBotoesExcel();
    configurarLogout();
    configurarSelecaoEstoque();
    configurarFormularioEstoque();
    
    // Novas Configurações de Estoque
    configurarFormularioEditarEstoque();
    configurarFormularioExcluirEstoque();
    configurarFormularioTransferirProdutos();
    
    document.getElementById('btnCriarEstoqueTelaLocais').addEventListener('click', () => {
        abrirModalCriarEstoque(false);
    });
    
    // Verificar sessão de usuário para exibir login ou painel
    verificarSessaoUsuario();
    
    // Configurar botão de Novo Produto no Cabeçalho
    document.getElementById('btnNovoProdutoHeader').addEventListener('click', () => {
        abrirModalProduto();
    });
});

/* ==========================================================================
   SISTEMA DE NAVEGAÇÃO
   ========================================================================== */
function inicializarNavegacao() {
    const navItems = document.querySelectorAll('.nav-item');
    const sections = document.querySelectorAll('.content-section');
    const pageTitle = document.getElementById('page-title');
    const pageSubtitle = document.getElementById('page-subtitle');
    const btnNovoProd = document.getElementById('btnNovoProdutoHeader');
    
    const subtitulos = {
        dashboard: "Acompanhe a saúde financeira e física do seu inventário.",
        produtos: "Consulte, pesquise e ajuste as informações de seus itens estocados.",
        movimentacoes: "Consulte o histórico de auditoria de compras, vendas e ajustes de estoque.",
        locais: "Configure e gerencie suas lojas, depósitos e migração de mercadorias."
    };

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const target = item.getAttribute('data-target');
            
            navItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            
            sections.forEach(sec => sec.classList.remove('active'));
            document.getElementById(`section-${target}`).classList.add('active');
            
            pageTitle.textContent = item.textContent.trim();
            pageSubtitle.textContent = subtitulos[target] || "";
            
            if (target === 'produtos') {
                btnNovoProd.style.display = 'inline-flex';
            } else {
                btnNovoProd.style.display = 'none';
            }
            
            if (target === 'locais') {
                renderizarTelaLocais();
            }
            
            lucide.createIcons();
        });
    });
    
    btnNovoProd.style.display = 'none';
}

/* ==========================================================================
   ALERTA DE TOAST (MENSAGENS FLUTUANTES)
   ========================================================================== */
function mostrarToast(mensagem, tipo = 'success') {
    toastMensagem.textContent = mensagem;
    toast.className = `toast active ${tipo}`;
    
    let iconName = 'check-circle';
    if (tipo === 'error') iconName = 'x-circle';
    if (tipo === 'info') iconName = 'info';
    
    toast.innerHTML = `<i data-lucide="${iconName}"></i> <span>${mensagem}</span>`;
    lucide.createIcons();

    setTimeout(() => {
        toast.classList.remove('active');
    }, 4000);
}

/* ==========================================================================
   GERENCIAMENTO DE LOCAIS DE ESTOQUE (WAREHOUSES)
   ========================================================================== */

async function carregarEstoquesUsuario() {
    const usuario = localStorage.getItem('usuarioLogado');
    if (!usuario) return;
    
    try {
        const res = await fetch(`/api/estoques?usuario=${encodeURIComponent(usuario)}`);
        
        let data = [];
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            data = await res.json();
        } else {
            throw new Error("Erro de resposta do servidor (HTML).");
        }
        
        if (res.ok) {
            listaEstoques = data;
            atualizarDropdownEstoques();
            
            // Se estiver na tela de locais, atualiza a tabela de locais também
            const sectionLocais = document.getElementById('section-locais');
            if (sectionLocais && sectionLocais.classList.contains('active')) {
                renderizarTelaLocais();
            }
            
            if (listaEstoques.length === 0) {
                abrirModalCriarEstoque(true); // Modo forçado (noclose)
            } else {
                const salvoId = localStorage.getItem('idEstoqueAtivo');
                const existeNaLista = listaEstoques.some(e => e.id == salvoId);
                
                if (salvoId && existeNaLista) {
                    idEstoqueAtivo = parseInt(salvoId);
                } else {
                    idEstoqueAtivo = listaEstoques[0].id;
                    localStorage.setItem('idEstoqueAtivo', idEstoqueAtivo);
                }
                
                document.getElementById('selectEstoqueAtivo').value = idEstoqueAtivo;
                carregarDados();
            }
        } else {
            throw new Error(data.erro || "Falha ao obter locais de estoque.");
        }
    } catch (error) {
        console.error(error);
        mostrarToast("Erro ao carregar locais de estoque. Verifique o servidor.", "error");
    }
}

function atualizarDropdownEstoques() {
    const select = document.getElementById('selectEstoqueAtivo');
    select.innerHTML = '';
    
    listaEstoques.forEach(est => {
        const opt = document.createElement('option');
        opt.value = est.id;
        opt.textContent = est.nome;
        select.appendChild(opt);
    });
}

function configurarSelecaoEstoque() {
    const select = document.getElementById('selectEstoqueAtivo');
    select.addEventListener('change', (e) => {
        idEstoqueAtivo = parseInt(e.target.value);
        localStorage.setItem('idEstoqueAtivo', idEstoqueAtivo);
        carregarDados();
    });
    
    const btnCriar = document.getElementById('btnCriarEstoque');
    btnCriar.addEventListener('click', () => {
        abrirModalCriarEstoque(false);
    });
}

function abrirModalCriarEstoque(forcado = false) {
    const btnFechar = document.getElementById('btnFecharModalEstoque');
    const btnCancelar = document.getElementById('btnCancelarModalEstoque');
    const titulo = document.getElementById('modalEstoqueTitulo');
    const form = document.getElementById('formCriarEstoque');
    
    form.reset();
    
    if (forcado) {
        btnFechar.style.display = 'none';
        btnCancelar.style.display = 'none';
        titulo.textContent = 'Crie seu Primeiro Local de Estoque';
    } else {
        btnFechar.style.display = 'block';
        btnCancelar.style.display = 'block';
        titulo.textContent = 'Criar Novo Local de Estoque';
    }
    
    abrirModal('modalCriarEstoque');
}

function configurarFormularioEstoque() {
    const form = document.getElementById('formCriarEstoque');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const nome = document.getElementById('novoEstoqueNome').value.trim();
        const usuario = localStorage.getItem('usuarioLogado');
        
        if (!nome || !usuario) return;
        
        try {
            const res = await fetch('/api/estoques', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nome, usuario })
            });
            
            let data = {};
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                throw new Error("Erro de resposta do servidor (HTML).");
            }
            
            if (res.ok) {
                mostrarToast(`Local "${nome}" criado com sucesso!`);
                fecharModal('modalCriarEstoque');
                
                listaEstoques.push(data);
                idEstoqueAtivo = data.id;
                localStorage.setItem('idEstoqueAtivo', idEstoqueAtivo);
                
                atualizarDropdownEstoques();
                document.getElementById('selectEstoqueAtivo').value = idEstoqueAtivo;
                
                carregarDados();
                
                // Se estiver na tela de locais, atualiza
                renderizarTelaLocais();
            } else {
                throw new Error(data.erro || "Falha ao criar local.");
            }
        } catch (error) {
            mostrarToast(error.message, "error");
        }
    });
}

/* ==========================================================================
   TELA 5: TELA DE GERENCIAMENTO DE LOCAIS (NOVO)
   ========================================================================== */
function renderizarTelaLocais() {
    const corpoTabela = document.getElementById('corpoTabelaLocais');
    corpoTabela.innerHTML = '';

    if (listaEstoques.length === 0) {
        corpoTabela.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted" style="padding: 40px;">
                    <i data-lucide="map-pin" style="width: 32px; height: 32px; margin-bottom: 8px; color: #94a3b8;"></i>
                    <p>Nenhum local de estoque cadastrado.</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }

    listaEstoques.forEach(est => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>#${est.id}</strong></td>
            <td><strong>${est.nome}</strong> ${est.id == idEstoqueAtivo ? '<span class="badge badge-success" style="margin-left: 8px;">Ativo</span>' : ''}</td>
            <td><span class="badge badge-info">${est.criador}</span></td>
            <td class="text-center">
                <div class="action-buttons-group" style="justify-content: center;">
                    <button class="btn-icon btn-icon-edit" title="Editar Nome" onclick="abrirModalEditarEstoque(${est.id})">
                        <i data-lucide="pencil"></i>
                    </button>
                    <button class="btn-icon btn-icon-transfer" title="Mover Produtos para Outro Local" onclick="abrirModalTransferirProdutos(${est.id})">
                        <i data-lucide="arrow-right-left"></i>
                    </button>
                    <button class="btn-icon btn-icon-delete" title="Excluir Local" onclick="abrirModalExcluirEstoque(${est.id})">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </td>
        `;
        corpoTabela.appendChild(tr);
    });
    lucide.createIcons();
}

// 1. EDITAR NOME DO ESTOQUE
function abrirModalEditarEstoque(id) {
    const est = listaEstoques.find(e => e.id === id);
    if (!est) return;

    document.getElementById('editEstoqueId').value = est.id;
    document.getElementById('editEstoqueNome').value = est.nome;
    
    abrirModal('modalEditarEstoque');
}

function configurarFormularioEditarEstoque() {
    const form = document.getElementById('formEditarEstoque');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = document.getElementById('editEstoqueId').value;
        const nome = document.getElementById('editEstoqueNome').value.trim();
        
        if (!nome || !id) return;
        
        try {
            const res = await fetch(`/api/estoques/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nome })
            });
            
            let data = {};
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                throw new Error("Erro de resposta do servidor (HTML).");
            }
            
            if (res.ok) {
                mostrarToast("Local de estoque renomeado com sucesso!");
                fecharModal('modalEditarEstoque');
                
                // Atualizar na memória
                const est = listaEstoques.find(e => e.id == id);
                if (est) est.nome = nome;
                
                atualizarDropdownEstoques();
                document.getElementById('selectEstoqueAtivo').value = idEstoqueAtivo;
                
                carregarDados();
                renderizarTelaLocais();
            } else {
                throw new Error(data.erro || "Falha ao renomear local.");
            }
        } catch (error) {
            mostrarToast(error.message, "error");
        }
    });
}

// 2. EXCLUIR LOCAL DE ESTOQUE
function abrirModalExcluirEstoque(id) {
    // Validação: não permitir excluir o último local de estoque
    if (listaEstoques.length === 1) {
        mostrarToast("Você não pode excluir o seu único local de estoque. Crie outro local primeiro.", "error");
        return;
    }

    const est = listaEstoques.find(e => e.id === id);
    if (!est) return;

    document.getElementById('excluirEstoqueId').value = est.id;
    document.getElementById('excluirEstoqueNome').textContent = est.nome;
    
    // Resetar formulário
    document.getElementById('excluirAcaoApagar').checked = true;
    document.getElementById('containerDestinoExclusao').style.display = 'none';
    
    // Carregar opções de destinos (exclui o atual)
    const selectDestino = document.getElementById('selectDestinoExclusao');
    selectDestino.innerHTML = '';
    
    listaEstoques.forEach(other => {
        if (other.id !== id) {
            const opt = document.createElement('option');
            opt.value = other.id;
            opt.textContent = other.nome;
            selectDestino.appendChild(opt);
        }
    });
    
    // Listener de mudança nas opções (mostrar/ocultar dropdown de destino)
    const radios = document.getElementsByName('excluirAcao');
    radios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            if (e.target.value === 'mover_produtos') {
                document.getElementById('containerDestinoExclusao').style.display = 'block';
            } else {
                document.getElementById('containerDestinoExclusao').style.display = 'none';
            }
        });
    });

    abrirModal('modalExcluirEstoqueOpcoes');
}

function configurarFormularioExcluirEstoque() {
    const form = document.getElementById('formExcluirEstoque');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const id = parseInt(document.getElementById('excluirEstoqueId').value);
        const acao = document.querySelector('input[name="excluirAcao"]:checked').value;
        const destinoId = document.getElementById('selectDestinoExclusao').value;
        
        let url = `/api/estoques/${id}?acao=${acao}`;
        if (acao === 'mover_produtos') {
            if (!destinoId) {
                mostrarToast("Selecione um local de destino para mover as mercadorias.", "error");
                return;
            }
            url += `&destino_id=${destinoId}`;
        }
        
        const est = listaEstoques.find(e => e.id === id);
        const nomeEst = est ? est.nome : "Estoque";
        const confirmar = confirm(`Atenção: Tem certeza absoluta que deseja excluir o local "${nomeEst}"? Esta ação é irreversível.`);
        if (!confirmar) return;

        try {
            const res = await fetch(url, {
                method: 'DELETE'
            });
            
            let data = {};
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                throw new Error("Erro de resposta do servidor (HTML).");
            }
            
            if (res.ok) {
                mostrarToast(`Local de estoque "${nomeEst}" excluído com sucesso!`);
                fecharModal('modalExcluirEstoqueOpcoes');
                
                // Remover local da lista
                listaEstoques = listaEstoques.filter(e => e.id !== id);
                
                // Se o estoque excluído era o ativo, muda o ativo para outro restante
                if (idEstoqueAtivo === id) {
                    idEstoqueAtivo = listaEstoques[0].id;
                    localStorage.setItem('idEstoqueAtivo', idEstoqueAtivo);
                }
                
                atualizarDropdownEstoques();
                document.getElementById('selectEstoqueAtivo').value = idEstoqueAtivo;
                
                carregarDados();
                renderizarTelaLocais();
            } else {
                throw new Error(data.erro || "Falha ao excluir local.");
            }
        } catch (error) {
            mostrarToast(error.message, "error");
        }
    });
}

// 3. TRANSFERIR PRODUTOS ENTRE LOCAIS (SEM EXCLUIR)
function abrirModalTransferirProdutos(id) {
    const est = listaEstoques.find(e => e.id === id);
    if (!est) return;

    document.getElementById('transferirOrigemId').value = est.id;
    document.getElementById('transferirOrigemNome').textContent = est.nome;
    
    // Carregar opções de destinos (exclui o atual)
    const selectDestino = document.getElementById('selectDestinoTransferencia');
    selectDestino.innerHTML = '';
    
    listaEstoques.forEach(other => {
        if (other.id !== id) {
            const opt = document.createElement('option');
            opt.value = other.id;
            opt.textContent = other.nome;
            selectDestino.appendChild(opt);
        }
    });
    
    if (selectDestino.children.length === 0) {
        mostrarToast("Você precisa de pelo menos mais um local de estoque para poder transferir mercadorias.", "error");
        return;
    }

    abrirModal('modalTransferirProdutos');
}

function configurarFormularioTransferirProdutos() {
    const form = document.getElementById('formTransferirProdutos');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const origemId = parseInt(document.getElementById('transferirOrigemId').value);
        const destinoId = parseInt(document.getElementById('selectDestinoTransferencia').value);
        
        if (!origemId || !destinoId) return;
        
        const estOrigem = listaEstoques.find(e => e.id === origemId);
        const estDestino = listaEstoques.find(e => e.id === destinoId);
        
        const confirmar = confirm(`Deseja transferir todos os produtos do local "${estOrigem.nome}" para o local "${estDestino.nome}"? Os dois locais continuarão ativos.`);
        if (!confirmar) return;
        
        try {
            const res = await fetch('/api/estoques/transferir', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ origem_id: origemId, destino_id: destinoId })
            });
            
            let data = {};
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                throw new Error("Erro de resposta do servidor (HTML).");
            }
            
            if (res.ok) {
                mostrarToast("Produtos transferidos com sucesso!");
                fecharModal('modalTransferirProdutos');
                
                carregarDados();
                renderizarTelaLocais();
            } else {
                throw new Error(data.erro || "Falha ao transferir produtos.");
            }
        } catch (error) {
            mostrarToast(error.message, "error");
        }
    });
}

/* ==========================================================================
   CARREGAMENTO DE PRODUTOS E HISTÓRICO (FILTRADO POR ESTOQUE)
   ========================================================================== */
async function carregarDados() {
    if (!idEstoqueAtivo) return;
    
    try {
        // Buscar Produtos do estoque ativo
        const resProd = await fetch(`/api/produtos?estoque_id=${idEstoqueAtivo}`);
        
        let dataProd = [];
        let contentType = resProd.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            dataProd = await resProd.json();
        } else {
            throw new Error("Resposta inválida do servidor (HTML).");
        }
        
        if (!resProd.ok) throw new Error(dataProd.erro || "Falha ao obter produtos");
        produtosGlobais = dataProd;
        
        // Buscar Histórico do estoque ativo
        const resHist = await fetch(`/api/historico?estoque_id=${idEstoqueAtivo}`);
        
        let dataHist = [];
        contentType = resHist.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            dataHist = await resHist.json();
        } else {
            throw new Error("Resposta inválida do histórico (HTML).");
        }
        
        if (!resHist.ok) throw new Error(dataHist.erro || "Falha ao obter histórico");
        historicoGlobal = dataHist;
        
        // Atualizar visual
        renderizarPainelGeral();
        filtrarEExibirProdutos();
        filtrarEExibirHistorico();
        atualizarDatalistCategorias();
        
        lucide.createIcons();
    } catch (error) {
        console.error(error);
        mostrarToast(error.message, "error");
    }
}

/* ==========================================================================
   TELA 1: PAINEL GERAL (DASHBOARD)
   ========================================================================== */
function renderizarPainelGeral() {
    let valorTotal = 0;
    let itensTotal = 0;
    let produtosTotal = produtosGlobais.length;
    let alertasTotal = 0;

    produtosGlobais.forEach(prod => {
        valorTotal += prod.valor_total;
        itensTotal += prod.quantidade;
        
        if (prod.quantidade <= prod.estoque_minimo) {
            alertasTotal++;
        }
    });

    document.getElementById('kpi-valor-total').textContent = formatarMoeda(valorTotal);
    document.getElementById('kpi-itens-total').textContent = itensTotal.toLocaleString('pt-BR');
    document.getElementById('kpi-produtos-total').textContent = produtosTotal.toLocaleString('pt-BR');
    
    const kpiAlertasVal = document.getElementById('kpi-alertas-total');
    const kpiAlertasCard = document.getElementById('kpi-alertas-card');
    
    kpiAlertasVal.textContent = alertasTotal;
    
    if (alertasTotal > 0) {
        kpiAlertasCard.classList.add('alert-active');
    } else {
        kpiAlertasCard.classList.remove('alert-active');
    }

    // --- CÁLCULOS DO FLUXO FINANCEIRO ---
    let financeiroEntradas = 0;
    let financeiroSaidas = 0;

    historicoGlobal.forEach(hist => {
        const op = hist.operacao;
        const motivo = (hist.motivo || '').toLowerCase();
        
        // 1. Ignorar transferências
        const ehTransferencia = motivo.includes('transferido') || 
                               motivo.includes('recebido') || 
                               motivo.includes('transferência') || 
                               motivo.includes('transferencia') ||
                               op.includes('Transferencia') ||
                               op.includes('Migracao');
                               
        // 2. Ignorar cargas iniciais (cadastro do produto)
        const ehCadastroInicial = op.includes('Cadastro') || 
                                 op.includes('Inicial') || 
                                 motivo.includes('cadastro') || 
                                 motivo.includes('inicial');
                                 
        if (ehTransferencia || ehCadastroInicial) {
            return;
        }

        // Buscar preço unitário correspondente ao produto no estoque ativo
        const prod = produtosGlobais.find(p => p.id === hist.id_prod);
        // Se o produto foi excluído fisicamente da lista, estimamos o preço em 0
        const preco = prod ? prod.preco_unitario : 0;
        const valorMov = hist.quantidade_alterada * preco;

        if (op === 'Entrada') {
            financeiroEntradas += valorMov;
        } else if (op === 'Saída') {
            financeiroSaidas += valorMov;
        }
    });

    const saldo = financeiroSaidas - financeiroEntradas;

    document.getElementById('financeiro-entradas').textContent = formatarMoeda(financeiroSaidas); // Receita de vendas (saída física de produtos)
    document.getElementById('financeiro-saidas').textContent = formatarMoeda(financeiroEntradas); // Custos de reposição (entrada física de produtos)
    
    const saldoEl = document.getElementById('financeiro-saldo');
    saldoEl.textContent = formatarMoeda(saldo);
    
    if (saldo > 0) {
        saldoEl.style.color = '#10b981'; // Verde
    } else if (saldo < 0) {
        saldoEl.style.color = '#ef4444'; // Vermelho
    } else {
        saldoEl.style.color = 'var(--dark)'; // Neutro
    }
    
    renderizarGraficos();
}

function renderizarGraficos() {
    const categoriasValores = {};
    produtosGlobais.forEach(p => {
        const cat = p.categoria || "Sem Categoria";
        categoriasValores[cat] = (categoriasValores[cat] || 0) + p.valor_total;
    });

    const labelsCategorias = Object.keys(categoriasValores);
    const dadosCategorias = Object.values(categoriasValores);

    if (chartCategoriasInstance) {
        chartCategoriasInstance.destroy();
    }
    
    const ctxCat = document.getElementById('chartCategorias').getContext('2d');
    
    if (labelsCategorias.length === 0) {
        chartCategoriasInstance = new Chart(ctxCat, {
            type: 'doughnut',
            data: {
                labels: ['Nenhum produto cadastrado'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['#cbd5e1']
                }]
            },
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: true, position: 'bottom' } } }
        });
    } else {
        chartCategoriasInstance = new Chart(ctxCat, {
            type: 'doughnut',
            data: {
                labels: labelsCategorias,
                datasets: [{
                    data: dadosCategorias,
                    backgroundColor: ['#2563eb', '#10b981', '#f59e0b', '#7c3aed', '#ec4899', '#14b8a6', '#64748b'],
                    borderWidth: 2,
                    borderColor: '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { font: { family: 'Inter', size: 12 }, usePointStyle: true }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return ` ${context.label}: ${formatarMoeda(context.raw)}`;
                            }
                        }
                    }
                }
            }
        });
    }

    const produtosOrdenados = [...produtosGlobais].sort((a, b) => b.quantidade - a.quantidade).slice(0, 5);
    const labelsProdutos = produtosOrdenados.map(p => p.nome.length > 20 ? p.nome.slice(0, 17) + "..." : p.nome);
    const dadosProdutos = produtosOrdenados.map(p => p.quantidade);

    if (chartProdutosInstance) {
        chartProdutosInstance.destroy();
    }
    
    const ctxProd = document.getElementById('chartProdutos').getContext('2d');
    
    chartProdutosInstance = new Chart(ctxProd, {
        type: 'bar',
        data: {
            labels: labelsProdutos.length === 0 ? ['Sem Produtos'] : labelsProdutos,
            datasets: [{
                label: 'Unidades',
                data: dadosProdutos.length === 0 ? [0] : dadosProdutos,
                backgroundColor: 'rgba(37, 99, 235, 0.85)',
                hoverBackgroundColor: 'var(--primary)',
                borderRadius: 6,
                barThickness: 16
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                x: { grid: { display: false }, ticks: { font: { family: 'Inter' } } },
                y: { grid: { display: false }, ticks: { font: { family: 'Inter', weight: 'bold' } } }
            }
        }
    });
}

/* ==========================================================================
   TELA 2: LISTA DE ESTOQUE (PRODUTOS)
   ========================================================================== */
function configurarFiltros() {
    const inputBusca = document.getElementById('inputBusca');
    const selectCat = document.getElementById('selectFiltroCategoria');
    const inputBuscaHist = document.getElementById('inputBuscaHistorico');

    inputBusca.addEventListener('input', filtrarEExibirProdutos);
    selectCat.addEventListener('change', filtrarEExibirProdutos);
    inputBuscaHist.addEventListener('input', filtrarEExibirHistorico);
}

function atualizarDatalistCategorias() {
    const selectCat = document.getElementById('selectFiltroCategoria');
    const datalistForm = document.getElementById('categoriasExistentes');
    
    const categorias = [...new Set(produtosGlobais.map(p => p.categoria).filter(Boolean))].sort();
    
    const valorSelecionado = selectCat.value;
    selectCat.innerHTML = '<option value="">Todas as Categorias</option>';
    categorias.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        selectCat.appendChild(option);
    });
    selectCat.value = valorSelecionado;
    
    datalistForm.innerHTML = '';
    categorias.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat;
        datalistForm.appendChild(option);
    });
}

function filtrarEExibirProdutos() {
    const busca = document.getElementById('inputBusca').value.toLowerCase().trim();
    const categoria = document.getElementById('selectFiltroCategoria').value;
    
    const produtosFiltrados = produtosGlobais.filter(prod => {
        const correspondeBusca = prod.nome.toLowerCase().includes(busca) || 
                                prod.localizacao.toLowerCase().includes(busca) ||
                                prod.id.toString() === busca;
                                
        const correspondeCategoria = !categoria || prod.categoria === categoria;
        
        return correspondeBusca && correspondeCategoria;
    });
    
    exibirProdutosNaTabela(produtosFiltrados);
}

function exibirProdutosNaTabela(produtos) {
    const corpoTabela = document.getElementById('corpoTabelaProdutos');
    corpoTabela.innerHTML = '';

    if (produtos.length === 0) {
        corpoTabela.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted" style="padding: 40px;">
                    <i data-lucide="inbox" style="width: 32px; height: 32px; margin-bottom: 8px; color: #94a3b8;"></i>
                    <p>Nenhum produto cadastrado neste local de estoque.</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }

    produtos.forEach(prod => {
        const tr = document.createElement('tr');
        
        let statusBadge = '';
        if (prod.quantidade === 0) {
            statusBadge = '<span class="badge badge-danger">Sem Estoque</span>';
        } else if (prod.quantidade <= prod.estoque_minimo) {
            statusBadge = '<span class="badge badge-warning">Estoque Baixo</span>';
        } else {
            statusBadge = '<span class="badge badge-success">Estável</span>';
        }

        tr.innerHTML = `
            <td><strong>#${prod.id}</strong></td>
            <td><strong>${prod.nome}</strong></td>
            <td><span class="badge badge-info">${prod.categoria}</span></td>
            <td class="text-right"><strong>${prod.quantidade}</strong></td>
            <td class="text-right">${formatarMoeda(prod.preco_unitario)}</td>
            <td class="text-right"><strong>${formatarMoeda(prod.valor_total)}</strong></td>
            <td><span class="text-muted"><i data-lucide="map-pin" style="width: 12px; height: 12px; display: inline; vertical-align: middle; margin-right: 2px;"></i> ${prod.localizacao || 'Não especificada'}</span></td>
            <td class="text-center">${statusBadge}</td>
            <td class="text-center">
                <div class="action-buttons-group">
                    <button class="btn-icon btn-icon-adjust" title="Lançar Entrada/Saída" onclick="abrirModalMovimentacao(${prod.id})">
                        <i data-lucide="arrow-up-down"></i>
                    </button>
                    <button class="btn-icon btn-icon-edit" title="Editar Informações" onclick="abrirModalProduto(${prod.id})">
                        <i data-lucide="pencil"></i>
                    </button>
                    <button class="btn-icon btn-icon-delete" title="Excluir Produto" onclick="excluirProduto(${prod.id})">
                        <i data-lucide="trash-2"></i>
                    </button>
                </div>
            </td>
        `;
        corpoTabela.appendChild(tr);
    });
    
    lucide.createIcons();
}

/* ==========================================================================
   TELA 3: HISTÓRICO DE MOVIMENTAÇÕES
   ========================================================================== */
function filtrarEExibirHistorico() {
    const busca = document.getElementById('inputBuscaHistorico').value.toLowerCase().trim();
    
    const historicoFiltrado = historicoGlobal.filter(hist => {
        return hist.nome_prod.toLowerCase().includes(busca) || 
               hist.operacao.toLowerCase().includes(busca) || 
               hist.motivo.toLowerCase().includes(busca) ||
               hist.id_prod.toString() === busca;
    });
    
    exibirHistoricoNaTabela(historicoFiltrado);
}

function exibirHistoricoNaTabela(historico) {
    const corpoTabela = document.getElementById('corpoTabelaHistorico');
    corpoTabela.innerHTML = '';

    if (historico.length === 0) {
        corpoTabela.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted" style="padding: 40px;">
                    <i data-lucide="history" style="width: 32px; height: 32px; margin-bottom: 8px; color: #94a3b8;"></i>
                    <p>Nenhuma movimentação registrada no histórico deste local.</p>
                </td>
            </tr>
        `;
        lucide.createIcons();
        return;
    }

    historico.forEach(hist => {
        const tr = document.createElement('tr');
        
        let opBadge = '';
        if (hist.operacao === 'Entrada') {
            opBadge = '<span class="badge badge-success">+ Entrada</span>';
        } else if (hist.operacao === 'Saída') {
            opBadge = '<span class="badge badge-danger">- Saída</span>';
        } else if (hist.operacao.includes('Cadastro') || hist.operacao.includes('Inicial')) {
            opBadge = '<span class="badge badge-info">Cadastro</span>';
        } else if (hist.operacao.includes('Migracao') || hist.operacao.includes('Transferencia')) {
            opBadge = '<span class="badge badge-primary">Transferência</span>';
        } else {
            opBadge = '<span class="badge badge-warning">Ajuste</span>';
        }

        tr.innerHTML = `
            <td class="text-muted">${hist.data_hora}</td>
            <td>${hist.id_prod > 0 ? '#' + hist.id_prod : '-'}</td>
            <td><strong>${hist.nome_prod}</strong></td>
            <td>${opBadge}</td>
            <td class="text-right"><strong>${hist.quantidade_alterada > 0 ? hist.quantidade_alterada : '-'}</strong></td>
            <td class="text-right text-muted">${hist.id_prod > 0 ? hist.anterior : '-'}</td>
            <td class="text-right"><strong>${hist.id_prod > 0 ? hist.atual : '-'}</strong></td>
            <td><span class="text-muted">${hist.motivo}</span></td>
        `;
        corpoTabela.appendChild(tr);
    });
    
    lucide.createIcons();
}

/* ==========================================================================
   GERENCIAMENTO DE MODAIS GERAIS
   ========================================================================== */
function configurarEventosModais() {
    const fecharBotoes = document.querySelectorAll('[data-close]');
    fecharBotoes.forEach(btn => {
        btn.addEventListener('click', () => {
            const modalId = btn.getAttribute('data-close');
            fecharModal(modalId);
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            if (e.target.getAttribute('data-noclose') === 'true' && listaEstoques.length === 0) {
                return;
            }
            fecharModal(e.target.id);
        }
    });
}

function abrirModal(id) {
    document.getElementById(id).classList.add('active');
}

// Sobrescrever fecharModal de forma limpa
function fecharModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('active');
}

// Modal Produto (Criar / Editar)
function abrirModalProduto(id = null) {
    const form = document.getElementById('formProduto');
    form.reset();
    
    const titulo = document.getElementById('modalProdutoTitulo');
    const inputId = document.getElementById('prodId');
    const containerQtd = document.getElementById('containerQtdInicial');
    
    if (id === null) {
        titulo.textContent = 'Cadastrar Novo Produto';
        inputId.value = '';
        containerQtd.style.display = 'block';
        document.getElementById('prodQuantidade').required = true;
    } else {
        titulo.textContent = 'Editar Informações do Produto';
        inputId.value = id;
        containerQtd.style.display = 'none';
        document.getElementById('prodQuantidade').required = false;
        
        const prod = produtosGlobais.find(p => p.id === id);
        if (prod) {
            document.getElementById('prodNome').value = prod.nome;
            document.getElementById('prodCategoria').value = prod.categoria;
            document.getElementById('prodLocalizacao').value = prod.localizacao;
            document.getElementById('prodPreco').value = prod.preco_unitario;
            document.getElementById('prodMinimo').value = prod.estoque_minimo;
        }
    }
    
    abrirModal('modalProduto');
}

// Modal Movimentação (Entrada / Saída / Transferência)
function abrirModalMovimentacao(id) {
    const prod = produtosGlobais.find(p => p.id === id);
    if (!prod) return;

    const form = document.getElementById('formMovimentacao');
    form.reset();
    document.getElementById('movProdId').value = prod.id;
    document.getElementById('movProdNome').textContent = prod.nome;
    document.getElementById('movProdQtdAtual').textContent = prod.quantidade;
    
    // Configurar seletor de locais de destino
    const selectDestino = document.getElementById('selectDestinoMovimentacao');
    selectDestino.innerHTML = '';
    
    listaEstoques.forEach(est => {
        if (est.id != idEstoqueAtivo) {
            const opt = document.createElement('option');
            opt.value = est.id;
            opt.textContent = est.nome;
            selectDestino.appendChild(opt);
        }
    });
    
    // Ocultar destino inicialmente
    document.getElementById('containerDestinoMovimentacao').style.display = 'none';
    
    // Mostrar/ocultar opção de transferência dependendo de haver mais estoques
    const inputTrans = document.querySelector('input[name="movTipo"][value="Transferência"]');
    const labelTrans = inputTrans.closest('.radio-label');
    if (listaEstoques.length > 1) {
        labelTrans.style.display = 'flex';
    } else {
        labelTrans.style.display = 'none';
    }
    
    // Watchers de mudanças no tipo de operação
    const radios = document.getElementsByName('movTipo');
    radios.forEach(r => {
        r.addEventListener('change', (e) => {
            if (e.target.value === 'Transferência') {
                document.getElementById('containerDestinoMovimentacao').style.display = 'block';
            } else {
                document.getElementById('containerDestinoMovimentacao').style.display = 'none';
            }
        });
    });

    lucide.createIcons();
    abrirModal('modalMovimentar');
}

/* ==========================================================================
   SUBMISSÃO DE FORMULÁRIOS DO SISTEMA
   ========================================================================== */
function configurarFormularios() {
    // Form de Cadastrar/Editar Produto
    const formProd = document.getElementById('formProduto');
    formProd.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!idEstoqueAtivo) {
            mostrarToast("Nenhum local de estoque ativo selecionado.", "error");
            return;
        }
        
        const id = document.getElementById('prodId').value;
        const nome = document.getElementById('prodNome').value;
        const categoria = document.getElementById('prodCategoria').value;
        const localizacao = document.getElementById('prodLocalizacao').value;
        const preco = parseFloat(document.getElementById('prodPreco').value);
        const minimo = parseInt(document.getElementById('prodMinimo').value);
        
        const dados = {
            nome,
            categoria,
            localizacao,
            preco_unitario: preco,
            estoque_minimo: minimo,
            estoque_id: parseInt(idEstoqueAtivo)
        };

        try {
            if (id === '') {
                dados.quantidade = parseInt(document.getElementById('prodQuantidade').value || 0);
                const res = await fetch('/api/produtos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dados)
                });
                
                let data = {};
                const contentType = res.headers.get("content-type");
                if (contentType && contentType.indexOf("application/json") !== -1) {
                    data = await res.json();
                } else {
                    throw new Error("Erro de resposta do servidor (HTML).");
                }
                
                if (!res.ok) {
                    throw new Error(data.erro || "Falha ao cadastrar");
                }
                
                mostrarToast(`Produto "${nome}" cadastrado com sucesso!`);
            } else {
                const res = await fetch(`/api/produtos/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dados)
                });
                
                let data = {};
                const contentType = res.headers.get("content-type");
                if (contentType && contentType.indexOf("application/json") !== -1) {
                    data = await res.json();
                } else {
                    throw new Error("Erro de resposta do servidor (HTML).");
                }
                
                if (!res.ok) {
                    throw new Error(data.erro || "Falha ao editar");
                }
                
                mostrarToast(`Produto "${nome}" atualizado com sucesso!`);
            }
            
            fecharModal('modalProduto');
            carregarDados();
        } catch (error) {
            mostrarToast(error.message, "error");
        }
    });

    // Form de Movimentação de Estoque
    const formMov = document.getElementById('formMovimentacao');
    formMov.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        if (!idEstoqueAtivo) {
            mostrarToast("Estoque inativo.", "error");
            return;
        }
        
        const idProd = parseInt(document.getElementById('movProdId').value);
        const tipo = document.querySelector('input[name="movTipo"]:checked').value;
        const quantidade = parseInt(document.getElementById('movQuantidade').value);
        const motivo = document.getElementById('movMotivo').value;
        
        const payload = {
            id_prod: idProd,
            tipo,
            quantidade,
            motivo,
            estoque_id: parseInt(idEstoqueAtivo)
        };
        
        if (tipo === 'Transferência') {
            const destinoId = parseInt(document.getElementById('selectDestinoMovimentacao').value);
            if (!destinoId) {
                mostrarToast("Selecione um local de destino para a transferência.", "error");
                return;
            }
            const qtdAtual = parseInt(document.getElementById('movProdQtdAtual').textContent);
            if (quantidade > qtdAtual) {
                mostrarToast(`Saldo insuficiente. Você só possui ${qtdAtual} unidades deste produto neste local.`, "error");
                return;
            }
            payload.destino_id = destinoId;
        }
        
        try {
            const res = await fetch('/api/movimentacao', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            let data = {};
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                throw new Error("Erro de resposta do servidor (HTML).");
            }
            
            if (!res.ok) {
                throw new Error(data.erro || "Falha ao movimentar estoque");
            }
            
            const msgSucesso = tipo === 'Transferência' ? "Transferência de mercadoria realizada com sucesso!" : `Lançamento de ${tipo.toLowerCase()} registrado com sucesso!`;
            mostrarToast(msgSucesso);
            fecharModal('modalMovimentar');
            carregarDados();
        } catch (error) {
            mostrarToast(error.message, "error");
        }
    });

    // Form de Fazer Login
    const formLogin = document.getElementById('formLogin');
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const usuario = document.getElementById('loginUsuario').value.trim();
        const senha = document.getElementById('loginSenha').value;
        const erroLogin = document.getElementById('erroLogin');
        const erroLoginTexto = document.getElementById('erroLoginTexto');
        
        erroLogin.style.display = 'none';
        
        try {
            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuario, senha })
            });
            
            let data = {};
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                throw new Error("O servidor retornou uma resposta inválida (HTML). Verifique se o servidor Flask está ativo.");
            }
            
            if (res.ok) {
                localStorage.setItem('usuarioLogado', data.usuario);
                
                document.getElementById('login-container').style.display = 'none';
                document.getElementById('mainApp').style.display = 'flex';
                document.getElementById('nomeUsuarioConectado').textContent = data.usuario;
                
                formLogin.reset();
                carregarEstoquesUsuario();
                mostrarToast(`Bem-vindo, ${data.usuario}!`, "success");
            } else {
                throw new Error(data.erro || "Falha ao autenticar.");
            }
        } catch (error) {
            erroLoginTexto.textContent = error.message;
            erroLogin.style.display = 'flex';
            lucide.createIcons();
        }
    });

    // Form de Cadastrar Novo Usuário
    const formCadastro = document.getElementById('formCadastro');
    formCadastro.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const usuario = document.getElementById('cadUsuario').value.trim();
        const senha = document.getElementById('cadSenha').value;
        const confirmarSenha = document.getElementById('cadSenhaConfirmar').value;
        
        const erroCad = document.getElementById('erroCadastro');
        const erroCadTexto = document.getElementById('erroCadastroTexto');
        const sucessoCad = document.getElementById('sucessoCadastro');
        
        erroCad.style.display = 'none';
        sucessoCad.style.display = 'none';
        
        if (senha !== confirmarSenha) {
            erroCadTexto.textContent = "As senhas não coincidem.";
            erroCad.style.display = 'flex';
            lucide.createIcons();
            return;
        }
        
        try {
            const res = await fetch('/api/cadastro', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ usuario, senha })
            });
            
            let data = {};
            const contentType = res.headers.get("content-type");
            if (contentType && contentType.indexOf("application/json") !== -1) {
                data = await res.json();
            } else {
                throw new Error("O servidor retornou uma resposta inválida (HTML). Verifique se o servidor Flask está ativo.");
            }
            
            if (res.ok) {
                sucessoCad.style.display = 'flex';
                formCadastro.reset();
                lucide.createIcons();
                
                setTimeout(() => {
                    alternarTelaLogin('entrar');
                    sucessoCad.style.display = 'none';
                }, 2200);
            } else {
                throw new Error(data.erro || "Falha ao realizar cadastro.");
            }
        } catch (error) {
            erroCadTexto.textContent = error.message;
            erroCad.style.display = 'flex';
            lucide.createIcons();
        }
    });
}

// Ação de Exclusão de Produto
async function excluirProduto(id) {
    if (!idEstoqueAtivo) return;
    
    const prod = produtosGlobais.find(p => p.id === id);
    if (!prod) return;
    
    const confirmar = confirm(`Atenção: Tem certeza que deseja excluir o produto "${prod.nome}"? Esta ação removerá o produto deste estoque.`);
    if (!confirmar) return;
    
    try {
        const res = await fetch(`/api/produtos/${id}?estoque_id=${idEstoqueAtivo}`, {
            method: 'DELETE'
        });
        
        let data = {};
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            data = await res.json();
        } else {
            throw new Error("Erro de resposta do servidor (HTML).");
        }
        
        if (!res.ok) {
            throw new Error(data.erro || "Falha ao excluir produto");
        }
        
        mostrarToast(`Produto "${prod.nome}" removido com sucesso.`);
        carregarDados();
    } catch (error) {
        mostrarToast(error.message, "error");
    }
}

/* ==========================================================================
   INTEGRAÇÃO DE ABERTURA DIRETA DO EXCEL
   ========================================================================== */
function configurarBotoesExcel() {
    const btns = [
        document.getElementById('btnAbrirExcelSidebar'),
        document.getElementById('btnAbrirExcelAjuda')
    ];
    
    btns.forEach(btn => {
        if (btn) {
            btn.addEventListener('click', abrirPlanilhaExcelLocal);
        }
    });
}

async function abrirPlanilhaExcelLocal() {
    mostrarToast("Abrindo arquivo no Excel...", "info");
    try {
        const res = await fetch('/api/abrir-excel', {
            method: 'POST'
        });
        
        const data = await res.json();
        if (res.ok) {
            mostrarToast(data.mensagem);
        } else {
            throw new Error(data.erro);
        }
    } catch (error) {
        mostrarToast(`Erro ao abrir Excel: ${error.message}`, "error");
    }
}

/* ==========================================================================
   FUNÇÕES AUXILIARES / UTILITÁRIAS
   ========================================================================== */
function formatarMoeda(valor) {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    }).format(valor);
}

/* ==========================================================================
   SESSÃO E LOGIN (CONTROLE DE ACESSO)
   ========================================================================== */
function verificarSessaoUsuario() {
    const usuario = localStorage.getItem('usuarioLogado');
    const mainApp = document.getElementById('mainApp');
    const loginContainer = document.getElementById('login-container');
    const nomeUsuarioSpan = document.getElementById('nomeUsuarioConectado');
    
    if (usuario) {
        loginContainer.style.display = 'none';
        mainApp.style.display = 'flex';
        nomeUsuarioSpan.textContent = usuario;
        
        carregarEstoquesUsuario();
    } else {
        loginContainer.style.display = 'flex';
        mainApp.style.display = 'none';
        lucide.createIcons();
    }
}

function alternarTelaLogin(aba) {
    const tabEntrar = document.getElementById('tabEntrar');
    const tabCadastrar = document.getElementById('tabCadastrar');
    const formLogin = document.getElementById('formLogin');
    const formCadastro = document.getElementById('formCadastro');
    
    document.getElementById('erroLogin').style.display = 'none';
    document.getElementById('erroCadastro').style.display = 'none';
    document.getElementById('sucessoCadastro').style.display = 'none';
    
    if (aba === 'entrar') {
        tabEntrar.classList.add('active');
        tabCadastrar.classList.remove('active');
        formLogin.classList.add('active');
        formCadastro.classList.remove('active');
    } else {
        tabEntrar.classList.remove('active');
        tabCadastrar.classList.add('active');
        formLogin.classList.remove('active');
        formCadastro.classList.add('active');
    }
    lucide.createIcons();
}

function configurarLogout() {
    const btnSair = document.getElementById('btnSair');
    if (btnSair) {
        btnSair.addEventListener('click', () => {
            const confirmar = confirm("Deseja mesmo sair do sistema?");
            if (!confirmar) return;
            
            localStorage.removeItem('usuarioLogado');
            localStorage.removeItem('idEstoqueAtivo');
            idEstoqueAtivo = null;
            listaEstoques = [];
            
            verificarSessaoUsuario();
            mostrarToast("Sessão encerrada.", "info");
        });
    }
}
