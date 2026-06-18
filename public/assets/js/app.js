function inicializarBancoBancario() {
    if (!localStorage.getItem('bank_contas')) {
        localStorage.setItem('bank_contas', JSON.stringify([]));
    }
    if (!localStorage.getItem('bank_transacoes')) {
        localStorage.setItem('bank_transacoes', JSON.stringify([]));
    }
    if (!localStorage.getItem('bank_admin_cadastro')) {
        localStorage.setItem('bank_admin_cadastro', JSON.stringify(null));
    }
}

function obterContas() { return JSON.parse(localStorage.getItem('bank_contas')); }
function salvarContas(arr) { localStorage.setItem('bank_contas', JSON.stringify(arr)); }
function obterTransacoes() { return JSON.parse(localStorage.getItem('bank_transacoes')); }
function salvarTransacoes(arr) { localStorage.setItem('bank_transacoes', JSON.stringify(arr)); }
function obterAdmin() { return JSON.parse(localStorage.getItem('bank_admin_cadastro')); }
function salvarAdmin(obj) { localStorage.setItem('bank_admin_cadastro', JSON.stringify(obj)); }

function obterSessao() { return JSON.parse(sessionStorage.getItem('bank_session')); }
function salvarSessao(user) { sessionStorage.setItem('bank_session', JSON.stringify(user)); }
function encerrarSessao() { sessionStorage.removeItem('bank_session'); }

let operacaoPendente = null;
let tipoLoginEscopo = ''; 

// --- ATUALIZAÇÃO DO HUB CENTRAL DE LOGIN ---
function atualizarInterfaceHub() {
    const adminCadastrado = obterAdmin();
    const contasClientes = obterContas();
    
    const containerPrincipais = document.getElementById('hub-opcoes-principais');
    const containerSecundarias = document.getElementById('hub-opcoes-secundarias');
    
    containerPrincipais.innerHTML = '';
    containerSecundarias.innerHTML = '';

    if (!adminCadastrado) {
        containerPrincipais.innerHTML = `
            <button onclick="switchTab('cadastro-admin')" class="w-full bg-sky-500 hover:bg-sky-600 text-black text-sm py-3 rounded-lg font-bold transition">Criar Administrador</button>
            <button onclick="switchTab('cadastro-usuario')" class="w-full bg-white hover:bg-slate-200 text-black text-sm py-3 rounded-lg font-bold transition">Criar Usuário</button>
        `;
    } else {
        if (contasClientes.length === 0) {
            containerPrincipais.innerHTML = `
                <button onclick="abrirFormLogin('admin')" class="w-full bg-sky-500 hover:bg-sky-600 text-black text-sm py-3 rounded-lg font-bold transition">Entrar como Administrador</button>
                <button onclick="switchTab('cadastro-usuario')" class="w-full bg-white hover:bg-slate-200 text-black text-sm py-3 rounded-lg font-bold transition">Criar Usuário</button>
            `;
        } else {
            containerPrincipais.innerHTML = `
                <button onclick="abrirFormLogin('admin')" class="w-full bg-sky-500 hover:bg-sky-600 text-black text-sm py-3 rounded-lg font-bold transition">Entrar como Administrador</button>
                <button onclick="abrirFormLogin('cliente')" class="w-full bg-white hover:bg-slate-200 text-black text-sm py-3 rounded-lg font-bold transition">Entrar como Usuário</button>
            `;
            containerSecundarias.innerHTML += `
                <button onclick="switchTab('cadastro-usuario')" class="text-xs text-sky-400 hover:underline">Criar novo usuário</button>
            `;
        }

        containerSecundarias.innerHTML += `
            <button onclick="switchTab('cadastro-admin')" class="text-[11px] text-muted hover:text-white transition">Substituir / Criar novo Admin</button>
        `;
    }
}

// --- POPUP MODAL CONTROLE DE EXIBIÇÃO ---
function mostrarPopupSucessoConta(titular, conta, iban, pin) {
    document.getElementById('popup-titular').innerText = titular;
    document.getElementById('popup-conta').innerText = conta;
    document.getElementById('popup-iban').innerText = iban;
    document.getElementById('popup-pin').innerText = pin;

    const modal = document.getElementById('modal-sucesso-conta');
    modal.classList.remove('hidden');
    setTimeout(() => {
        modal.classList.remove('opacity-0');
        modal.querySelector('.bg-card').classList.remove('scale-95');
    }, 10);
}

function fecharPopupSucessoConta() {
    const modal = document.getElementById('modal-sucesso-conta');
    modal.classList.add('opacity-0');
    modal.querySelector('.bg-card').classList.add('scale-95');
    setTimeout(() => {
        modal.classList.add('hidden');
        switchTab('login-hub');
    }, 300);
}

