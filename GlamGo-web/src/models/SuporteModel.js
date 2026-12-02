/**
 * GlamGo - SuporteModel (RF25, RF26, RF27)
 * Gerencia a Central de FAQ filtrada por perfil (RF25), abertura e acompanhamento
 * de chamados/tickets com vínculo de atendimento e histórico (RF26), e gestão
 * administrativa de filtros, respostas e alteração de status (RF27).
 */

const { db } = require('../../database/db');

const VALID_STATUSES = ['Aberto', 'Em Análise', 'Respondido', 'Resolvido', 'Fechado'];
const VALID_PRIORITIES = ['Baixa', 'Normal', 'Alta', 'Urgente'];
const VALID_CATEGORIES = [
  'Pagamento / Cobrança',
  'Reembolso / Estorno',
  'Problema em Atendimento',
  'Espaço / Salão Parceiro',
  'Conta / Dados Cadastrais',
  'Avaliações',
  'Foto de Perfil / Validação',
  'Outros'
];

// RF25: Base de Perguntas Frequentes (FAQ) segmentada dinamicamente por perfil (alinhada ao documento GlamGo.pdf)
const FAQ_ITEMS = [
  // ===================== CLIENTE (10 perguntas) =====================
  {
    id: 'faq-cli-1',
    perfil: 'Cliente',
    categoria: 'Problema em Atendimento',
    pergunta: 'Como funciona o radar de 15 km e o pronto atendimento imediato?',
    resposta: 'O GlamGo usa o GPS do seu navegador com cálculo espacial no servidor (fórmula de Haversine) para listar automaticamente profissionais autônomas e salões parceiros disponíveis em um raio de até 15 km da sua localização atual, permitindo solicitar atendimento imediato ou agendado.'
  },
  {
    id: 'faq-cli-2',
    perfil: 'Cliente',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Posso escolher entre atendimento em domicílio ou em um Salão Parceiro?',
    resposta: 'Sim! Na tela inicial você pode filtrar entre "Todos", "Em Domicílio" (a profissional vai até a sua casa) ou "No Salão" (o atendimento acontece na estrutura de um Salão Parceiro credenciado próximo a você).'
  },
  {
    id: 'faq-cli-3',
    perfil: 'Cliente',
    categoria: 'Problema em Atendimento',
    pergunta: 'Como funciona o agendamento no calendário e o bloqueio de conflitos?',
    resposta: 'Você pode agendar atendimentos com até 30 dias de antecedência. O sistema verifica automaticamente os horários ocupados da profissional no banco de dados e bloqueia horários em conflito para evitar marcações duplicadas.'
  },
  {
    id: 'faq-cli-4',
    perfil: 'Cliente',
    categoria: 'Pagamento / Cobrança',
    pergunta: 'Quais formas de pagamento posso usar após o término do atendimento?',
    resposta: 'Assim que a profissional finalizar o serviço, você escolhe como pagar: PIX, Cartão de Crédito, Cartão de Débito Virtual/Online, Carteiras Digitais (Apple Pay / Google Pay) ou Saldo em Carteira / Cashback GlamGo.'
  },
  {
    id: 'faq-cli-5',
    perfil: 'Cliente',
    categoria: 'Reembolso / Estorno',
    pergunta: 'Como funciona o reembolso em caso de cancelamento ou problema no serviço?',
    resposta: 'Em caso de reembolso, você escolhe entre manter o valor imediatamente como Saldo na Carteira GlamGo (para usar em novos atendimentos) ou solicitar o estorno via Chave PIX ou Conta Bancária.'
  },
  {
    id: 'faq-cli-6',
    perfil: 'Cliente',
    categoria: 'Pagamento / Cobrança',
    pergunta: 'A profissional adicionou serviços extras ou insumos do salão. Como confirmo o valor?',
    resposta: 'Antes de encerrar o atendimento, todos os serviços adicionais e eventuais insumos de alto custo utilizados no salão aparecem detalhados no resumo pós-atendimento antes de você confirmar o pagamento.'
  },
  {
    id: 'faq-cli-7',
    perfil: 'Cliente',
    categoria: 'Avaliações',
    pergunta: 'Como funciona a avaliação cega (24h) e a privacidade das avaliações de clientes?',
    resposta: 'Na GlamGo vale a avaliação simultânea (avaliação cega): notas e comentários só são revelados quando ambas as partes avaliam ou após 24 horas. Além disso, para proteger clientes (pessoas físicas), comentários em texto livre sobre clientes não são expostos publicamente — os prestadores veem apenas a nota média e indicadores objetivos.'
  },
  {
    id: 'faq-cli-8',
    perfil: 'Cliente',
    categoria: 'Foto de Perfil / Validação',
    pergunta: 'Por que minha foto de perfil foi recusada na validação biométrica?',
    resposta: 'Por segurança (RF24/RNF09), aceitamos apenas fotografias reais de 1 rosto humano (JPEG, PNG ou WEBP até 5 MB) com confiança facial mínima de 80%. Fotos em grupo, paisagens, desenhos, anime, webtoon, avatares 3D e fotos de animais são bloqueados automaticamente.'
  },
  {
    id: 'faq-cli-9',
    perfil: 'Cliente',
    categoria: 'Conta / Dados Cadastrais',
    pergunta: 'Como alterar meu número de telefone ou e-mail cadastrado?',
    resposta: 'Acesse Perfil > Meus Dados Cadastrais. O perfil de Cliente usa telefone editável (sem obrigatoriedade de CPF). Para trocar o telefone, enviamos um código de verificação para o seu e-mail; para trocar o e-mail, enviamos um código via WhatsApp ou SMS.'
  },
  {
    id: 'faq-cli-10',
    perfil: 'Cliente',
    categoria: 'Outros',
    pergunta: 'Preciso instalar algum aplicativo da loja para usar o GlamGo?',
    resposta: 'Não! O GlamGo é um Progressive Web App (PWA) responsivo mobile-first: funciona diretamente no navegador do celular ou computador com acesso a GPS e mapas, podendo também ser fixado na tela inicial se desejar.'
  },

  // ===================== FREELANCER (10 perguntas) =====================
  {
    id: 'faq-free-1',
    perfil: 'Freelancer',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Como funciona o prazo de tolerância de 30 minutos na reserva de cadeiras?',
    resposta: 'Ao reservar uma cadeira ou cabine ociosa em um Salão Parceiro próximo, o sistema ativa um cronômetro de tolerância de 30 minutos (1.800 segundos) para comparecimento, evitando duplicidade de reservas no espaço.'
  },
  {
    id: 'faq-free-2',
    perfil: 'Freelancer',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Qual a diferença entre reservar cadeira "Sem Produtos" e "Com Produtos Básicos"?',
    resposta: 'Na modalidade "Sem Produtos" (Coworking Seco), você leva seus próprios insumos e paga a tarifa horária base da cadeira. Na modalidade "Com Produtos Básicos", o salão fornece lavatório, shampoo, condicionador, toalhas e descartáveis por uma tarifa horária diferenciada.'
  },
  {
    id: 'faq-free-3',
    perfil: 'Freelancer',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Como lançar insumos de alto custo do salão (ex.: coloração ou progressiva)?',
    resposta: 'Ao finalizar o atendimento, utilize a opção "Insumo Específico do Salão". O valor é somado automaticamente à conta da cliente e repassado 100% diretamente ao Salão Parceiro no Split Payment, sem descontar da sua mão de obra.'
  },
  {
    id: 'faq-free-4',
    perfil: 'Freelancer',
    categoria: 'Pagamento / Cobrança',
    pergunta: 'Como funciona o Split Payment (divisão automática) e a taxa da plataforma?',
    resposta: 'Ao encerrar o atendimento, o GlamGo realiza automaticamente o Split Payment: retém a taxa administrativa da plataforma (padrão de 10%), repassa o valor da locação horária e eventuais insumos ao Salão Parceiro e credita o valor líquido diretamente na sua carteira.'
  },
  {
    id: 'faq-free-5',
    perfil: 'Freelancer',
    categoria: 'Pagamento / Cobrança',
    pergunta: 'Quais formas de recebimento posso cadastrar como Freelancer?',
    resposta: 'Em Perfil > Formas de Pagamento, profissionais Freelancers podem cadastrar Chave PIX (para repasses instantâneos) ou Conta Corrente bancária.'
  },
  {
    id: 'faq-free-6',
    perfil: 'Freelancer',
    categoria: 'Conta / Dados Cadastrais',
    pergunta: 'Como cadastrar, editar ou excluir meus serviços ofertados pelo botão (+)?',
    resposta: 'Use o botão de ação rápida (FAB +) no canto inferior direito da sua tela inicial. Por segurança (RF17), toda edição ou exclusão de serviço exige a confirmação da sua senha cadastrada.'
  },
  {
    id: 'faq-free-7',
    perfil: 'Freelancer',
    categoria: 'Problema em Atendimento',
    pergunta: 'Posso incluir serviços adicionais antes de encerrar um atendimento?',
    resposta: 'Sim! Ao clicar em "Finalizar Atendimento", você pode adicionar procedimentos extras realizados durante a sessão antes de liberar a cobrança final para a cliente.'
  },
  {
    id: 'faq-free-8',
    perfil: 'Freelancer',
    categoria: 'Conta / Dados Cadastrais',
    pergunta: 'Como alterar minha modalidade de atendimento (Domicílio, Salão ou Ambos)?',
    resposta: 'Acesse Perfil > Meus Dados Cadastrais ou clique em "Alterar" no cartão em destaque no seu perfil. Você pode ativar somente Domicílio, somente Salão Parceiro ou Ambos, além de alternar seu status Online/Offline no radar de 15 km.'
  },
  {
    id: 'faq-free-9',
    perfil: 'Freelancer',
    categoria: 'Avaliações',
    pergunta: 'Como funciona a avaliação da cliente e a nota exibida nos chamados?',
    resposta: 'Ao receber uma solicitação, você já visualiza a nota média da cliente para maior segurança. Após encerrar o atendimento, você pode avaliá-la com nota de 1 a 5 estrelas e tags de comportamento operacional sob a regra de avaliação cega (24h).'
  },
  {
    id: 'faq-free-10',
    perfil: 'Freelancer',
    categoria: 'Outros',
    pergunta: 'Atuar em um Salão Parceiro pelo GlamGo gera vínculo empregatício?',
    resposta: 'Não. Toda atuação na plataforma é respaldada pela Lei nº 13.352/2016 (Lei do Salão Parceiro), viabilizando a prestação de serviços autônoma (inclusive MEI) com total liberdade de agenda e sem vínculo empregatício.'
  },

  // ===================== SALÃO PARCEIRO (9 perguntas) =====================
  {
    id: 'faq-sal-1',
    perfil: 'Salao',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Como funciona a Lei do Salão Parceiro (Lei nº 13.352/2016) no GlamGo?',
    resposta: 'O GlamGo conecta salões de beleza a profissionais autônomas para rentabilizar cadeiras, macas e lavatórios ociosos por locação fracionada por hora, respeitando integralmente a Lei nº 13.352/2016 sem configuração de vínculo empregatício.'
  },
  {
    id: 'faq-sal-2',
    perfil: 'Salao',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Como anunciar espaços ociosos e definir cobrança exclusiva por hora?',
    resposta: 'Na aba Espaços do Salão, clique para anunciar um espaço informando o tipo (ex.: Cadeira de Corte, Maca Estética, Lavatório) e o valor por hora. No GlamGo a cobrança de espaços é sempre por hora, sem obrigação de pacotes de tempo fixo.'
  },
  {
    id: 'faq-sal-3',
    perfil: 'Salao',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Como configurar as tarifas "Sem Produtos" e "Com Produtos Básicos"?',
    resposta: 'Ao cadastrar seu espaço, informe a Tarifa Base (Sem Produtos / Coworking Seco) e, opcionalmente, a Tarifa Com Produtos Básicos (que deve ser igual ou maior que a tarifa base). O valor total da reserva é calculado automaticamente conforme as horas escolhidas pela freelancer.'
  },
  {
    id: 'faq-sal-4',
    perfil: 'Salao',
    categoria: 'Espaço / Salão Parceiro',
    pergunta: 'Como funciona o limite de 30 minutos nas reservas feitas pelas freelancers?',
    resposta: 'Quando uma profissional reserva uma cadeira disponível, o espaço muda para "Reservado" com um prazo limite de 30 minutos (1.800 segundos) para comparecimento, garantindo controle de concorrência e evitando bloqueios indevidos.'
  },
  {
    id: 'faq-sal-5',
    perfil: 'Salao',
    categoria: 'Pagamento / Cobrança',
    pergunta: 'Como recebo por produtos específicos de alto custo usados pela freelancer?',
    resposta: 'Quando a freelancer lança um insumo específico do estoque do salão na finalização do atendimento, 100% desse valor é direcionado ao Salão Parceiro via Split Payment, somado à taxa horária de locação do espaço.'
  },
  {
    id: 'faq-sal-6',
    perfil: 'Salao',
    categoria: 'Pagamento / Cobrança',
    pergunta: 'Por que o Salão Parceiro só pode cadastrar Conta Corrente (e não PIX)?',
    resposta: 'Para atender às exigências fiscais e à Lei do Salão Parceiro vinculada ao CNPJ do estabelecimento, os repasses de locação e insumos para Salões Parceiros são realizados exclusivamente em Conta Corrente cadastrada em Perfil > Formas de Pagamento.'
  },
  {
    id: 'faq-sal-7',
    perfil: 'Salao',
    categoria: 'Conta / Dados Cadastrais',
    pergunta: 'Como cadastrar, editar ou excluir serviços por hora do salão pelo botão (+)?',
    resposta: 'Clique no botão flutuante (FAB +) nas telas Home ou Espaços do Salão. Todos os serviços cadastrados pelo Salão Parceiro usam cobrança por hora e exigem confirmação de senha para edição ou exclusão.'
  },
  {
    id: 'faq-sal-8',
    perfil: 'Salao',
    categoria: 'Avaliações',
    pergunta: 'O Salão Parceiro pode avaliar clientes após os atendimentos no espaço?',
    resposta: 'Sim! Após o encerramento do atendimento realizado no seu estabelecimento, o Salão Parceiro pode avaliar a cliente com nota de 1 a 5 estrelas e tags de comportamento operacional, seguindo a regra de avaliação cega (24h).'
  },
  {
    id: 'faq-sal-9',
    perfil: 'Salao',
    categoria: 'Conta / Dados Cadastrais',
    pergunta: 'Como atualizar o telefone ou e-mail do salão com segurança?',
    resposta: 'Acesse Perfil > Meus Dados Cadastrais (o CNPJ permanece protegido por questões fiscais). A alteração de telefone exige código enviado por e-mail, e a alteração de e-mail exige código enviado por WhatsApp ou SMS.'
  }
];

