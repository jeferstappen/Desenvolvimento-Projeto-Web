/**
 * GlamGo - Ajuda e Suporte View (RF25 & RF26)
 * RF25: Central de Perguntas Frequentes (FAQ) filtrada dinamicamente conforme o perfil do usuário
 *       (Cliente, Freelancer ou Salão Parceiro), com busca e filtro por categoria.
 * RF26: Abertura de solicitações de suporte (tickets) categorizadas por assunto, vínculo opcional
 *       a um atendimento específico e acompanhamento do histórico e status da resposta.
 */

window._suporteState = {
  activeTab: 'faq', // 'faq' | 'tickets'
  faqBusca: '',
  faqCategoria: 'Todas',
  faqOpenId: null,
  faqData: null,
  faqLoadedRole: null,
  ticketsData: null,
  ticketsLoadedUserId: null,
  atendimentosUsuario: [],
  atendimentosLoadedUserId: null,
  showNewTicketForm: false,
  expandedTicketId: null
};

const SUPORTE_CATEGORIAS = [
  'Pagamento / Cobrança',
  'Reembolso / Estorno',
  'Problema em Atendimento',
  'Espaço / Salão Parceiro',
  'Conta / Dados Cadastrais',
  'Avaliações',
  'Foto de Perfil / Validação',
  'Outros'
];