// --- LOGICA DE CRIAÇÃO ---
function salvarAdminLocalStorage() {
    const nome = document.getElementById('reg-adm-nome').value.trim();
    const email = document.getElementById('reg-adm-email').value.trim();
    const pass = document.getElementById('reg-adm-pass').value.trim();

    if (!nome || !email || !pass) { alert('Preencha os campos.'); return; }

    salvarAdmin({ nome, email, pass });
    document.getElementById('reg-adm-nome').value = '';
    document.getElementById('reg-adm-email').value = '';
    document.getElementById('reg-adm-pass').value = '';

    alert('Administrador cadastrado com sucesso!');
    atualizarInterfaceHub();
    switchTab('login-hub');
}

function salvarUsuarioLocalStorage() {
    const titular = document.getElementById('reg-cli-nome').value.trim();
    const saldo = parseFloat(document.getElementById('reg-cli-saldo').value);
    const pin = document.getElementById('reg-cli-pin').value.trim();

    if (!titular || isNaN(saldo) || pin.length !== 4) {
        alert('Preencha corretamente. O PIN exige 4 dígitos.');
        return;
    }

    const contas = obterContas();
    const numeroConta = Math.floor(2000 + Math.random() * 7000).toString();
    const novoIban = `AO06.0055.0000.0000.${numeroConta}.1`;

    const novoUsuario = {
        id: Date.now(),
        titular: titular,
        conta: numeroConta,
        iban: novoIban,
        saldo: saldo,
        pin: pin
    };

    contas.push(novoUsuario);
    salvarContas(contas);

    document.getElementById('reg-cli-nome').value = '';
    document.getElementById('reg-cli-saldo').value = '5000';
    document.getElementById('reg-cli-pin').value = '';

    atualizarInterfaceHub();
    
    // Dispara o Popup em vez do Alert tradicional
    mostrarPopupSucessoConta(novoUsuario.titular, novoUsuario.conta, novoUsuario.iban, novoUsuario.pin);
}

// --- LOGICA DE LOGIN ---
function abrirFormLogin(tipo) {
    tipoLoginEscopo = tipo;
    const titulo = document.getElementById('login-form-titulo');
    const labelUser = document.getElementById('label-login-user');
    const labelPass = document.getElementById('label-login-pass');

    document.getElementById('login-input-user').value = '';
    document.getElementById('login-input-pass').value = '';

    if (tipo === 'admin') {
        titulo.innerText = "Acesso do Administrador";
        titulo.className = "text-xl font-bold text-sky-400";
        labelUser.innerText = "E-mail de Administrador";
        labelPass.innerText = "Password";
    } else {
        titulo.innerText = "Acesso do Usuário";
        titulo.className = "text-xl font-bold text-white";
        labelUser.innerText = "Número de Conta ou IBAN";
        labelPass.innerText = "PIN (4 dígitos)";
    }
    switchTab('login-form');
}

function processarAutenticacaoFinal() {
    const userInput = document.getElementById('login-input-user').value.trim();
    const passInput = document.getElementById('login-input-pass').value.trim();

    if (!userInput || !passInput) { alert('Preencha os campos.'); return; }

    if (tipoLoginEscopo === 'admin') {
        const admin = obterAdmin();
        if (admin && admin.email === userInput && admin.pass === passInput) {
            salvarSessao({ tipo: 'admin', nome: admin.nome });
            verificarSessaoAtiva();
            switchTab('admin-dashboard');
        } else {
            alert('Acesso negado.');
        }
    } else {
        const contas = obterContas();
        const contaEncontrada = contas.find(c => (c.conta === userInput || c.iban === userInput) && c.pin === passInput);
        if (contaEncontrada) {
            salvarSessao({ tipo: 'cliente', id: contaEncontrada.id, nome: contaEncontrada.titular, iban: contaEncontrada.iban });
            verificarSessaoAtiva();
            switchTab('cli-dashboard');
        } else {
            alert('Dados de acesso inválidos.');
        }
    }
}

function encerrarSessaoGeral() {
    encerrarSessao();
    verificarSessaoAtiva();
    atualizarInterfaceHub();
    switchTab('login-hub');
}