function normalizarPerfil(perfil) {
  if (!perfil) return 'Cliente';
  const p = String(perfil).trim().toLowerCase();
  if (p === 'freelancer' || p === 'profissional') return 'Freelancer';
  if (p === 'salao' || p === 'salão' || p === 'salão parceiro' || p === 'salao parceiro') return 'Salao';
  if (p === 'admin' || p === 'administrador') return 'Administrador';
  return 'Cliente';
}

function hydrateTicket(row) {
  if (!row) return null;
  let historico = [];
  if (row.historico_json) {
    try {
      historico = JSON.parse(row.historico_json);
    } catch (e) {
      historico = [];
    }
  }
  return {
    ...row,
    historico
  };
}

class SuporteModel {
  static getCategorias() {
    return [...VALID_CATEGORIES];
  }

  static getStatuses() {
    return [...VALID_STATUSES];
  }

  static getPriorities() {
    return [...VALID_PRIORITIES];
  }

  /**
   * RF25: Retorna perguntas frequentes filtradas dinamicamente pelo perfil do usuário
   */
  static getFaqByPerfil(perfil, busca = '', categoria = '') {
    const perfilNorm = normalizarPerfil(perfil);
    let items = perfilNorm === 'Administrador'
      ? [...FAQ_ITEMS]
      : FAQ_ITEMS.filter(item => item.perfil === perfilNorm);

    if (categoria && categoria !== 'Todas') {
      items = items.filter(item => item.categoria.toLowerCase() === String(categoria).trim().toLowerCase());
    }

    if (busca && String(busca).trim()) {
      const q = String(busca).trim().toLowerCase();
      items = items.filter(item =>
        item.pergunta.toLowerCase().includes(q) ||
        item.resposta.toLowerCase().includes(q) ||
        item.categoria.toLowerCase().includes(q)
      );
    }

    return {
      perfil: perfilNorm,
      categorias_disponiveis: [...new Set(FAQ_ITEMS.filter(i => perfilNorm === 'Administrador' || i.perfil === perfilNorm).map(i => i.categoria))],
      total: items.length,
      items
    };
  }