// Catálogo inicial espelhado do backend (alinhado ao GlamGo.pdf) para exibição instantânea sem travar em "Carregando..."
const SUPORTE_FAQ_FALLBACK = [
  // CLIENTE (10)
  { id: 'faq-cli-1', perfil: 'Cliente', categoria: 'Problema em Atendimento', pergunta: 'Como funciona o radar de 15 km e o pronto atendimento imediato?', resposta: 'O GlamGo usa o GPS do seu navegador com cálculo espacial no servidor (fórmula de Haversine) para listar automaticamente profissionais autônomas e salões parceiros disponíveis em um raio de até 15 km da sua localização atual, permitindo solicitar atendimento imediato ou agendado.' },
  { id: 'faq-cli-2', perfil: 'Cliente', categoria: 'Espaço / Salão Parceiro', pergunta: 'Posso escolher entre atendimento em domicílio ou em um Salão Parceiro?', resposta: 'Sim! Na tela inicial você pode filtrar entre "Todos", "Em Domicílio" (a profissional vai até a sua casa) ou "No Salão" (o atendimento acontece na estrutura de um Salão Parceiro credenciado próximo a você).' },
  { id: 'faq-cli-3', perfil: 'Cliente', categoria: 'Problema em Atendimento', pergunta: 'Como funciona o agendamento no calendário e o bloqueio de conflitos?', resposta: 'Você pode agendar atendimentos com até 30 dias de antecedência. O sistema verifica automaticamente os horários ocupados da profissional no banco de dados e bloqueia horários em conflito para evitar marcações duplicadas.' },
  { id: 'faq-cli-4', perfil: 'Cliente', categoria: 'Pagamento / Cobrança', pergunta: 'Quais formas de pagamento posso usar após o término do atendimento?', resposta: 'Assim que a profissional finalizar o serviço, você escolhe como pagar: PIX, Cartão de Crédito, Cartão de Débito Virtual/Online, Carteiras Digitais (Apple Pay / Google Pay) ou Saldo em Carteira / Cashback GlamGo.' },
  { id: 'faq-cli-5', perfil: 'Cliente', categoria: 'Reembolso / Estorno', pergunta: 'Como funciona o reembolso em caso de cancelamento ou problema no serviço?', resposta: 'Em caso de reembolso, você escolhe entre manter o valor imediatamente como Saldo na Carteira GlamGo (para usar em novos atendimentos) ou solicitar o estorno via Chave PIX ou Conta Bancária.' },
  { id: 'faq-cli-6', perfil: 'Cliente', categoria: 'Pagamento / Cobrança', pergunta: 'A profissional adicionou serviços extras ou insumos do salão. Como confirmo o valor?', resposta: 'Antes de encerrar o atendimento, todos os serviços adicionais e eventuais insumos de alto custo utilizados no salão aparecem detalhados no resumo pós-atendimento antes de você confirmar o pagamento.' },
  { id: 'faq-cli-7', perfil: 'Cliente', categoria: 'Avaliações', pergunta: 'Como funciona a avaliação cega (24h) e a privacidade das avaliações de clientes?', resposta: 'Na GlamGo vale a avaliação simultânea (avaliação cega): notas e comentários só são revelados quando ambas as partes avaliam ou após 24 horas. Além disso, para proteger clientes (pessoas físicas), comentários em texto livre sobre clientes não são expostos publicamente — os prestadores veem apenas a nota média e indicadores objetivos.' },
  { id: 'faq-cli-8', perfil: 'Cliente', categoria: 'Foto de Perfil / Validação', pergunta: 'Por que minha foto de perfil foi recusada na validação biométrica?', resposta: 'Por segurança (RF24/RNF09), aceitamos apenas fotografias reais de 1 rosto humano (JPEG, PNG ou WEBP até 5 MB) com confiança facial mínima de 80%. Fotos em grupo, paisagens, desenhos, anime, webtoon, avatares 3D e fotos de animais são bloqueados automaticamente.' },
  { id: 'faq-cli-9', perfil: 'Cliente', categoria: 'Conta / Dados Cadastrais', pergunta: 'Como alterar meu número de telefone ou e-mail cadastrado?', resposta: 'Acesse Perfil > Meus Dados Cadastrais. O perfil de Cliente usa telefone editável (sem obrigatoriedade de CPF). Para trocar o telefone, enviamos um código de verificação para o seu e-mail; para trocar o e-mail, enviamos um código via WhatsApp ou SMS.' },
  { id: 'faq-cli-10', perfil: 'Cliente', categoria: 'Outros', pergunta: 'Preciso instalar algum aplicativo da loja para usar o GlamGo?', resposta: 'Não! O GlamGo é um Progressive Web App (PWA) responsivo mobile-first: funciona diretamente no navegador do celular ou computador com acesso a GPS e mapas, podendo também ser fixado na tela inicial se desejar.' },
  // FREELANCER (10)
  { id: 'faq-free-1', perfil: 'Freelancer', categoria: 'Espaço / Salão Parceiro', pergunta: 'Como funciona o prazo de tolerância de 30 minutos na reserva de cadeiras?', resposta: 'Ao reservar uma cadeira ou cabine ociosa em um Salão Parceiro próximo, o sistema ativa um cronômetro de tolerância de 30 minutos (1.800 segundos) para comparecimento, evitando duplicidade de reservas no espaço.' },
  { id: 'faq-free-2', perfil: 'Freelancer', categoria: 'Espaço / Salão Parceiro', pergunta: 'Qual a diferença entre reservar cadeira "Sem Produtos" e "Com Produtos Básicos"?', resposta: 'Na modalidade "Sem Produtos" (Coworking Seco), você leva seus próprios insumos e paga a tarifa horária base da cadeira. Na modalidade "Com Produtos Básicos", o salão fornece lavatório, shampoo, condicionador, toalhas e descartáveis por uma tarifa horária diferenciada.' },
  { id: 'faq-free-3', perfil: 'Freelancer', categoria: 'Espaço / Salão Parceiro', pergunta: 'Como lançar insumos de alto custo do salão (ex.: coloração ou progressiva)?', resposta: 'Ao finalizar o atendimento, utilize a opção "Insumo Específico do Salão". O valor é somado automaticamente à conta da cliente e repassado 100% diretamente ao Salão Parceiro no Split Payment, sem descontar da sua mão de obra.' },
  { id: 'faq-free-4', perfil: 'Freelancer', categoria: 'Pagamento / Cobrança', pergunta: 'Como funciona o Split Payment (divisão automática) e a taxa da plataforma?', resposta: 'Ao encerrar o atendimento, o GlamGo realiza automaticamente o Split Payment: retém a taxa administrativa da plataforma (padrão de 10%), repassa o valor da locação horária e eventuais insumos ao Salão Parceiro e credita o valor líquido diretamente na sua carteira.' },
  { id: 'faq-free-5', perfil: 'Freelancer', categoria: 'Pagamento / Cobrança', pergunta: 'Quais formas de recebimento posso cadastrar como Freelancer?', resposta: 'Em Perfil > Formas de Pagamento, profissionais Freelancers podem cadastrar Chave PIX (para repasses instantâneos) ou Conta Corrente bancária.' },
  { id: 'faq-free-6', perfil: 'Freelancer', categoria: 'Conta / Dados Cadastrais', pergunta: 'Como cadastrar, editar ou excluir meus serviços ofertados pelo botão (+)?', resposta: 'Use o botão de ação rápida (FAB +) no canto inferior direito da sua tela inicial. Por segurança (RF17), toda edição ou exclusão de serviço exige a confirmação da sua senha cadastrada.' },
  { id: 'faq-free-7', perfil: 'Freelancer', categoria: 'Problema em Atendimento', pergunta: 'Posso incluir serviços adicionais antes de encerrar um atendimento?', resposta: 'Sim! Ao clicar em "Finalizar Atendimento", você pode adicionar procedimentos extras realizados durante a sessão antes de liberar a cobrança final para a cliente.' },
  { id: 'faq-free-8', perfil: 'Freelancer', categoria: 'Conta / Dados Cadastrais', pergunta: 'Como alterar minha modalidade de atendimento (Domicílio, Salão ou Ambos)?', resposta: 'Acesse Perfil > Meus Dados Cadastrais ou clique em "Alterar" no cartão em destaque no seu perfil. Você pode ativar somente Domicílio, somente Salão Parceiro ou Ambos, além de alternar seu status Online/Offline no radar de 15 km.' },
  { id: 'faq-free-9', perfil: 'Freelancer', categoria: 'Avaliações', pergunta: 'Como funciona a avaliação da cliente e a nota exibida nos chamados?', resposta: 'Ao receber uma solicitação, você já visualiza a nota média da cliente para maior segurança. Após encerrar o atendimento, você pode avaliá-la com nota de 1 a 5 estrelas e tags de comportamento operacional sob a regra de avaliação cega (24h).' },
  { id: 'faq-free-10', perfil: 'Freelancer', categoria: 'Outros', pergunta: 'Atuar em um Salão Parceiro pelo GlamGo gera vínculo empregatício?', resposta: 'Não. Toda atuação na plataforma é respaldada pela Lei nº 13.352/2016 (Lei do Salão Parceiro), viabilizando a prestação de serviços autônoma (inclusive MEI) com total liberdade de agenda e sem vínculo empregatício.' },
  // SALÃO PARCEIRO (9)
  { id: 'faq-sal-1', perfil: 'Salao', categoria: 'Espaço / Salão Parceiro', pergunta: 'Como funciona a Lei do Salão Parceiro (Lei nº 13.352/2016) no GlamGo?', resposta: 'O GlamGo conecta salões de beleza a profissionais autônomas para rentabilizar cadeiras, macas e lavatórios ociosos por locação fracionada por hora, respeitando integralmente a Lei nº 13.352/2016 sem configuração de vínculo empregatício.' },
  { id: 'faq-sal-2', perfil: 'Salao', categoria: 'Espaço / Salão Parceiro', pergunta: 'Como anunciar espaços ociosos e definir cobrança exclusiva por hora?', resposta: 'Na aba Espaços do Salão, clique para anunciar um espaço informando o tipo (ex.: Cadeira de Corte, Maca Estética, Lavatório) e o valor por hora. No GlamGo a cobrança de espaços é sempre por hora, sem obrigação de pacotes de tempo fixo.' },
  { id: 'faq-sal-3', perfil: 'Salao', categoria: 'Espaço / Salão Parceiro', pergunta: 'Como configurar as tarifas "Sem Produtos" e "Com Produtos Básicos"?', resposta: 'Ao cadastrar seu espaço, informe a Tarifa Base (Sem Produtos / Coworking Seco) e, opcionalmente, a Tarifa Com Produtos Básicos (que deve ser igual ou maior que a tarifa base). O valor total da reserva é calculado automaticamente conforme as horas escolhidas pela freelancer.' },
  { id: 'faq-sal-4', perfil: 'Salao', categoria: 'Espaço / Salão Parceiro', pergunta: 'Como funciona o limite de 30 minutos nas reservas feitas pelas freelancers?', resposta: 'Quando uma profissional reserva uma cadeira disponível, o espaço muda para "Reservado" com um prazo limite de 30 minutos (1.800 segundos) para comparecimento, garantindo controle de concorrência e evitando bloqueios indevidos.' },
  { id: 'faq-sal-5', perfil: 'Salao', categoria: 'Pagamento / Cobrança', pergunta: 'Como recebo por produtos específicos de alto custo usados pela freelancer?', resposta: 'Quando a freelancer lança um insumo específico do estoque do salão na finalização do atendimento, 100% desse valor é direcionado ao Salão Parceiro via Split Payment, somado à taxa horária de locação do espaço.' },
  { id: 'faq-sal-6', perfil: 'Salao', categoria: 'Pagamento / Cobrança', pergunta: 'Por que o Salão Parceiro só pode cadastrar Conta Corrente (e não PIX)?', resposta: 'Para atender às exigências fiscais e à Lei do Salão Parceiro vinculada ao CNPJ do estabelecimento, os repasses de locação e insumos para Salões Parceiros são realizados exclusivamente em Conta Corrente cadastrada em Perfil > Formas de Pagamento.' },
  { id: 'faq-sal-7', perfil: 'Salao', categoria: 'Conta / Dados Cadastrais', pergunta: 'Como cadastrar, editar ou excluir serviços por hora do salão pelo botão (+)?', resposta: 'Clique no botão flutuante (FAB +) nas telas Home ou Espaços do Salão. Todos os serviços cadastrados pelo Salão Parceiro usam cobrança por hora e exigem confirmação de senha para edição ou exclusão.' },
  { id: 'faq-sal-8', perfil: 'Salao', categoria: 'Avaliações', pergunta: 'O Salão Parceiro pode avaliar clientes após os atendimentos no espaço?', resposta: 'Sim! Após o encerramento do atendimento realizado no seu estabelecimento, o Salão Parceiro pode avaliar a cliente com nota de 1 a 5 estrelas e tags de comportamento operacional, seguindo a regra de avaliação cega (24h).' },
  { id: 'faq-sal-9', perfil: 'Salao', categoria: 'Conta / Dados Cadastrais', pergunta: 'Como atualizar o telefone ou e-mail do salão com segurança?', resposta: 'Acesse Perfil > Meus Dados Cadastrais (o CNPJ permanece protegido por questões fiscais). A alteração de telefone exige código enviado por e-mail, e a alteração de e-mail exige código enviado por WhatsApp ou SMS.' }
];

