/**
 * GlamGo - Suíte de Testes Automatizados dos Novos Requisitos
 * Valida RF01, RF02, RF03, RF04, RF05, RF12, RF13, RF15, RF16, RF17, RF18, RNF01 e RNF02
 */

const fs = require('fs');
const path = require('path');
const { EventEmitter } = require('events');
const { db } = require('./database/db');
const { handleApiRequest } = require('./src/routes/apiRouter');
const UsuarioModel = require('./src/models/UsuarioModel');
const EspacoModel = require('./src/models/EspacoModel');
const AtendimentoModel = require('./src/models/AtendimentoModel');
const AvaliacaoModel = require('./src/models/AvaliacaoModel');

let passCount = 0;
let failCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ [PASS] ${message}`);
    passCount++;
  } else {
    console.error(`  ❌ [FAIL] ${message}`);
    failCount++;
  }
}

/**
 * Invoca o roteador REST in-process (sem depender de bind de porta TCP)
 */
async function callApi(method, url, body = null) {
  return new Promise((resolve, reject) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    const rawBody = body ? JSON.stringify(body) : '';
    req.headers = rawBody ? { 'content-length': String(Buffer.byteLength(rawBody)), 'content-type': 'application/json' } : {};

    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) { this.headers[k] = v; },
      end(chunk) {
        try {
          resolve({ status: this.statusCode, data: chunk ? JSON.parse(chunk) : {} });
        } catch (e) {
          resolve({ status: this.statusCode, raw: chunk });
        }
      }
    };

    handleApiRequest(req, res).catch(reject);

    process.nextTick(() => {
      if (rawBody) req.emit('data', Buffer.from(rawBody));
      req.emit('end');
    });
  });
}

async function runTests() {
  console.log('\n====================================================================');
  console.log(' 🧪 TESTES DOS NOVOS REQUISITOS FUNCIONAIS E NÃO FUNCIONAIS (GlamGo)');
  console.log('====================================================================\n');

  const cleanupIds = {
    usuarios: [],
    espacos: [],
    servicos: [],
    atendimentos: [],
    tickets: [],
    files: []
  };
  const saldoOriginalCliente1 = UsuarioModel.findById(1).saldo;
  const avatarOriginalCliente1 = UsuarioModel.findById(1).avatar;
  const receitaOriginalSalao3 = UsuarioModel.findById(3).receita_passiva_mes;
  const saldoOriginalFree2 = UsuarioModel.findById(2).saldo;
  const ganhosOriginalFree2 = UsuarioModel.findById(2).ganhos_hoje;

  try {

  // -------------------------------------------------------------------------
  // RF01 & RF02: Serviço por hora no Salão Parceiro e Reserva com serviço + tempo
  // -------------------------------------------------------------------------
  console.log('📌 RF01 & RF02: Cobrança por hora do Salão e seleção de serviço + tempo pela Freelancer');
  const srvSalaoRes = await callApi('POST', '/api/servicos', {
    id_usuario: 3,
    nome: 'Cabine VIP por Hora Teste',
    descricao: 'Espaço completo cobrado por hora',
    preco: 40.00,
    senha: '12345678'
  });
  assert(srvSalaoRes.status === 201 && srvSalaoRes.data.servico.tipo_cobranca === 'por_hora',
    'RF02: Serviço criado por Salão Parceiro é automaticamente salvo com tipo_cobranca = "por_hora"');
  if (srvSalaoRes.data?.servico?.id_servico) cleanupIds.servicos.push(srvSalaoRes.data.servico.id_servico);

  const espacoCriado = EspacoModel.create({
    id_salao: 3,
    tipo_espaco: 'Cadeira VIP RF01',
    preco_hora: 40.00
  });
  cleanupIds.espacos.push(espacoCriado.id_espaco);
  const reservaRes = await callApi('PUT', `/api/espacos/${espacoCriado.id_espaco}/reserva`, {
    id_freelancer: 2,
    duracao_horas: 2.5,
    servico_selecionado: 'Cabine VIP por Hora Teste',
    preco_hora_override: 40.00
  });
  assert(reservaRes.status === 200 && reservaRes.data.espaco.duracao_horas === 2.5,
    'RF01: Freelancer escolheu serviço do Salão e duração de 2.5 horas');
  assert(Math.abs(reservaRes.data.espaco.valor_reserva_total - 100.00) < 0.01,
    'RF01/RF02: Valor total da reserva calculado por hora (2.5h × R$ 40 = R$ 100.00)');
  assert(reservaRes.data.espaco.servico_selecionado === 'Cabine VIP por Hora Teste',
    'RF01: Nome do serviço escolhido do Salão Parceiro gravado na reserva');

  // -------------------------------------------------------------------------
  // RF13: CRUD completo (Criar, Editar, Excluir) de serviços via FAB com senha
  // -------------------------------------------------------------------------
  console.log('\n📌 RF13: Criar, Editar e Excluir serviços com confirmação obrigatória de senha');
  const idServicoTeste = srvSalaoRes.data.servico.id_servico;

  const editSemSenha = await callApi('PUT', `/api/servicos/${idServicoTeste}`, {
    id_usuario: 3,
    nome: 'Tentativa Sem Senha',
    preco: 55.00
  });
  assert(editSemSenha.status === 400, 'RF13: Edição sem senha bloqueada com HTTP 400');

  const editSenhaErrada = await callApi('PUT', `/api/servicos/${idServicoTeste}`, {
    id_usuario: 3,
    nome: 'Tentativa Senha Errada',
    preco: 55.00,
    senha: 'errada'
  });
  assert(editSenhaErrada.status === 401, 'RF13: Edição com senha incorreta bloqueada com HTTP 401');

  const editOk = await callApi('PUT', `/api/servicos/${idServicoTeste}`, {
    id_usuario: 3,
    nome: 'Cabine VIP Editada',
    preco: 50.00,
    senha: '12345678'
  });
  assert(editOk.status === 200 && editOk.data.servico.nome === 'Cabine VIP Editada' && parseFloat(editOk.data.servico.preco) === 50.00,
    'RF13: Edição de serviço validada com senha correta atualizada no banco');

  const delSenhaErrada = await callApi('DELETE', `/api/servicos/${idServicoTeste}`, {
    id_usuario: 3,
    senha: 'errada'
  });
  assert(delSenhaErrada.status === 401, 'RF13: Exclusão com senha incorreta bloqueada com HTTP 401');

  const delOk = await callApi('DELETE', `/api/servicos/${idServicoTeste}`, {
    id_usuario: 3,
    senha: '12345678'
  });
  assert(delOk.status === 200, 'RF13: Exclusão de serviço validada com senha correta');

  // -------------------------------------------------------------------------
  // RF12: Formas de pagamento segregadas por perfil
  // -------------------------------------------------------------------------
  console.log('\n📌 RF12: Formas de pagamento e recebimento por perfil');
  const cliDebito = await callApi('POST', '/api/pagamentos', {
    id_usuario: 1,
    tipo: 'cartao_debito',
    dados: { numero_mascarado: '•••• 8812', titular: 'ISABELA SANTOS', bandeira: 'Visa' }
  });
  assert(cliDebito.status === 200, 'RF12: Cliente pode cadastrar Cartão de Débito');

  const cliPixBloqueado = await callApi('POST', '/api/pagamentos', {
    id_usuario: 1,
    tipo: 'pix',
    dados: { chave: 'teste@email.com' }
  });
  assert(cliPixBloqueado.status === 400, 'RF12: Cliente bloqueado de cadastrar PIX na aba de recebimento');

  const freePix = await callApi('POST', '/api/pagamentos', {
    id_usuario: 2,
    tipo: 'pix',
    dados: { tipo_chave: 'CPF', chave: '234.567.890-11', titular: 'Mariana Silva' }
  });
  assert(freePix.status === 200, 'RF12: Freelancer pode cadastrar Chave PIX');

  const salaoPixBloqueado = await callApi('POST', '/api/pagamentos', {
    id_usuario: 3,
    tipo: 'pix',
    dados: { chave: '12.345.678/0001-90' }
  });
  assert(salaoPixBloqueado.status === 400, 'RF12: Salão Parceiro bloqueado de cadastrar PIX (somente Conta Corrente)');

  const salaoContaOk = await callApi('POST', '/api/pagamentos', {
    id_usuario: 3,
    tipo: 'conta_corrente',
    dados: { banco: 'Itaú', agencia: '0124', conta: '48291-5', titular: 'Studio Elegance' }
  });
  assert(salaoContaOk.status === 200, 'RF12: Salão Parceiro cadastra Conta Corrente com sucesso');

  // -------------------------------------------------------------------------
  // RF03 & RF05 & RF04: Serviços adicionais, Pagamento (5 opções) e Reembolso
  // -------------------------------------------------------------------------
  console.log('\n📌 RF03, RF05 & RF04: Serviços adicionais na finalização, Pagamento e Reembolso');
  const atendRes = await callApi('POST', '/api/atendimentos', {
    id_cliente: 1,
    id_freelancer: 2,
    id_salao: 3,
    servico: 'Escova Modeladora',
    tipo: 'No Salão',
    status: 'Em Andamento',
    valor_total: 100.00,
    taxa_salao: 20.00
  });
  const idAt = atendRes.data.atendimento.id_atendimento;
  cleanupIds.atendimentos.push(idAt);
  assert(atendRes.status === 201 && atendRes.data.atendimento.cliente_avaliacao > 0,
    'RF17: Atendimento criado já retorna a nota média da Cliente (cliente_avaliacao)');

  // RF03: Finalizar com serviço adicional de R$ 50
  const finRes = await callApi('PUT', `/api/atendimentos/${idAt}/finalizar`, {
    servicos_adicionais: [{ nome: 'Hidratação Express', preco: 50.00 }]
  });
  assert(finRes.status === 200 && Math.abs(finRes.data.atendimento.valor_total - 150.00) < 0.01,
    'RF03: Freelancer adicionou serviço extra (+R$ 50) atualizando total para R$ 150.00');
  assert(finRes.data.atendimento.status_pagamento === 'Pendente',
    'RF03/RF05: Após finalizar, pagamento fica Pendente aguardando escolha da cliente');

  // RF05: Testar pagamento com Apple Pay (e checar cashback)
  const saldoAntesPgto = UsuarioModel.findById(1).saldo;
  const pgRes = await callApi('POST', `/api/atendimentos/${idAt}/pagar`, {
    metodo_pagamento: 'apple_pay'
  });
  assert(pgRes.status === 200 && pgRes.data.atendimento.status_pagamento === 'Pago' && pgRes.data.atendimento.metodo_pagamento === 'apple_pay',
    'RF05: Pagamento pós-atendimento com Apple Pay confirmado');
  assert(pgRes.data.cashback_gerado === 3.00 && Math.abs(pgRes.data.cliente_saldo_atualizado - (saldoAntesPgto + 3.00)) < 0.01,
    'RF05: Cashback de 2% (+R$ 3.00) creditado na carteira da cliente');

  // RF04: Reembolso em Saldo na conta
  const saldoAntesReemb = UsuarioModel.findById(1).saldo;
  const reembSaldoRes = await callApi('POST', '/api/reembolsos', {
    id_atendimento: idAt,
    id_cliente: 1,
    valor: 150.00,
    destino: 'saldo'
  });
  assert(reembSaldoRes.status === 201 && Math.abs(reembSaldoRes.data.cliente_saldo - (saldoAntesReemb + 150.00)) < 0.01,
    'RF04: Reembolso como Saldo na conta creditou +R$ 150.00 imediatamente na carteira');

  // RF05: Pagar outro atendimento usando Saldo em Carteira / Cashback
  const atendSaldo = AtendimentoModel.create({
    id_cliente: 1,
    id_freelancer: 2,
    servico: 'Design de Sobrancelhas',
    tipo: 'Domicílio',
    valor_total: 60.00
  });
  cleanupIds.atendimentos.push(atendSaldo.id_atendimento);
  AtendimentoModel.finalizarComAdicionais(atendSaldo.id_atendimento, { servicos_adicionais: [] });
  const saldoAntesCarteira = UsuarioModel.findById(1).saldo;
  const pgCarteira = await callApi('POST', `/api/atendimentos/${atendSaldo.id_atendimento}/pagar`, {
    metodo_pagamento: 'saldo_carteira'
  });
  assert(pgCarteira.status === 200 && Math.abs(pgCarteira.data.cliente_saldo_atualizado - (saldoAntesCarteira - 60.00)) < 0.01,
    'RF05: Pagamento com Saldo em Carteira/Cashback debitou corretamente R$ 60.00');

  // RF04: Testar opções PIX e Conta Bancária para reembolso
  const reembPix = await callApi('POST', '/api/reembolsos', {
    id_atendimento: atendSaldo.id_atendimento,
    id_cliente: 1,
    valor: 60.00,
    destino: 'pix',
    dados_destino: { tipo_chave: 'Celular', chave: '(11) 98765-4321' }
  });
  assert(reembPix.status === 201 && reembPix.data.reembolso.destino === 'pix',
    'RF04: Solicitação de reembolso via PIX registrada com sucesso');

  const reembBanco = await callApi('POST', '/api/reembolsos', {
    id_atendimento: atendSaldo.id_atendimento,
    id_cliente: 1,
    valor: 60.00,
    destino: 'conta_bancaria',
    dados_destino: { banco: 'Nubank', agencia: '0001', conta: '998877-1', titular: 'Isabela Santos' }
  });
  assert(reembBanco.status === 201 && reembBanco.data.reembolso.destino === 'conta_bancaria',
    'RF04: Solicitação de reembolso via Conta Bancária registrada com sucesso');

  // -------------------------------------------------------------------------
  // RF15, RF16, RF17, RF18: Avaliação Bidirecional & Avaliação Cega (Simultânea / 24h)
  // -------------------------------------------------------------------------
  console.log('\n📌 RF15, RF16, RF17 & RF18: Avaliação Bidirecional e Avaliação Cega');
  // Criar um usuário de teste para validar recálculo isolado de média
  const proTeste = UsuarioModel.create({
    nome_completo: 'Pro Avaliacao Teste',
    email: `pro.aval.${Date.now()}@teste.com`,
    senha: '12345678',
    tipo_perfil: 'Freelancer'
  });
  cleanupIds.usuarios.push(proTeste.id_usuario);
  const cliTeste = UsuarioModel.create({
    nome_completo: 'Cli Avaliacao Teste',
    email: `cli.aval.${Date.now()}@teste.com`,
    senha: '12345678',
    tipo_perfil: 'Cliente'
  });
  cleanupIds.usuarios.push(cliTeste.id_usuario);
  const atAval = AtendimentoModel.create({
    id_cliente: cliTeste.id_usuario,
    id_freelancer: proTeste.id_usuario,
    id_salao: 3,
    servico: 'Corte & Escova',
    tipo: 'No Salão',
    valor_total: 120.00
  });
  cleanupIds.atendimentos.push(atAval.id_atendimento);
  AtendimentoModel.updateStatus(atAval.id_atendimento, 'Concluído');

  // 1) Cliente avalia Freelancer (nota 3) -> Deve ficar OCULTA (cega) até Freelancer avaliar ou 24h
  const avCli = await callApi('POST', '/api/avaliacoes', {
    id_atendimento: atAval.id_atendimento,
    id_avaliador: cliTeste.id_usuario,
    id_avaliado: proTeste.id_usuario,
    papel_avaliador: 'Cliente',
    papel_avaliado: 'Freelancer',
    nota: 3,
    tags: ['Pontual'],
    comentario: 'Bom atendimento!'
  });
  assert(avCli.status === 201 && avCli.data.liberada === false,
    'RF15/RF18: Avaliação da Cliente permanece oculta (liberada=false) enquanto Freelancer não avalia');

  const pubAntes = await callApi('GET', `/api/avaliacoes/usuario/${proTeste.id_usuario}`);
  assert(pubAntes.data.total_avaliacoes === 0 && parseFloat(UsuarioModel.findById(proTeste.id_usuario).avaliacao) === 5.0,
    'RF18: Avaliação cega NÃO aparece no perfil público e NÃO recalcula média antes da contraparte');

  const visaoProAntes = await callApi('GET', `/api/avaliacoes/atendimento/${atAval.id_atendimento}?viewer_id=${proTeste.id_usuario}`);
  assert(visaoProAntes.data.count === 0,
    'RF18: Freelancer não consegue visualizar a nota que recebeu antes de avaliar');

  // 2) Freelancer avalia Cliente (nota 4) -> AMBAS devem ser liberadas simultaneamente!
  const avPro = await callApi('POST', '/api/avaliacoes', {
    id_atendimento: atAval.id_atendimento,
    id_avaliador: proTeste.id_usuario,
    id_avaliado: cliTeste.id_usuario,
    papel_avaliador: 'Freelancer',
    papel_avaliado: 'Cliente',
    nota: 4,
    tags: ['Pontual', 'Educada']
  });
  assert(avPro.status === 201 && avPro.data.liberada === true,
    'RF16/RF18: Após ambas as partes avaliarem, avaliação cega é liberada simultaneamente!');

  const pubDepois = await callApi('GET', `/api/avaliacoes/usuario/${proTeste.id_usuario}`);
  assert(pubDepois.data.total_avaliacoes === 1 && Math.abs(pubDepois.data.media - 3.0) < 0.01,
    'RF17/RF18: Perfil público da Freelancer exibe comentário e média recalculada (3.0)');
  assert(Math.abs(parseFloat(UsuarioModel.findById(cliTeste.id_usuario).avaliacao) - 4.0) < 0.01,
    'RF17/RF18: Média da Cliente recalculada automaticamente (4.0)');

  // 3) Regra das 24 horas (RF18): avaliação unilateral com mais de 24h é liberada automaticamente
  const at24h = AtendimentoModel.create({
    id_cliente: cliTeste.id_usuario,
    id_freelancer: proTeste.id_usuario,
    servico: 'Manicure Express',
    tipo: 'Domicílio',
    valor_total: 80.00
  });
  cleanupIds.atendimentos.push(at24h.id_atendimento);
  db.run("UPDATE atendimento SET status = 'Concluído', concluido_em = datetime('now', '-25 hours') WHERE id_atendimento = ?", [at24h.id_atendimento]);
  const av24h = await callApi('POST', '/api/avaliacoes', {
    id_atendimento: at24h.id_atendimento,
    id_avaliador: cliTeste.id_usuario,
    id_avaliado: proTeste.id_usuario,
    papel_avaliador: 'Cliente',
    papel_avaliado: 'Freelancer',
    nota: 5,
    tags: ['Excelente acabamento'],
    comentario: 'Perfeito!'
  });
  assert(av24h.status === 201 && av24h.data.liberada === true,
    'RF18: Avaliação unilateral após prazo de 24 horas é liberada automaticamente');
  assert(Math.abs(parseFloat(UsuarioModel.findById(proTeste.id_usuario).avaliacao) - 4.0) < 0.01,
    'RF18: Média recalculada corretamente após liberação de 24h ((3+5)/2 = 4.0)');

  // -------------------------------------------------------------------------
  // RNF01 & RNF02: Troca de Telefone via E-mail, Troca de E-mail via WhatsApp/SMS & Perfil Freelancer
  // -------------------------------------------------------------------------
  console.log('\n📌 RNF01 & RNF02: Troca segura de Telefone/E-mail em todos os perfis e Perfil Freelancer');
  const solTel = await callApi('POST', `/api/usuarios/${cliTeste.id_usuario}/solicitar-troca-contato`, {
    tipo_alteracao: 'telefone',
    novo_valor: '(11) 97777-6666',
    canal: 'email'
  });
  assert(solTel.status === 200 && solTel.data.canal === 'email' && solTel.data.codigo_simulacao.length === 6,
    'RNF01: Solicitação de troca de telefone envia código via E-mail');

  const confTel = await callApi('POST', `/api/usuarios/${cliTeste.id_usuario}/confirmar-troca-contato`, {
    tipo_alteracao: 'telefone',
    codigo: solTel.data.codigo_simulacao,
    novo_valor: '(11) 97777-6666'
  });
  assert(confTel.status === 200 && confTel.data.user.telefone === '(11) 97777-6666',
    'RNF01: Telefone atualizado com sucesso após validação do código enviado por e-mail');

  const novoEmailPro = `pro.novo.${Date.now()}@teste.com`;
  const solEmail = await callApi('POST', `/api/usuarios/${proTeste.id_usuario}/solicitar-troca-contato`, {
    tipo_alteracao: 'email',
    novo_valor: novoEmailPro,
    canal: 'whatsapp'
  });
  assert(solEmail.status === 200 && solEmail.data.canal === 'whatsapp',
    'RNF01: Solicitação de troca de e-mail envia código via WhatsApp (disponível também em Freelancer/Salão)');

  const confEmail = await callApi('POST', `/api/usuarios/${proTeste.id_usuario}/confirmar-troca-contato`, {
    tipo_alteracao: 'email',
    codigo: solEmail.data.codigo_simulacao,
    novo_valor: novoEmailPro
  });
  assert(confEmail.status === 200 && confEmail.data.user.email === novoEmailPro,
    'RNF01: E-mail atualizado com sucesso após validação via WhatsApp/SMS');

  // Auditoria estática das views RNF01 e RNF02
  const editarPerfilSrc = fs.readFileSync(path.join(__dirname, 'js/views/editarPerfilView.js'), 'utf8');
  const perfilSrc = fs.readFileSync(path.join(__dirname, 'js/views/perfilView.js'), 'utf8');
  assert(!editarPerfilSrc.includes('edit-preco') && !editarPerfilSrc.includes('Preço Estimado (R$)'),
    'RNF02: Campo "Preço Estimado" removido de Meus Dados Cadastrais do Freelancer');
  assert(editarPerfilSrc.includes('Modalidade de Atendimento') && perfilSrc.includes('Modalidade de Atendimento Ativa'),
    'RNF02: Modalidade de Atendimento com destaque tanto no Perfil quanto em Meus Dados Cadastrais');
  assert(editarPerfilSrc.includes('abrirModalTrocaTelefone') && editarPerfilSrc.includes('abrirModalTrocaEmail'),
    'RNF01: Opções de troca de Telefone (via E-mail) e E-mail (via WhatsApp/SMS) presentes para todos os perfis');

  // -------------------------------------------------------------------------
  // NOVO PDF: RF11, RF12, RF13 (3 Níveis de Produtos) + RF24 & RNF09 (Avatar Facial) + Logo
  // -------------------------------------------------------------------------
  console.log('\n📌 RF11, RF12 & RF13 (PDF): 3 Níveis de Cobrança Freelancer/Salão (Produtos)');
  const espDualInvalido = await callApi('POST', '/api/espacos', {
    id_salao: 3,
    tipo_espaco: 'Cadeira Inválida',
    preco_hora_sem_produtos: 40.00,
    preco_hora_com_produtos: 30.00
  });
  assert(espDualInvalido.status === 400,
    'RF12: Rejeita tarifa com produtos menor que a tarifa base sem produtos');

  const espDualRes = await callApi('POST', '/api/espacos', {
    id_salao: 3,
    tipo_espaco: 'Cadeira Dual-Tier RF12',
    preco_hora_sem_produtos: 30.00,
    preco_hora_com_produtos: 48.00
  });
  assert(espDualRes.status === 201 && espDualRes.data.espaco.preco_hora_sem_produtos === 30.00 && espDualRes.data.espaco.preco_hora_com_produtos === 48.00,
    'RF12: Salão cadastra tarifa sem produtos (R$ 30/h) e com produtos básicos (R$ 48/h)');
  const idEspDual = espDualRes.data.espaco.id_espaco;
  cleanupIds.espacos.push(idEspDual);

  const resComProd = await callApi('PUT', `/api/espacos/${idEspDual}/reserva`, {
    id_freelancer: 2,
    duracao_horas: 2,
    modalidade_espaco: 'com_produtos'
  });
  assert(resComProd.status === 200 && resComProd.data.espaco.modalidade_reserva === 'com_produtos' && Math.abs(resComProd.data.espaco.valor_reserva_total - 96.00) < 0.01,
    'RF11: Reserva com "com_produtos" por 2h aplica tarifa R$ 48/h = R$ 96.00');

  const resSemProd = await callApi('PUT', `/api/espacos/${idEspDual}/reserva`, {
    id_freelancer: 2,
    duracao_horas: 2,
    modalidade_espaco: 'sem_produtos'
  });
  assert(resSemProd.status === 200 && resSemProd.data.espaco.modalidade_reserva === 'sem_produtos' && Math.abs(resSemProd.data.espaco.valor_reserva_total - 60.00) < 0.01,
    'RF11: Reserva com "sem_produtos" (Coworking Seco) por 2h aplica tarifa R$ 30/h = R$ 60.00');

  // RF13 (Modalidade 3): Insumos específicos do salão repassados diretamente ao Salão no Split Payment
  const receitaSalaoAntes = UsuarioModel.findById(3).receita_passiva_mes;
  const atInsumoRes = await callApi('POST', '/api/atendimentos', {
    id_cliente: 1,
    id_freelancer: 2,
    id_espaco: idEspDual,
    id_salao: 3,
    servico: 'Coloração Premium',
    tipo: 'No Salão',
    modalidade_espaco: 'com_produtos',
    status: 'Em Andamento',
    valor_total: 100.00,
    taxa_salao: 20.00
  });
  const idAtInsumo = atInsumoRes.data.atendimento.id_atendimento;
  cleanupIds.atendimentos.push(idAtInsumo);
  assert(atInsumoRes.status === 201 && atInsumoRes.data.atendimento.modalidade_espaco === 'com_produtos',
    'RF11: Coluna modalidade_espaco gravada no atendimento ("com_produtos")');

  const finInsumoRes = await callApi('PUT', `/api/atendimentos/${idAtInsumo}/finalizar`, {
    servicos_adicionais: [],
    insumos_salao: [{ nome: 'Ampola Kérastase', preco: 45.00 }]
  });
  assert(finInsumoRes.status === 200 && Math.abs(finInsumoRes.data.atendimento.valor_total - 145.00) < 0.01,
    'RF13: Insumo específico do salão (+R$ 45.00) somado ao total do cliente (R$ 145.00)');
  assert(Math.abs(finInsumoRes.data.atendimento.taxa_salao - 65.00) < 0.01 && Math.abs(finInsumoRes.data.atendimento.valor_liquido - 70.00) < 0.01,
    'RF13: Insumo do salão (R$ 45) repassado 100% ao Salão no Split Payment (taxa_salao=R$ 65, líquido freelancer=R$ 70)');
  const receitaSalaoDepois = UsuarioModel.findById(3).receita_passiva_mes;
  assert(Math.abs((receitaSalaoDepois - receitaSalaoAntes) - 65.00) < 0.01,
    'RF13: Receita passiva do Salão Parceiro creditada com locação + insumo extra (+R$ 65.00)');

  console.log('\n📌 RF24 & RNF09 (PDF): Upload Seguro e Validação Facial da Foto de Perfil + Novo Logo');
  // PNG mínimo válido de 1x1 pixel (magic bytes corretos)
  const validPngBase64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

  const avSemBio = await callApi('POST', '/api/usuarios/1/avatar', {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: false, faceCount: 0, confidence: 0 }
  });
  assert(avSemBio.status === 422, 'RF24: Upload bloqueado sem pré-validação facial aprovada');

  const avGrupo = await callApi('POST', '/api/usuarios/1/avatar', {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 2, confidence: 0.95 }
  });
  assert(avGrupo.status === 422, 'RF24: Upload bloqueado para foto em grupo (faceCount = 2)');

  const avBaixaConfianca = await callApi('POST', '/api/usuarios/1/avatar', {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.72 }
  });
  assert(avBaixaConfianca.status === 422, 'RF24: Upload bloqueado quando confidence score < 80%');

  const avAnimeBloqueado = await callApi('POST', '/api/usuarios/1/avatar', {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.94, realPhotoCheck: false, syntheticScore: 7 }
  });
  assert(avAnimeBloqueado.status === 422, 'RF24: Upload bloqueado para anime/desenho/ilustração (realPhotoCheck=false / syntheticScore>=3)');

  const avFormatoInvalido = await callApi('POST', '/api/usuarios/1/avatar', {
    imageData: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    mimeType: 'image/gif',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.94 }
  });
  assert(avFormatoInvalido.status === 400, 'RNF09: Upload bloqueado para formato não permitido (GIF)');

  const avMagicFalso = await callApi('POST', '/api/usuarios/1/avatar', {
    imageData: 'data:image/png;base64,' + Buffer.from('NOT_A_REAL_PNG_FILE').toString('base64'),
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.94 }
  });
  assert(avMagicFalso.status === 400, 'RNF09: Upload bloqueado quando magic bytes não correspondem a PNG/JPEG/WEBP');

  const avValido = await callApi('POST', '/api/usuarios/1/avatar', {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.94 }
  });
  assert(avValido.status === 200 && avValido.data.avatar && avValido.data.avatar.startsWith('/uploads/avatars/'),
    'RF24/RNF09: Upload válido salvo em /uploads/avatars/ e coluna usuario.avatar atualizada');
  if (avValido.data && avValido.data.avatar) {
    const savedDiskPath = path.join(__dirname, avValido.data.avatar);
    assert(fs.existsSync(savedDiskPath), 'RNF09: Arquivo de foto de perfil persistido fisicamente no servidor');
    cleanupIds.files.push(savedDiskPath);
  }

  // Verificar arquivos do novo logo e integração nas telas
  assert(fs.existsSync(path.join(__dirname, 'assets/logo-glamgo.jpg')) &&
         fs.existsSync(path.join(__dirname, 'assets/logo-glamgo.png')) &&
         fs.existsSync(path.join(__dirname, 'assets/logo-glamgo-white.png')),
    'Logo GlamGo instalado em assets/logo-glamgo.{jpg,png} e assets/logo-glamgo-white.png');

  // ==================================================================
  // 8. RF25, RF26 & RF27: Ajuda e Suporte (FAQ Dinâmico, Tickets e Gestão Admin)
  // ==================================================================
  console.log('\n📌 RF25, RF26 & RF27: Central de FAQ Dinâmica, Tickets e Gestão Administrativa');

  // RF25: FAQ filtrado dinamicamente por perfil (Cliente, Freelancer, Salão Parceiro)
  const faqCli = await callApi('GET', '/api/suporte/faq?perfil=Cliente');
  assert(faqCli.status === 200 && faqCli.data.items.length >= 5 && faqCli.data.items.every(i => i.perfil === 'Cliente'),
    'RF25: FAQ retorna perguntas exclusivas do perfil Cliente');

  const faqFree = await callApi('GET', '/api/suporte/faq?perfil=Freelancer');
  assert(faqFree.status === 200 && faqFree.data.items.length >= 5 && faqFree.data.items.every(i => i.perfil === 'Freelancer'),
    'RF25: FAQ retorna perguntas exclusivas do perfil Freelancer');

  const faqSalao = await callApi('GET', '/api/suporte/faq?perfil=Salao');
  assert(faqSalao.status === 200 && faqSalao.data.items.length >= 5 && faqSalao.data.items.every(i => i.perfil === 'Salao'),
    'RF25: FAQ retorna perguntas exclusivas do perfil Salão Parceiro');

  const faqBusca = await callApi('GET', '/api/suporte/faq?perfil=Cliente&q=reembolso');
  assert(faqBusca.status === 200 && faqBusca.data.items.length >= 1,
    'RF25: Busca por palavra-chave no FAQ filtra resultados corretamente');

  // RF26: Abertura de chamado categorizado com vínculo a atendimento específico
  const ticketInvalido = await callApi('POST', '/api/suporte/tickets', {
    id_usuario: 1,
    categoria: 'Pagamento / Cobrança'
  });
  assert(ticketInvalido.status === 400, 'RF26: Bloqueia abertura de chamado sem assunto/descrição');

  const ticketCriado = await callApi('POST', '/api/suporte/tickets', {
    id_usuario: 1,
    papel_usuario: 'Cliente',
    categoria: 'Reembolso / Estorno',
    assunto: 'Teste RF26 estorno atendimento vinculado',
    descricao: 'Solicito verificação do reembolso vinculado ao atendimento #1002.',
    id_atendimento: 1002,
    prioridade: 'Alta'
  });
  assert(ticketCriado.status === 201 && ticketCriado.data.ticket && ticketCriado.data.ticket.protocolo.startsWith('GG-SUP-'),
    'RF26: Usuário abriu chamado categorizado com protocolo único');
  const ticketId = ticketCriado.data.ticket.id_ticket;
  cleanupIds.tickets.push(ticketId);

  assert(Number(ticketCriado.data.ticket.id_atendimento) === 1002 && ticketCriado.data.ticket.status === 'Aberto',
    'RF26: Chamado vinculou atendimento #1002 e iniciou com status "Aberto" e histórico');
  assert(Array.isArray(ticketCriado.data.ticket.historico) && ticketCriado.data.ticket.historico.length === 1,
    'RF26: Histórico inicial registrado no chamado');

  // RF26: Usuário adiciona réplica no histórico do chamado
  const replicaRes = await callApi('POST', `/api/suporte/tickets/${ticketId}/mensagens`, {
    id_usuario: 1,
    mensagem: 'Segue informação complementar do comprovante.'
  });
  assert(replicaRes.status === 200 && replicaRes.data.ticket.historico.length === 2,
    'RF26: Réplica do usuário adicionada corretamente ao histórico do ticket');

  // RF27: Segurança - Não administrador bloqueado de responder como admin
  const naoAdminBloqueado = await callApi('PUT', `/api/admin/suporte/tickets/${ticketId}`, {
    id_admin: 1,
    status: 'Resolvido',
    resposta_admin: 'Tentativa não autorizada'
  });
  assert(naoAdminBloqueado.status === 403, 'RF27: Usuário não-Administrador bloqueado (HTTP 403) ao tentar gerir chamado');

  // RF27: Administrador filtra chamados por status, perfil e categoria
  const adminFiltro = await callApi('GET', '/api/suporte/tickets?status=Aberto&papel_usuario=Cliente&categoria=Reembolso%20%2F%20Estorno');
  assert(adminFiltro.status === 200 && adminFiltro.data.tickets.some(t => t.id_ticket === ticketId),
    'RF27: Administrador visualiza e filtra chamados por status, perfil e categoria');

  // RF27: Administrador responde e altera status do chamado
  const adminResp = await callApi('PUT', `/api/admin/suporte/tickets/${ticketId}`, {
    id_admin: 99,
    status: 'Respondido',
    prioridade: 'Urgente',
    resposta_admin: 'Verificamos seu atendimento #1002 e o estorno foi aprovado com sucesso.'
  });
  assert(adminResp.status === 200 && adminResp.data.ticket.status === 'Respondido' && adminResp.data.ticket.prioridade === 'Urgente',
    'RF27: Administrador respondeu e alterou status/prioridade do chamado no banco');
  assert(adminResp.data.ticket.historico.length === 3 && adminResp.data.ticket.resposta_admin.includes('estorno foi aprovado'),
    'RF26/RF27: Resposta do Administrador registrada no histórico e visível para o usuário');

  // Verificar que o usuário enxerga o status atualizado e a resposta do Admin na sua listagem
  const meusTickets = await callApi('GET', '/api/suporte/tickets?id_usuario=1');
  const ticketAtualizado = meusTickets.data.tickets.find(t => t.id_ticket === ticketId);
  assert(ticketAtualizado && ticketAtualizado.status === 'Respondido' && Boolean(ticketAtualizado.respondido_em),
    'RF26: Usuário acompanha status atualizado ("Respondido") e resposta do suporte em Meus Chamados');

  // ==================================================================
  // 9. Taxa Fixa de Produtos em Serviços por Hora do Salão (não multiplica por hora)
  // ==================================================================
  console.log('\n📌 Taxa Fixa de Produtos do Salão (Espaço R$/h + Produtos Fixo)');
  const srvFixoRes = await callApi('POST', '/api/servicos', {
    id_usuario: 3,
    nome: 'Cadeira Coloração Premium Teste',
    descricao: 'Espaço por hora com taxa fixa opcional de produtos',
    preco: 50,
    preco_produtos_fixo: 25,
    senha: '12345678'
  });
  assert(srvFixoRes.status === 201 && parseFloat(srvFixoRes.data.servico.preco) === 50 && parseFloat(srvFixoRes.data.servico.preco_produtos_fixo) === 25,
    'Salão cadastra serviço R$ 50/h + R$ 25 fixo de produtos');
  cleanupIds.servicos.push(srvFixoRes.data.servico.id_servico);

  const espFixoRes = await callApi('POST', '/api/espacos', {
    id_salao: 3,
    tipo_espaco: 'Cadeira Teste Taxa Fixa',
    preco_hora_sem_produtos: 50
  });
  cleanupIds.espacos.push(espFixoRes.data.espaco.id_espaco);

  const resComProdFixo = await callApi('PUT', `/api/espacos/${espFixoRes.data.espaco.id_espaco}/reserva`, {
    id_freelancer: 2,
    duracao_horas: 3,
    modalidade_espaco: 'com_produtos',
    servico_selecionado: 'Cadeira Coloração Premium Teste',
    preco_hora_override: 50,
    taxa_produtos_fixo: 25
  });
  assert(resComProdFixo.status === 200 && parseFloat(resComProdFixo.data.espaco.valor_reserva_total) === 175,
    'Reserva 3h × R$ 50/h + R$ 25 fixo (sem multiplicar por hora) = R$ 175.00');

  const resSemProdFixo = await callApi('PUT', `/api/espacos/${espFixoRes.data.espaco.id_espaco}/reserva`, {
    id_freelancer: 2,
    duracao_horas: 3,
    modalidade_espaco: 'sem_produtos',
    servico_selecionado: 'Cadeira Coloração Premium Teste',
    preco_hora_override: 50,
    taxa_produtos_fixo: 25
  });
  assert(resSemProdFixo.status === 200 && parseFloat(resSemProdFixo.data.espaco.valor_reserva_total) === 150,
    'Reserva 3h × R$ 50/h sem produtos ignora taxa fixa = R$ 150.00');

  // ==================================================================
  // 10. RF30, RF28 & RF29: Google OAuth 2.0, Foto Pós-Cadastro ("Agora não") e Bloqueios
  // ==================================================================
  console.log('\n📌 RF30, RF28 & RF29: Google OAuth 2.0, Foto Pós-Cadastro e Bloqueio Operacional');

  const gCfg = await callApi('GET', '/api/auth/google/config');
  assert(gCfg.status === 200 && gCfg.data.androidOptimized === true,
    'RF30: Endpoint de configuração Google OAuth 2.0 ativo e otimizado para Android');

  const tsG = Date.now();
  const gCliEmail = `google.cli.${tsG}@gmail.com`;
  const gFreeEmail = `google.free.${tsG}@gmail.com`;
  const gSalaoEmail = `google.salao.${tsG}@gmail.com`;

  const gNovo = await callApi('POST', '/api/auth/google', {
    google_id: `sub_cli_${tsG}`,
    email: gCliEmail,
    nome_completo: 'Beatriz Google Cliente',
    platform: 'android'
  });
  assert(gNovo.status === 200 && gNovo.data.isNewUser === true && gNovo.data.needsProfileCompletion === true && gNovo.data.googleProfile.email === gCliEmail,
    'RF30: Novo login Google importa nome/e-mail e direciona para seleção de perfil e dados restantes');

  const gSalaoSemCnpj = await callApi('POST', '/api/auth/google/complete', {
    google_id: `sub_sal_${tsG}`,
    email: gSalaoEmail,
    nome_completo: 'Salão Google Teste',
    tipo_perfil: 'Salao',
    telefone: '(11) 98888-7777'
  });
  assert(gSalaoSemCnpj.status === 400,
    'RF30: Conclusão de cadastro Google para Salão exige CNPJ obrigatório');

  const gCliDone = await callApi('POST', '/api/auth/google/complete', {
    google_id: `sub_cli_${tsG}`,
    email: gCliEmail,
    nome_completo: 'Beatriz Google Cliente',
    tipo_perfil: 'Cliente',
    telefone: '(11) 98888-1111'
  });
  assert(gCliDone.status === 201 && gCliDone.data.user.auth_provider === 'google' && Number(gCliDone.data.user.foto_validada) === 0 && gCliDone.data.requiresPhotoValidation === true,
    'RF30/RF28: Cadastro Google Cliente concluído com foto_validada=0 (encaminhado para tela de foto)');
  const gCliId = gCliDone.data.user.id_usuario;
  cleanupIds.usuarios.push(gCliId);

  const gLoginExistente = await callApi('POST', '/api/auth/google', {
    google_id: `sub_cli_${tsG}`,
    email: gCliEmail,
    nome_completo: 'Beatriz Google Cliente',
    platform: 'android'
  });
  assert(gLoginExistente.status === 200 && gLoginExistente.data.isNewUser === false && gLoginExistente.data.user.id_usuario === gCliId,
    'RF30: Login Google subsequente autentica diretamente a conta existente');

  const gFreeDone = await callApi('POST', '/api/auth/google/complete', {
    google_id: `sub_free_${tsG}`,
    email: gFreeEmail,
    nome_completo: 'Carla Google Freelancer',
    tipo_perfil: 'Freelancer',
    telefone: '(11) 98888-2222',
    cpf: '123.456.789-00'
  });
  assert(gFreeDone.status === 201 && Number(gFreeDone.data.user.foto_validada) === 0 && Number(gFreeDone.data.user.is_online) === 0,
    'RF28/RF29: Nova Freelancer inicia com foto_validada=0 e offline até validar foto');
  const gFreeId = gFreeDone.data.user.id_usuario;
  cleanupIds.usuarios.push(gFreeId);

  const gSalaoDone = await callApi('POST', '/api/auth/google/complete', {
    google_id: `sub_sal_${tsG}`,
    email: gSalaoEmail,
    nome_completo: 'Salão Google Teste',
    tipo_perfil: 'Salao',
    telefone: '(11) 98888-3333',
    cnpj: '11.222.333/0001-81'
  });
  assert(gSalaoDone.status === 201 && Number(gSalaoDone.data.user.foto_validada) === 0,
    'RF30/RF28: Novo Salão Parceiro via Google salvo com CNPJ e foto_validada=0');
  const gSalaoId = gSalaoDone.data.user.id_usuario;
  cleanupIds.usuarios.push(gSalaoId);

  // RF29: Bloqueios enquanto foto_validada = 0
  const cliBloqAgend = await callApi('POST', '/api/atendimentos', {
    id_cliente: gCliId,
    id_freelancer: 2,
    servico: 'Escova Express',
    tipo: 'Domicílio',
    valor_total: 90
  });
  assert(cliBloqAgend.status === 403 && cliBloqAgend.data.code === 'PHOTO_VALIDATION_REQUIRED',
    'RF29: Cliente sem foto validada bloqueado (HTTP 403) ao tentar agendar/solicitar atendimento');

  const freeBloqOnline = await callApi('PUT', `/api/usuarios/${gFreeId}/status-online`, { is_online: true });
  assert(freeBloqOnline.status === 403 && freeBloqOnline.data.code === 'PHOTO_VALIDATION_REQUIRED',
    'RF29: Freelancer sem foto validada bloqueado (HTTP 403) ao tentar ficar online');

  const atPendParaFree = AtendimentoModel.create({
    id_cliente: 1,
    id_freelancer: gFreeId,
    servico: 'Manicure Teste RF29',
    tipo: 'Domicílio',
    status: 'Pendente',
    valor_total: 70
  });
  cleanupIds.atendimentos.push(atPendParaFree.id_atendimento);

  const freeBloqAceite = await callApi('PUT', `/api/atendimentos/${atPendParaFree.id_atendimento}/status`, { status: 'Em Andamento' });
  assert(freeBloqAceite.status === 403 && freeBloqAceite.data.code === 'PHOTO_VALIDATION_REQUIRED',
    'RF29: Freelancer sem foto validada bloqueado (HTTP 403) ao tentar aceitar chamado');

  const salaoBloqEspaco = await callApi('POST', '/api/espacos', {
    id_salao: gSalaoId,
    tipo_espaco: 'Cadeira Bloqueada RF29',
    preco_hora_sem_produtos: 40
  });
  assert(salaoBloqEspaco.status === 403 && salaoBloqEspaco.data.code === 'PHOTO_VALIDATION_REQUIRED',
    'RF29: Salão Parceiro sem foto validada bloqueado (HTTP 403) ao tentar anunciar espaço');

  // Validar foto das 3 contas e confirmar liberação total (RF29)
  const valCli = await callApi('POST', `/api/usuarios/${gCliId}/avatar`, {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.95, realPhotoCheck: true }
  });
  if (valCli.data && valCli.data.avatar) cleanupIds.files.push(path.join(__dirname, valCli.data.avatar));
  const cliLibAgend = await callApi('POST', '/api/atendimentos', {
    id_cliente: gCliId,
    id_freelancer: 2,
    servico: 'Escova Express Liberada',
    tipo: 'Domicílio',
    valor_total: 90
  });
  assert(cliLibAgend.status === 201, 'RF29: Após validar foto, Cliente consegue agendar atendimento normalmente');
  if (cliLibAgend.data && cliLibAgend.data.atendimento) cleanupIds.atendimentos.push(cliLibAgend.data.atendimento.id_atendimento);

  const valFree = await callApi('POST', `/api/usuarios/${gFreeId}/avatar`, {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.95, realPhotoCheck: true }
  });
  if (valFree.data && valFree.data.avatar) cleanupIds.files.push(path.join(__dirname, valFree.data.avatar));
  const freeLibOnline = await callApi('PUT', `/api/usuarios/${gFreeId}/status-online`, { is_online: true });
  const freeLibAceite = await callApi('PUT', `/api/atendimentos/${atPendParaFree.id_atendimento}/status`, { status: 'Em Andamento' });
  assert(freeLibOnline.status === 200 && freeLibAceite.status === 200,
    'RF29: Após validar foto, Freelancer consegue ficar online e aceitar chamados');

  const valSalao = await callApi('POST', `/api/usuarios/${gSalaoId}/avatar`, {
    imageData: validPngBase64,
    mimeType: 'image/png',
    biometricValidation: { passed: true, faceCount: 1, confidence: 0.95, realPhotoCheck: true }
  });
  if (valSalao.data && valSalao.data.avatar) cleanupIds.files.push(path.join(__dirname, valSalao.data.avatar));
  const salaoLibEspaco = await callApi('POST', '/api/espacos', {
    id_salao: gSalaoId,
    tipo_espaco: 'Cadeira Liberada RF29',
    preco_hora_sem_produtos: 40
  });
  assert(salaoLibEspaco.status === 201, 'RF29: Após validar foto, Salão Parceiro consegue anunciar espaços');
  if (salaoLibEspaco.data && salaoLibEspaco.data.espaco) cleanupIds.espacos.push(salaoLibEspaco.data.espaco.id_espaco);

  // Verificar presença do fluxo RF28 no frontend (Agora não -> Deseja continuar? -> Continuar / Cancelar + câmera)
  const authViewSrc = fs.readFileSync(path.join(__dirname, 'js/views/authView.js'), 'utf8');
  assert(authViewSrc.includes('Agora não') && authViewSrc.includes('Deseja continuar?') && authViewSrc.includes('iniciarCameraTempoRealAvatar') && authViewSrc.includes('Continuar') && authViewSrc.includes('Cancelar'),
    'RF28: Tela pós-cadastro possui envio/câmera em tempo real e aviso completo do botão "Agora não"');

  // ==================================================================
  // 11. API de Data e Horário em Tempo Real (/api/system/time + GlamGoClock)
  // ==================================================================
  console.log('\n📌 API de Data e Horário em Tempo Real');
  const timeRes = await callApi('GET', '/api/system/time?noExternal=1');
  assert(
    timeRes.status === 200 &&
    timeRes.data.success === true &&
    timeRes.data.timezone === 'America/Sao_Paulo' &&
    /^\d{4}-\d{2}-\d{2}$/.test(timeRes.data.dateIso) &&
    /^\d{2}:\d{2}:\d{2}$/.test(timeRes.data.timeWithSeconds) &&
    /^\d{4}-\d{2}-\d{2}$/.test(timeRes.data.maxBookingDateIso),
    'API /api/system/time retorna data ISO, hora com segundos, fuso Brasília e limite de agendamento em tempo real'
  );
  assert(fs.existsSync(path.join(__dirname, 'js/clock.js')), 'Serviço GlamGoClock instalado em js/clock.js');

  } finally {
    // Limpar todos os registros temporários criados durante o teste para manter o banco limpo
    for (const idTk of cleanupIds.tickets) {
      db.run('DELETE FROM ticket_suporte WHERE id_ticket = ?', [idTk]);
    }
    for (const idAt of cleanupIds.atendimentos) {
      db.run('DELETE FROM avaliacao WHERE id_atendimento = ?', [idAt]);
      db.run('DELETE FROM reembolso WHERE id_atendimento = ?', [idAt]);
      db.run('DELETE FROM transacao WHERE id_atendimento = ?', [idAt]);
      db.run('DELETE FROM atendimento WHERE id_atendimento = ?', [idAt]);
    }
    for (const idEsp of cleanupIds.espacos) {
      db.run('DELETE FROM espaco WHERE id_espaco = ?', [idEsp]);
    }
    for (const idSrv of cleanupIds.servicos) {
      db.run('DELETE FROM servico_ofertado WHERE id_servico = ?', [idSrv]);
    }
    for (const idUsr of cleanupIds.usuarios) {
      db.run('DELETE FROM avaliacao WHERE id_avaliador = ? OR id_avaliado = ?', [idUsr, idUsr]);
      db.run('DELETE FROM usuario WHERE id_usuario = ?', [idUsr]);
    }
    for (const fPath of cleanupIds.files) {
      try { if (fs.existsSync(fPath)) fs.unlinkSync(fPath); } catch (e) {}
    }
    db.run('UPDATE usuario SET saldo = ?, avatar = ? WHERE id_usuario = 1', [saldoOriginalCliente1, avatarOriginalCliente1]);
    db.run('UPDATE usuario SET saldo = ?, ganhos_hoje = ? WHERE id_usuario = 2', [saldoOriginalFree2, ganhosOriginalFree2]);
    db.run('UPDATE usuario SET receita_passiva_mes = ? WHERE id_usuario = 3', [receitaOriginalSalao3]);
  }

  console.log('\n====================================================================');
  console.log(` 📊 RESULTADO: ${passCount} passaram, ${failCount} falharam.`);
  console.log('====================================================================\n');

  if (failCount > 0) process.exit(1);
}

runTests().catch(err => {
  console.error('❌ Erro fatal:', err);
  process.exit(1);
});