  /**
   * RF26: Cria um novo chamado (ticket) de suporte com categoria e vínculo opcional a um atendimento
   */
  static createTicket({ id_usuario, papel_usuario, categoria, assunto, descricao, id_atendimento = null, prioridade = 'Normal' }) {
    const usuario = db.queryOne('SELECT id_usuario, nome_completo, tipo_perfil FROM usuario WHERE id_usuario = ?', [id_usuario]);
    if (!usuario) {
      throw new Error('Usuário não encontrado para abertura de chamado.');
    }

    const papel = papel_usuario ? normalizarPerfil(papel_usuario) : normalizarPerfil(usuario.tipo_perfil);
    const catFinal = String(categoria || '').trim() || 'Outros';
    const assuntoFinal = String(assunto || '').trim();
    const descFinal = String(descricao || '').trim();
    const prioFinal = VALID_PRIORITIES.includes(prioridade) ? prioridade : 'Normal';

    if (!assuntoFinal) throw new Error('Informe o assunto do chamado.');
    if (!descFinal) throw new Error('Descreva detalhadamente o problema ou dúvida.');

    let idAtendFinal = null;
    if (id_atendimento !== null && id_atendimento !== undefined && String(id_atendimento).trim() !== '') {
      const parsedAtend = parseInt(id_atendimento, 10);
      if (!isNaN(parsedAtend)) {
        const atend = db.queryOne('SELECT id_atendimento FROM atendimento WHERE id_atendimento = ?', [parsedAtend]);
        if (!atend) {
          throw new Error(`Atendimento #${parsedAtend} não encontrado para vínculo.`);
        }
        idAtendFinal = parsedAtend;
      }
    }

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const protocolo = `GG-SUP-${new Date().getFullYear()}-${randomSuffix}${String(Date.now()).slice(-2)}`;
    const nowIso = new Date().toISOString();

    const historicoInicial = [
      {
        tipo: 'abertura',
        autor_nome: usuario.nome_completo,
        autor_papel: papel,
        mensagem: descFinal,
        status: 'Aberto',
        data: nowIso
      }
    ];

    const res = db.run(
      `INSERT INTO ticket_suporte (
        protocolo, id_usuario, papel_usuario, categoria, assunto, descricao,
        id_atendimento, status, prioridade, historico_json, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'Aberto', ?, ?, ?, ?)`,
      [
        protocolo,
        id_usuario,
        papel,
        catFinal,
        assuntoFinal,
        descFinal,
        idAtendFinal,
        prioFinal,
        JSON.stringify(historicoInicial),
        nowIso,
        nowIso
      ]
    );

    return this.getById(Number(res.lastInsertRowid));
  }