function getFallbackFaqByPerfil(perfilApi) {
  const items = perfilApi === 'Administrador'
    ? SUPORTE_FAQ_FALLBACK
    : SUPORTE_FAQ_FALLBACK.filter(i => i.perfil === perfilApi);
  return {
    perfil: perfilApi,
    categorias_disponiveis: [...new Set(items.map(i => i.categoria))],
    total: items.length,
    items
  };
}

function mapRoleToPerfilApi(role) {
  if (role === 'freelancer') return 'Freelancer';
  if (role === 'salao') return 'Salao';
  if (role === 'admin') return 'Administrador';
  return 'Cliente';
}

function getPerfilLabelVisual(role) {
  if (role === 'freelancer') return { label: 'Freelancer', icon: '💇‍♀️', badge: 'badge-emerald' };
  if (role === 'salao') return { label: 'Salão Parceiro', icon: '🏢', badge: 'badge-teal' };
  if (role === 'admin') return { label: 'Administrador', icon: '⚡', badge: 'badge-amber' };
  return { label: 'Cliente', icon: '👤', badge: 'badge-teal' };
}

window.getTicketStatusStyle = function(status) {
  switch (status) {
    case 'Aberto':
      return { bg: '#FEF3C7', color: '#92400E', border: '#FDE68A', icon: '🟡' };
    case 'Em Análise':
      return { bg: '#DBEAFE', color: '#1E40AF', border: '#BFDBFE', icon: '🔵' };
    case 'Respondido':
      return { bg: '#CCFBF1', color: '#0F766E', border: '#99F6E4', icon: '💬' };
    case 'Resolvido':
      return { bg: '#D1FAE5', color: '#065F46', border: '#A7F3D0', icon: '✅' };
    case 'Fechado':
      return { bg: '#F3F4F6', color: '#4B5563', border: '#E5E7EB', icon: '🔒' };
    default:
      return { bg: '#F3F4F6', color: '#374151', border: '#E5E7EB', icon: '•' };
  }
};