function verificarSessaoAtiva() {
    const sessao = obterSessao();
    const menuAdmin = document.getElementById('menu-admin');
    const menuCliente = document.getElementById('menu-cliente');
    const infoArea = document.getElementById('user-logged-info');
    const btnAuth = document.getElementById('btn-auth-action');

    if (!sessao) {
        menuAdmin.classList.add('hidden');
        menuCliente.classList.add('hidden');
        infoArea.innerHTML = `<span class="text-muted text-xs font-semibold">● Offline</span>`;
        btnAuth.classList.add('hidden');
    } else {
        btnAuth.classList.remove('hidden');
        if (sessao.tipo === 'admin') {
            menuAdmin.remove && menuAdmin.classList.remove('hidden');
            menuCliente.classList.add('hidden');
            infoArea.innerHTML = `<p class="text-muted text-xs">Admin: <span class="text-sky-400 font-bold">Ativo</span></p>`;
        } else {
            menuAdmin.classList.add('hidden');
            menuCliente.classList.remove('hidden');
            infoArea.innerHTML = `<p class="text-muted text-[11px] truncate">Conta: <span class="text-white font-bold">${sessao.nome}</span></p>`;
        }
    }
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.menu-item').forEach(el => el.classList.remove('active'));
    
    document.getElementById(`tab-${tabId}`).classList.add('active');
    const btn = document.getElementById(`btn-${tabId}`);
    if (btn) btn.classList.add('active');
    
    renderizarDadosBancarios();
}

// --- MOVIMENTAÇÃO DE CAPITAL ---
function executarDeposito() {
    const sessao = obterSessao();
    const valor = parseFloat(document.getElementById('op-deposito-valor').value);

    if (isNaN(valor) || valor <= 0) { alert('Valor incorreto.'); return; }

    let contas = obterContas();
    let idx = contas.findIndex(c => c.id === sessao.id);
    contas[idx].saldo += valor;
    salvarContas(contas);

    registrarHistorico(sessao.iban, 'DEPÓSITO', 'Depósito Automático Caixa Express', valor);
    document.getElementById('op-deposito-valor').value = '';
    alert('Depósito efetuado.');
    renderizarDadosBancarios();
}

function solicitarTokenValidacao(tipo) {
    const sessao = obterSessao();
    const contas = obterContas();
    const contaAtual = contas.find(c => c.id === sessao.id);

    if (tipo === 'levantamento') {
        const valor = parseFloat(document.getElementById('op-levantamento-valor').value);
        if (isNaN(valor) || valor <= 0 || valor > contaAtual.saldo) { alert('Verifique o valor ou saldo.'); return; }
        operacaoPendente = { tipo: 'levantamento', valor: valor };
    } else if (tipo === 'transferencia') {
        const valor = parseFloat(document.getElementById('op-transferencia-valor').value);
        const ibanDestino = document.getElementById('op-transferencia-iban').value.trim();
        
        if (!ibanDestino || isNaN(valor) || valor <= 0 || valor > contaAtual.saldo || ibanDestino === contaAtual.iban) { alert('Verifique os dados informados.'); return; }
        if (!contas.some(c => c.iban === ibanDestino)) { alert('IBAN não localizado.'); return; }
        
        operacaoPendente = { tipo: 'transferencia', valor: valor, destino: ibanDestino };
    }

    const tokenGerado = Math.floor(100000 + Math.random() * 900000).toString();
    operacaoPendente.token = tokenGerado;

    document.getElementById('token-exibido').innerText = tokenGerado;
    document.getElementById('seguranca-token-container').classList.remove('hidden');
}

function confirmarOperacaoComToken() {
    const tokenDigitado = document.getElementById('token-inserido').value.trim();

    if (!operacaoPendente || tokenDigitado !== operacaoPendente.token) {
        alert('Código inválido.');
        cancelarModuloSeguranca();
        return;
    }

    const sessao = obterSessao();
    let contas = obterContas();
    let oIdx = contas.findIndex(c => c.id === sessao.id);

    if (operacaoPendente.tipo === 'levantamento') {
        contas[oIdx].saldo -= operacaoPendente.valor;
        salvarContas(contas);
        registrarHistorico(sessao.iban, 'LEVANTAMENTO', 'Retirada Código Caixa Eletrónico', operacaoPendente.valor);
        document.getElementById('op-levantamento-valor').value = '';
    } else if (operacaoPendente.tipo === 'transferencia') {
        let dIdx = contas.findIndex(c => c.iban === operacaoPendente.destino);
        contas[oIdx].saldo -= operacaoPendente.valor;
        contas[dIdx].saldo += operacaoPendente.valor;
        salvarContas(contas);

        registrarHistorico(sessao.iban, 'TRANSFERÊNCIA (DEBITADO)', `Enviado para ${contas[dIdx].titular}`, operacaoPendente.valor);
        registrarHistorico(operacaoPendente.destino, 'TRANSFERÊNCIA (CREDITADO)', `Recebido de ${sessao.nome}`, operacaoPendente.valor);
        document.getElementById('op-transferencia-valor').value = '';
        document.getElementById('op-transferencia-iban').value = '';
    }

    alert('Operação processada!');
    cancelarModuloSeguranca();
    renderizarDadosBancarios();
}