  static getById(id_ticket) {
    const row = db.queryOne(`
      SELECT
        t.*,
        u.nome_completo AS usuario_nome,
        u.email AS usuario_email,
        u.avatar AS usuario_avatar,
        u.telefone AS usuario_telefone,
        adm.nome_completo AS admin_nome,
        a.servico AS atendimento_servico,
        a.data_atendimento AS atendimento_data,
        a.valor_total AS atendimento_valor,
        a.status AS atendimento_status
      FROM ticket_suporte t
      JOIN usuario u ON u.id_usuario = t.id_usuario
      LEFT JOIN usuario adm ON adm.id_usuario = t.id_admin_responsavel
      LEFT JOIN atendimento a ON a.id_atendimento = t.id_atendimento
      WHERE t.id_ticket = ?
    `, [id_ticket]);
    return hydrateTicket(row);
  }

  /**
   * RF26 & RF27: Lista chamados com filtros por usuário, status, categoria, perfil e busca textual
   */
  static listTickets({ id_usuario, status, categoria, papel_usuario, busca } = {}) {
    const where = [];
    const params = [];

    if (id_usuario) {
      where.push('t.id_usuario = ?');
      params.push(parseInt(id_usuario, 10));
    }
    if (status && status !== 'Todos') {
      where.push('t.status = ?');
      params.push(status);
    }
    if (categoria && categoria !== 'Todas') {
      where.push('t.categoria = ?');
      params.push(categoria);
    }
    if (papel_usuario && papel_usuario !== 'Todos') {
      where.push('t.papel_usuario = ?');
      params.push(normalizarPerfil(papel_usuario));
    }
    if (busca && String(busca).trim()) {
      const like = `%${String(busca).trim().toLowerCase()}%`;
      where.push('(LOWER(t.protocolo) LIKE ? OR LOWER(t.assunto) LIKE ? OR LOWER(t.descricao) LIKE ? OR LOWER(u.nome_completo) LIKE ?)');
      params.push(like, like, like, like);
    }

    const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const rows = db.query(`
      SELECT
        t.*,
        u.nome_completo AS usuario_nome,
        u.email AS usuario_email,
        u.avatar AS usuario_avatar,
        u.telefone AS usuario_telefone,
        adm.nome_completo AS admin_nome,
        a.servico AS atendimento_servico,
        a.data_atendimento AS atendimento_data,
        a.valor_total AS atendimento_valor,
        a.status AS atendimento_status
      FROM ticket_suporte t
      JOIN usuario u ON u.id_usuario = t.id_usuario
      LEFT JOIN usuario adm ON adm.id_usuario = t.id_admin_responsavel
      LEFT JOIN atendimento a ON a.id_atendimento = t.id_atendimento
      ${whereSql}
      ORDER BY
        CASE t.status
          WHEN 'Aberto' THEN 1
          WHEN 'Em Análise' THEN 2
          WHEN 'Respondido' THEN 3
          WHEN 'Resolvido' THEN 4
          ELSE 5
        END,
        t.updated_at DESC,
        t.id_ticket DESC
    `, params);

    const tickets = rows.map(hydrateTicket);

    // Resumo geral de contadores (escopo do usuário se id_usuario fornecido, ou global para Admin)
    const countWhere = id_usuario ? 'WHERE id_usuario = ?' : '';
    const countParams = id_usuario ? [parseInt(id_usuario, 10)] : [];
    const summaryRows = db.query(`SELECT status, COUNT(*) AS qtd FROM ticket_suporte ${countWhere} GROUP BY status`, countParams);
    const resumo = {
      total: 0,
      abertos: 0,
      em_analise: 0,
      respondidos: 0,
      resolvidos: 0,
      fechados: 0
    };
    for (const r of summaryRows) {
      resumo.total += r.qtd;
      if (r.status === 'Aberto') resumo.abertos = r.qtd;
      else if (r.status === 'Em Análise') resumo.em_analise = r.qtd;
      else if (r.status === 'Respondido') resumo.respondidos = r.qtd;
      else if (r.status === 'Resolvido') resumo.resolvidos = r.qtd;
      else if (r.status === 'Fechado') resumo.fechados = r.qtd;
    }

    return { tickets, resumo };
  }