window.formatarDataHoraSuporte = function(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (e) {
    return String(iso);
  }
};

function escapeHtmlSuporte(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

window.syncSuporteData = async function(force = false) {
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {};
  const userId = user.id_usuario || (role === 'freelancer' ? 2 : role === 'salao' ? 3 : role === 'admin' ? 99 : 1);
  const perfilApi = mapRoleToPerfilApi(role);
  const S = window._suporteState;

  const promises = [];

  if (force || S.faqLoadedRole !== perfilApi || !S.faqData) {
    S.faqLoadedRole = perfilApi;
    if (window.API && window.API.getSuporteFaq) {
      promises.push(
        window.API.getSuporteFaq(perfilApi).then(res => {
          S.faqData = res;
        }).catch(err => console.warn('FAQ sync erro:', err))
      );
    }
  }

  if (force || S.ticketsLoadedUserId !== userId || !S.ticketsData) {
    S.ticketsLoadedUserId = userId;
    if (window.API && window.API.listSuporteTickets) {
      promises.push(
        window.API.listSuporteTickets({ id_usuario: userId }).then(res => {
          S.ticketsData = res;
        }).catch(err => console.warn('Tickets sync erro:', err))
      );
    }
  }

  if (force || S.atendimentosLoadedUserId !== userId) {
    S.atendimentosLoadedUserId = userId;
    if (window.API && window.API.listAtendimentos) {
      const atendFilter = role === 'freelancer'
        ? { id_freelancer: userId }
        : (role === 'cliente' ? { id_cliente: userId } : {});
      promises.push(
        window.API.listAtendimentos(atendFilter).then(res => {
          let lista = (res && res.atendimentos) || [];
          if (role === 'salao') {
            const filtrados = lista.filter(a => Number(a.id_salao) === Number(userId));
            lista = filtrados.length > 0 ? filtrados : lista.slice(0, 10);
          }
          S.atendimentosUsuario = lista;
        }).catch(err => console.warn('Atendimentos suporte sync erro:', err))
      );
    }
  }

  if (promises.length > 0) {
    await Promise.all(promises);
    const main = document.getElementById('app-main-content');
    if (main && window.location.hash === '#/perfil/suporte') {
      main.innerHTML = window.renderSuporteView();
    }
  }
};

window.renderSuporteView = function() {
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {};
  const userId = user.id_usuario || (role === 'freelancer' ? 2 : role === 'salao' ? 3 : role === 'admin' ? 99 : 1);
  const perfilApi = mapRoleToPerfilApi(role);
  const perfilMeta = getPerfilLabelVisual(role);
  const S = window._suporteState;

  // Disparar carregamento assíncrono se perfil ou usuário mudou
  if (S.faqLoadedRole !== perfilApi || S.ticketsLoadedUserId !== userId || S.atendimentosLoadedUserId !== userId) {
    if (S.faqLoadedRole !== perfilApi) {
      S.faqCategoria = 'Todas';
      S.faqBusca = '';
      S.faqOpenId = null;
    }
    setTimeout(() => window.syncSuporteData(false), 10);
  }

  const faqSource = (S.faqData && S.faqData.perfil === perfilApi && Array.isArray(S.faqData.items) && S.faqData.items.length > 0)
    ? S.faqData
    : getFallbackFaqByPerfil(perfilApi);
  const faqAllItems = faqSource.items || [];
  const faqCategorias = ['Todas', ...(faqSource.categorias_disponiveis || [])];
  const buscaLower = (S.faqBusca || '').trim().toLowerCase();
  const faqFiltrado = faqAllItems.filter(item => {
    const matchCat = S.faqCategoria === 'Todas' || item.categoria === S.faqCategoria;
    const matchBusca = !buscaLower ||
      item.pergunta.toLowerCase().includes(buscaLower) ||
      item.resposta.toLowerCase().includes(buscaLower) ||
      item.categoria.toLowerCase().includes(buscaLower);
    return matchCat && matchBusca;
  });

  const tickets = (S.ticketsData && S.ticketsData.tickets) || [];
  const resumo = (S.ticketsData && S.ticketsData.resumo) || { total: 0, abertos: 0, em_analise: 0, respondidos: 0, resolvidos: 0 };
  const atendimentos = S.atendimentosUsuario || [];

  return `
    <div class="view-content-padded animate-fade-in">
      <!-- Top Bar -->
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <button class="btn-ghost" style="padding: 6px 10px; border-radius: var(--radius-sm); border: 1px solid var(--border-light);" onclick="window.location.hash = '#/perfil'">
            ← Voltar
          </button>
          <div>
            <h2 class="view-page-title" style="margin: 0; font-size: 1.15rem;">Ajuda e Suporte</h2>
            <p class="text-xs text-muted" style="margin: 0;">Central de FAQ & Chamados (RF25 / RF26)</p>
          </div>
        </div>
        <span class="badge ${perfilMeta.badge}" style="font-size: 0.7rem; padding: 5px 10px;">
          ${perfilMeta.icon} ${perfilMeta.label}
        </span>
      </div>

      ${role === 'admin' ? `
        <div class="surface-card" style="margin-bottom: 14px; background: #FFFBEB; border: 1.5px solid #FDE68A; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
          <div class="text-xs" style="color: #92400E;">
            <strong>Modo Administrador:</strong> para responder e gerenciar todos os chamados abertos pelos usuários, acesse o Painel Administrativo de Suporte.
          </div>
          <button class="btn btn-primary btn-sm" style="white-space: nowrap;" onclick="window.location.hash = '#/admin/suporte'">
            Painel Admin →
          </button>
        </div>
      ` : ''}

      <!-- Abas Principais -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: var(--bg-subtle); padding: 4px; border-radius: var(--radius-md); margin-bottom: 16px;">
        <button type="button" onclick="window.setSuporteTab('faq')" style="padding: 9px 10px; border-radius: var(--radius-sm); font-weight: 700; font-size: 0.8rem; cursor: pointer; transition: all 0.2s; border: none; ${S.activeTab === 'faq' ? 'background: white; color: var(--primary-teal); box-shadow: var(--shadow-sm);' : 'background: transparent; color: var(--text-secondary);'}">
          ❓ Perguntas Frequentes
        </button>
        <button type="button" onclick="window.setSuporteTab('tickets')" style="padding: 9px 10px; border-radius: var(--radius-sm); font-weight: 700; font-size: 0.8rem; cursor: pointer; transition: all 0.2s; border: none; ${S.activeTab === 'tickets' ? 'background: white; color: var(--primary-teal); box-shadow: var(--shadow-sm);' : 'background: transparent; color: var(--text-secondary);'}">
          🎫 Meus Chamados (${resumo.total})
        </button>
      </div>

      ${S.activeTab === 'faq' ? `
        <!-- ==================== TAB 1: CENTRAL DE FAQ (RF25) ==================== -->
        <div class="surface-card" style="margin-bottom: 14px; background: linear-gradient(135deg, rgba(13,148,136,0.08) 0%, rgba(16,185,129,0.08) 100%); border: 1px solid rgba(13,148,136,0.2);">
          <div style="font-size: 0.72rem; font-weight: 800; color: var(--primary-teal); text-transform: uppercase; letter-spacing: 0.5px;">
            FAQ Personalizado • Perfil ${perfilMeta.label}
          </div>
          <p class="text-xs text-secondary" style="margin: 4px 0 10px 0;">
            Exibindo automaticamente as dúvidas mais frequentes voltadas para <strong>${perfilMeta.label}</strong>.
          </p>
          <input
            type="text"
            id="suporte-faq-search"
            class="form-input"
            placeholder="🔍 Buscar dúvida (ex.: reembolso, PIX, avaliação, produtos...)"
            value="${escapeHtmlSuporte(S.faqBusca)}"
            oninput="window.handleFaqSearchInput(this.value)"
            style="background: white; font-size: 0.84rem;"
          />
          <div style="display: flex; gap: 6px; overflow-x: auto; padding-top: 10px; padding-bottom: 2px;">
            ${faqCategorias.map(cat => `
              <button type="button" onclick="window.setFaqCategoria('${escapeHtmlSuporte(cat).replace(/'/g, "\\'")}')" style="white-space: nowrap; font-size: 0.72rem; font-weight: 700; padding: 5px 10px; border-radius: 999px; cursor: pointer; border: 1px solid ${S.faqCategoria === cat ? 'var(--primary-teal)' : 'var(--border-light)'}; background: ${S.faqCategoria === cat ? 'var(--primary-teal)' : 'white'}; color: ${S.faqCategoria === cat ? 'white' : 'var(--text-secondary)'};">
                ${escapeHtmlSuporte(cat)}
              </button>
            `).join('')}
          </div>
        </div>

        <div id="suporte-faq-list" style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 18px;">
          ${faqAllItems.length === 0 ? `
            <div class="surface-card text-center text-xs text-muted" style="padding: 20px;">
              Carregando perguntas frequentes para ${perfilMeta.label}...
            </div>
          ` : (faqFiltrado.length === 0 ? `
            <div class="surface-card text-center" style="padding: 20px;">
              <div style="font-size: 1.5rem; margin-bottom: 6px;">🔎</div>
              <div class="font-bold text-sm text-primary">Nenhuma pergunta encontrada</div>
              <p class="text-xs text-muted" style="margin: 4px 0 12px 0;">Tente outra palavra-chave ou abra um chamado para nossa equipe.</p>
              <button class="btn btn-primary btn-sm" onclick="window.abrirNovoChamadoDireto()">Abrir Chamado de Suporte</button>
            </div>
          ` : faqFiltrado.map(item => {
            const isOpen = S.faqOpenId === item.id;
            return `
              <div class="surface-card" style="padding: 0; overflow: hidden; border: 1px solid ${isOpen ? 'var(--primary-teal)' : 'var(--border-subtle)'};">
                <button type="button" onclick="window.toggleFaqItem('${item.id}')" style="width: 100%; text-align: left; padding: 13px 14px; background: ${isOpen ? 'rgba(13,148,136,0.05)' : 'white'}; border: none; cursor: pointer; display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
                  <div>
                    <span class="badge badge-teal" style="font-size: 0.64rem; padding: 2px 7px; margin-bottom: 5px; display: inline-block;">${escapeHtmlSuporte(item.categoria)}</span>
                    <div class="font-bold text-sm text-primary" style="line-height: 1.35;">${escapeHtmlSuporte(item.pergunta)}</div>
                  </div>
                  <span style="color: var(--primary-teal); font-weight: 800; font-size: 1.1rem; line-height: 1;">${isOpen ? '−' : '+'}</span>
                </button>
                ${isOpen ? `
                  <div style="padding: 0 14px 14px 14px; font-size: 0.82rem; color: var(--text-secondary); line-height: 1.5; border-top: 1px solid var(--border-subtle); padding-top: 10px;">
                    ${escapeHtmlSuporte(item.resposta)}
                  </div>
                ` : ''}
              </div>
            `;
          }).join(''))}
        </div>

        <!-- CTA para abrir ticket -->
        <div class="surface-card" style="text-align: center; padding: 16px; border: 1.5px dashed var(--primary-teal); background: rgba(13,148,136,0.03);">
          <div class="font-extrabold text-sm text-primary">Ainda precisa de ajuda?</div>
          <p class="text-xs text-muted" style="margin: 4px 0 12px 0;">
            Abra um chamado categorizado, vincule um atendimento e acompanhe a resposta da nossa equipe.
          </p>
          <button type="button" class="btn btn-primary btn-sm" style="width: 100%;" onclick="window.abrirNovoChamadoDireto()">
            🎫 Abrir Solicitação de Suporte
          </button>
        </div>
      ` : `
        <!-- ==================== TAB 2: MEUS CHAMADOS / TICKETS (RF26) ==================== -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <div>
            <div class="font-extrabold text-sm text-primary">Suas Solicitações</div>
            <div class="text-xs text-muted">
              ${resumo.abertos} aberto(s) • ${resumo.em_analise} em análise • ${resumo.respondidos + resumo.resolvidos} respondido(s)/resolvido(s)
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.toggleNovoTicketForm()">
            ${S.showNewTicketForm ? '✕ Fechar' : '+ Novo Chamado'}
          </button>
        </div>

        ${S.showNewTicketForm ? `
          <form class="surface-card" style="margin-bottom: 16px; border: 1.5px solid var(--primary-teal);" onsubmit="window.handleCriarTicketSuporte(event)">
            <div style="margin-bottom: 10px;">
              <span class="badge badge-teal" style="font-size: 0.68rem;">RF26 • Abertura de Chamado</span>
              <h3 class="font-extrabold text-sm text-primary" style="margin: 4px 0 0 0;">Nova Solicitação de Suporte</h3>
            </div>

            <div class="form-group" style="margin-bottom: 10px;">
              <label class="form-label text-xs font-bold">Categoria / Assunto Principal *</label>
              <select id="ticket-categoria" class="form-input" required>
                ${SUPORTE_CATEGORIAS.map(c => `<option value="${escapeHtmlSuporte(c)}">${escapeHtmlSuporte(c)}</option>`).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 10px;">
              <label class="form-label text-xs font-bold">Vincular Atendimento Específico (opcional)</label>
              <select id="ticket-atendimento" class="form-input">
                <option value="">— Nenhum atendimento vinculado —</option>
                ${atendimentos.map(a => `
                  <option value="${a.id_atendimento}">
                    #${a.id_atendimento} • ${escapeHtmlSuporte(a.servico)} • R$ ${parseFloat(a.valor_total || 0).toFixed(2)} (${escapeHtmlSuporte(a.status)})
                  </option>
                `).join('')}
              </select>
            </div>

            <div class="form-group" style="margin-bottom: 10px;">
              <label class="form-label text-xs font-bold">Título Resumido *</label>
              <input type="text" id="ticket-assunto" class="form-input" placeholder="Ex.: Cobrança duplicada ou dúvida sobre repasse" required maxlength="160" />
            </div>

            <div class="form-group" style="margin-bottom: 12px;">
              <label class="form-label text-xs font-bold">Descrição Detalhada *</label>
              <textarea id="ticket-descricao" class="form-input" rows="3" placeholder="Explique o ocorrido com o máximo de detalhes para agilizarmos a solução..." required style="resize: vertical;"></textarea>
            </div>

            <button type="submit" id="btn-submit-ticket" class="btn btn-emerald" style="width: 100%;">
              ✓ Enviar Chamado para o Suporte
            </button>
          </form>
        ` : ''}

        <!-- Lista de Tickets do Usuário -->
        <div style="display: flex; flex-direction: column; gap: 12px;">
          ${tickets.length === 0 ? `
            <div class="surface-card text-center" style="padding: 24px 16px;">
              <div style="font-size: 1.8rem; margin-bottom: 6px;">🎫</div>
              <div class="font-bold text-sm text-primary">Nenhum chamado aberto ainda</div>
              <p class="text-xs text-muted" style="margin: 4px 0 12px 0;">Quando precisar de suporte sobre pagamentos, atendimentos ou conta, abra um chamado aqui.</p>
              <button type="button" class="btn btn-primary btn-sm" onclick="window.toggleNovoTicketForm(true)">Abrir Meu Primeiro Chamado</button>
            </div>
          ` : tickets.map(t => {
            const st = window.getTicketStatusStyle(t.status);
            const isExpanded = S.expandedTicketId === t.id_ticket;
            const historico = Array.isArray(t.historico) ? t.historico : [];
            return `
              <div class="surface-card" style="padding: 14px; border-left: 4px solid ${st.color};">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 6px;">
                  <div>
                    <div class="text-xs font-bold text-muted">${escapeHtmlSuporte(t.protocolo)} • ${window.formatarDataHoraSuporte(t.created_at)}</div>
                    <div class="font-extrabold text-sm text-primary" style="margin-top: 2px;">${escapeHtmlSuporte(t.assunto)}</div>
                  </div>
                  <span style="font-size: 0.7rem; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: ${st.bg}; color: ${st.color}; border: 1px solid ${st.border}; white-space: nowrap;">
                    ${st.icon} ${escapeHtmlSuporte(t.status)}
                  </span>
                </div>

                <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px;">
                  <span class="badge badge-teal" style="font-size: 0.68rem;">📁 ${escapeHtmlSuporte(t.categoria)}</span>
                  ${t.id_atendimento ? `
                    <span class="badge badge-emerald" style="font-size: 0.68rem;">
                      🔗 Atendimento #${t.id_atendimento}${t.atendimento_servico ? ` (${escapeHtmlSuporte(t.atendimento_servico)})` : ''}
                    </span>
                  ` : ''}
                </div>

                <p class="text-xs text-secondary" style="margin: 0 0 10px 0; line-height: 1.45;">
                  ${escapeHtmlSuporte(t.descricao)}
                </p>

                ${t.resposta_admin ? `
                  <div style="background: #F0FDFA; border: 1px solid #99F6E4; border-radius: var(--radius-sm); padding: 10px; margin-bottom: 10px;">
                    <div class="text-xs font-extrabold" style="color: #0F766E; margin-bottom: 3px;">
                      💬 Última Resposta do Suporte ${t.respondido_em ? `• ${window.formatarDataHoraSuporte(t.respondido_em)}` : ''}
                    </div>
                    <div class="text-xs text-primary" style="line-height: 1.45;">${escapeHtmlSuporte(t.resposta_admin)}</div>
                  </div>
                ` : ''}

                <button type="button" class="btn btn-secondary btn-sm" style="width: 100%; font-size: 0.76rem;" onclick="window.toggleExpandTicket(${t.id_ticket})">
                  ${isExpanded ? '▲ Ocultar Histórico e Réplica' : `▼ Acompanhar Histórico (${historico.length} registro${historico.length === 1 ? '' : 's'})`}
                </button>

                ${isExpanded ? `
                  <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-subtle);">
                    <div class="text-xs font-extrabold text-muted" style="text-transform: uppercase; margin-bottom: 8px;">Linha do Tempo do Chamado</div>
                    <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px;">
                      ${historico.map(ev => {
                        const isAdm = ev.autor_papel === 'Administrador';
                        return `
                          <div style="padding: 8px 10px; border-radius: var(--radius-sm); background: ${isAdm ? '#F0FDFA' : '#F9FAFB'}; border: 1px solid ${isAdm ? '#99F6E4' : 'var(--border-subtle)'};">
                            <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px;">
                              <span class="text-xs font-bold" style="color: ${isAdm ? '#0F766E' : 'var(--text-primary)'};">
                                ${isAdm ? '🛡️ ' : '👤 '}${escapeHtmlSuporte(ev.autor_nome)} (${escapeHtmlSuporte(ev.autor_papel)})
                              </span>
                              <span class="text-xs text-muted" style="font-size: 0.66rem;">${window.formatarDataHoraSuporte(ev.data)}</span>
                            </div>
                            <div class="text-xs text-secondary" style="line-height: 1.4;">${escapeHtmlSuporte(ev.mensagem)}</div>
                            ${ev.status ? `<div style="margin-top: 4px; font-size: 0.66rem; color: var(--text-muted);">Status: <strong>${escapeHtmlSuporte(ev.status)}</strong></div>` : ''}
                          </div>
                        `;
                      }).join('')}
                    </div>

                    ${t.status !== 'Fechado' ? `
                      <div style="display: flex; gap: 6px;">
                        <input type="text" id="ticket-reply-input-${t.id_ticket}" class="form-input" placeholder="Enviar complemento ao suporte..." style="flex: 1; font-size: 0.78rem; padding: 8px 10px;" />
                        <button type="button" class="btn btn-primary btn-sm" onclick="window.handleEnviarReplicaTicket(${t.id_ticket})">Enviar</button>
                      </div>
                    ` : `
                      <div class="text-xs text-muted text-center">🔒 Este chamado foi encerrado.</div>
                    `}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `}
    </div>
  `;
};

window.setSuporteTab = function(tab) {
  window._suporteState.activeTab = tab;
  if (tab === 'tickets') {
    window.syncSuporteData(true);
  }
  const main = document.getElementById('app-main-content');
  if (main) main.innerHTML = window.renderSuporteView();
};

window.handleFaqSearchInput = function(val) {
  window._suporteState.faqBusca = val;
  const main = document.getElementById('app-main-content');
  if (main) {
    main.innerHTML = window.renderSuporteView();
    const input = document.getElementById('suporte-faq-search');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }
};

window.setFaqCategoria = function(cat) {
  window._suporteState.faqCategoria = cat;
  const main = document.getElementById('app-main-content');
  if (main) main.innerHTML = window.renderSuporteView();
};

window.toggleFaqItem = function(id) {
  window._suporteState.faqOpenId = window._suporteState.faqOpenId === id ? null : id;
  const main = document.getElementById('app-main-content');
  if (main) main.innerHTML = window.renderSuporteView();
};

window.abrirNovoChamadoDireto = function() {
  window._suporteState.activeTab = 'tickets';
  window._suporteState.showNewTicketForm = true;
  window.syncSuporteData(true);
  const main = document.getElementById('app-main-content');
  if (main) main.innerHTML = window.renderSuporteView();
};

window.toggleNovoTicketForm = function(forceVal) {
  window._suporteState.showNewTicketForm = typeof forceVal === 'boolean'
    ? forceVal
    : !window._suporteState.showNewTicketForm;
  const main = document.getElementById('app-main-content');
  if (main) main.innerHTML = window.renderSuporteView();
};

window.toggleExpandTicket = function(idTicket) {
  window._suporteState.expandedTicketId = window._suporteState.expandedTicketId === idTicket ? null : idTicket;
  const main = document.getElementById('app-main-content');
  if (main) main.innerHTML = window.renderSuporteView();
};

window.handleCriarTicketSuporte = async function(event) {
  event.preventDefault();
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {};
  const userId = user.id_usuario || (role === 'freelancer' ? 2 : role === 'salao' ? 3 : role === 'admin' ? 99 : 1);

  const categoria = document.getElementById('ticket-categoria')?.value || 'Outros';
  const id_atendimento = document.getElementById('ticket-atendimento')?.value || null;
  const assunto = document.getElementById('ticket-assunto')?.value?.trim() || '';
  const descricao = document.getElementById('ticket-descricao')?.value?.trim() || '';

  if (!assunto || !descricao) {
    UI.showToast('Preencha o título e a descrição do chamado.', 'error');
    return;
  }

  const btn = document.getElementById('btn-submit-ticket');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Abrindo chamado...';
  }

  try {
    const res = await window.API.createSuporteTicket({
      id_usuario: userId,
      papel_usuario: mapRoleToPerfilApi(role),
      categoria,
      assunto,
      descricao,
      id_atendimento: id_atendimento ? parseInt(id_atendimento, 10) : null
    });

    window._suporteState.showNewTicketForm = false;
    window._suporteState.expandedTicketId = res.ticket ? res.ticket.id_ticket : null;
    UI.showToast(res.message || 'Chamado aberto com sucesso!', 'success');
    await window.syncSuporteData(true);
  } catch (err) {
    const rawMsg = err.message || 'Erro ao abrir chamado de suporte.';
    const friendly = rawMsg.includes('Endpoint da API não encontrado')
      ? `${rawMsg}. Reinicie o servidor Node (Ctrl + C e rode "node server.js") para ativar as rotas de suporte.`
      : rawMsg;
    UI.showToast(friendly, 'error');
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✓ Enviar Chamado para o Suporte';
    }
  }
};

window.handleEnviarReplicaTicket = async function(idTicket) {
  const input = document.getElementById(`ticket-reply-input-${idTicket}`);
  const mensagem = input ? input.value.trim() : '';
  if (!mensagem) {
    UI.showToast('Digite uma mensagem antes de enviar.', 'error');
    return;
  }

  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {};
  const userId = user.id_usuario || (role === 'freelancer' ? 2 : role === 'salao' ? 3 : role === 'admin' ? 99 : 1);

  try {
    await window.API.addSuporteTicketMessage(idTicket, { id_usuario: userId, mensagem });
    UI.showToast('Mensagem registrada no histórico do chamado!', 'success');
    await window.syncSuporteData(true);
  } catch (err) {
    UI.showToast(err.message || 'Erro ao enviar mensagem.', 'error');
  }
};