function cancelarModuloSeguranca() {
    operacaoPendente = null;
    document.getElementById('token-inserido').value = '';
    document.getElementById('seguranca-token-container').classList.add('hidden');
}

function registrarHistorico(ibanAlvo, tipo, descricao, valor) {
    const transacoes = obterTransacoes();
    const codigoUnico = 'TR-' + Math.floor(10000000 + Math.random() * 90000000).toString();
    transacoes.unshift({ codigo: codigoUnico, iban: ibanAlvo, tipo: tipo, descricao: descricao, valor: valor, data: new Date().toLocaleString('pt-PT') });
    salvarTransacoes(transacoes);
}

function renderizarDadosBancarios() {
    const sessao = obterSessao();
    const contas = obterContas();
    const transacoes = obterTransacoes();

    if (sessao && sessao.tipo === 'admin') {
        const tabelaAdminContas = document.getElementById('tabela-admin-contas');
        tabelaAdminContas.innerHTML = '';
        contas.forEach(c => {
            tabelaAdminContas.innerHTML += `
                <tr class="hover:bg-slate-900 transition">
                    <td class="p-4 font-bold text-white">${c.titular}</td>
                    <td class="p-4 text-muted font-mono">${c.conta}</td>
                    <td class="p-4 text-muted font-mono">${c.iban}</td>
                    <td class="p-4 font-bold text-sky-400">${c.saldo.toLocaleString('pt-PT', {minimumFractionDigits: 2})} Kz</td>
                    <td class="p-4"><button onclick="if(confirm('Remover conta definitivamente?')) { salvarContas(obterContas().filter(x=>x.id!==${c.id})); renderizarDadosBancarios(); }" class="text-red-400 text-xs font-semibold hover:underline">Revogar</button></td>
                </tr>`;
        });

        const tabelaAdminLogs = document.getElementById('tabela-admin-logs');
        tabelaAdminLogs.innerHTML = transacoes.length === 0 ? '<tr><td colspan="5" class="p-4 text-center text-muted">Sem logs de rede.</td></tr>' : '';
        transacoes.forEach(t => {
            tabelaAdminLogs.innerHTML += `
                <tr class="text-xs text-muted">
                    <td class="p-4 font-mono font-bold text-sky-400">${t.codigo}</td>
                    <td class="p-4 font-mono">${t.iban}</td>
                    <td class="p-4">${t.tipo}</td>
                    <td class="p-4 text-white font-bold">${t.valor.toLocaleString('pt-PT', {minimumFractionDigits: 2})} Kz</td>
                    <td class="p-4">${t.data}</td>
                </tr>`;
        });
    }

    if (sessao && sessao.tipo === 'cliente') {
        const minhaConta = contas.find(c => c.id === sessao.id);
        if (minhaConta) {
            document.getElementById('cli-nome-titulo').innerText = minhaConta.titular;
            document.getElementById('cli-saldo').innerText = `${minhaConta.saldo.toLocaleString('pt-PT', {minimumFractionDigits: 2})} Kz`;
            document.getElementById('cli-info-conta').innerText = minhaConta.conta;
            document.getElementById('cli-info-iban').innerText = minhaConta.iban;
            
            const tabelaCliExtrato = document.getElementById('tabela-cli-extrato');
            const minhasTransacoes = transacoes.filter(t => t.iban === minhaConta.iban);
            tabelaCliExtrato.innerHTML = minhasTransacoes.length === 0 ? '<tr><td colspan="5" class="p-4 text-center text-muted">Nenhuma operação.</td></tr>' : '';
            minhasTransacoes.forEach(t => {
                let fColor = t.tipo.includes('DEBITADO') || t.tipo === 'LEVANTAMENTO' ? 'text-red-400' : 'text-sky-400';
                tabelaCliExtrato.innerHTML += `
                    <tr class="hover:bg-slate-900 transition">
                        <td class="p-4 font-mono text-xs font-bold text-white">${t.codigo}</td>
                        <td class="p-4 text-xs"><span class="px-2 py-0.5 rounded bg-slate-900 text-muted font-mono">${t.tipo}</span></td>
                        <td class="p-4 text-muted text-xs">${t.descricao}</td>
                        <td class="p-4 font-bold ${fColor}">${t.valor.toLocaleString('pt-PT', {minimumFractionDigits: 2})} Kz</td>
                        <td class="p-4 text-muted text-xs">${t.data}</td>
                    </tr>`;
            });
        }
    }
}

setInterval(() => {
    const clock = document.getElementById('real-time-clock');
    if (clock) clock.innerText = new Date().toLocaleString('pt-PT');
}, 1000);

window.onload = function() {
    inicializarBancoBancario();
    verificarSessaoAtiva();
    atualizarInterfaceHub();
};