  /**
   * RF27: Administrador responde e/ou altera o status e prioridade do chamado
   */
  static responderEAtualizar(id_ticket, { resposta_admin, status, prioridade, id_admin = 99 }) {
    const ticket = this.getById(id_ticket);
    if (!ticket) throw new Error('Chamado de suporte não encontrado.');

    const novoStatus = status ? String(status).trim() : ticket.status;
    if (!VALID_STATUSES.includes(novoStatus)) {
      throw new Error(`Status inválido: "${novoStatus}". Permitidos: ${VALID_STATUSES.join(', ')}.`);
    }

    const novaPrioridade = prioridade && VALID_PRIORITIES.includes(prioridade) ? prioridade : ticket.prioridade;
    const respostaLimpa = resposta_admin !== undefined && resposta_admin !== null ? String(resposta_admin).trim() : '';

    const adminUser = db.queryOne('SELECT id_usuario, nome_completo, tipo_perfil FROM usuario WHERE id_usuario = ?', [id_admin]);
    if (adminUser && adminUser.tipo_perfil !== 'Administrador') {
      throw new Error('Apenas usuários com perfil Administrador podem responder e alterar status de chamados (RF27).');
    }
    const adminNome = adminUser ? adminUser.nome_completo : 'Administrador GlamGo';
    const adminIdFinal = adminUser ? adminUser.id_usuario : null;

    const nowIso = new Date().toISOString();
    const historico = Array.isArray(ticket.historico) ? [...ticket.historico] : [];

    if (respostaLimpa) {
      historico.push({
        tipo: 'resposta_admin',
        autor_nome: adminNome,
        autor_papel: 'Administrador',
        mensagem: respostaLimpa,
        status: novoStatus,
        data: nowIso
      });
    } else if (novoStatus !== ticket.status) {
      historico.push({
        tipo: 'status',
        autor_nome: adminNome,
        autor_papel: 'Administrador',
        mensagem: `Status alterado de "${ticket.status}" para "${novoStatus}".`,
        status: novoStatus,
        data: nowIso
      });
    }

    const respostaSalva = respostaLimpa || ticket.resposta_admin;
    const respondidoEm = respostaLimpa ? nowIso : ticket.respondido_em;

    db.run(
      `UPDATE ticket_suporte
       SET status = ?, prioridade = ?, resposta_admin = ?, id_admin_responsavel = ?, respondido_em = ?, historico_json = ?, updated_at = ?
       WHERE id_ticket = ?`,
      [
        novoStatus,
        novaPrioridade,
        respostaSalva,
        adminIdFinal,
        respondidoEm,
        JSON.stringify(historico),
        nowIso,
        id_ticket
      ]
    );

    return this.getById(id_ticket);
  }

  /**
   * RF26: Permite ao usuário enviar uma réplica / complemento no histórico do seu próprio chamado
   */
  static adicionarMensagemUsuario(id_ticket, { id_usuario, mensagem }) {
    const ticket = this.getById(id_ticket);
    if (!ticket) throw new Error('Chamado de suporte não encontrado.');
    if (ticket.status === 'Fechado') {
      throw new Error('Este chamado já foi fechado. Abra um novo chamado se precisar de ajuda adicional.');
    }
    if (id_usuario && parseInt(id_usuario, 10) !== ticket.id_usuario) {
      throw new Error('Você só pode interagir em chamados abertos pela sua conta.');
    }
    const msgLimpa = String(mensagem || '').trim();
    if (!msgLimpa) throw new Error('Digite sua mensagem antes de enviar.');

    const nowIso = new Date().toISOString();
    const historico = Array.isArray(ticket.historico) ? [...ticket.historico] : [];
    const proximoStatus = (ticket.status === 'Respondido' || ticket.status === 'Resolvido') ? 'Aberto' : ticket.status;

    historico.push({
      tipo: 'replica_usuario',
      autor_nome: ticket.usuario_nome || 'Usuário',
      autor_papel: ticket.papel_usuario,
      mensagem: msgLimpa,
      status: proximoStatus,
      data: nowIso
    });

    db.run(
      `UPDATE ticket_suporte SET status = ?, historico_json = ?, updated_at = ? WHERE id_ticket = ?`,
      [proximoStatus, JSON.stringify(historico), nowIso, id_ticket]
    );

    return this.getById(id_ticket);
  }
}

module.exports = SuporteModel;
