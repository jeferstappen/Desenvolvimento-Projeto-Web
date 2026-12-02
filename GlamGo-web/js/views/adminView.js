/**
 * GlamGo - Administrador View
 * Corresponds to Actor Administrador (RF01, RF10, RF27 - Métricas, Mapa e Gestão de Chamados de Suporte)
 */

window.adminMetricasCache = null;

window._adminSuporteState = {
  loaded: false,
  tickets: [],
  resumo: { total: 0, abertos: 0, em_analise: 0, respondidos: 0, resolvidos: 0, fechados: 0 },
  categorias: [
    'Pagamento / Cobrança',
    'Reembolso / Estorno',
    'Problema em Atendimento',
    'Espaço / Salão Parceiro',
    'Conta / Dados Cadastrais',
    'Avaliações',
    'Foto de Perfil / Validação',
    'Outros'
  ],
  statuses: ['Aberto', 'Em Análise', 'Respondido', 'Resolvido', 'Fechado'],
  priorities: ['Baixa', 'Normal', 'Alta', 'Urgente'],
  filtroStatus: 'Todos',
  filtroPerfil: 'Todos',
  filtroCategoria: 'Todas',
  filtroBusca: ''
};

function escapeHtmlAdmin(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getPrioridadeBadge(prio) {
  switch (prio) {
    case 'Urgente':
      return { bg: '#FEE2E2', color: '#B91C1C', label: '🔥 Urgente' };
    case 'Alta':
      return { bg: '#FFEDD5', color: '#C2410C', label: '⬆️ Alta' };
    case 'Baixa':
      return { bg: '#F3F4F6', color: '#4B5563', label: '⬇️ Baixa' };
    default:
      return { bg: '#E0F2FE', color: '#0369A1', label: '• Normal' };
  }
}

window.syncAdminTickets = async function(force = false) {
  const S = window._adminSuporteState;
  if (!window.API || !window.API.listSuporteTickets) return;
  if (!force && S.loaded) return;

  try {
    const res = await window.API.listSuporteTickets({
      status: S.filtroStatus,
      papel_usuario: S.filtroPerfil,
      categoria: S.filtroCategoria,
      busca: S.filtroBusca
    });
    S.loaded = true;
    S.tickets = (res && res.tickets) || [];
    if (res && res.resumo) S.resumo = res.resumo;
    if (res && res.categorias) S.categorias = res.categorias;
    if (res && res.statuses) S.statuses = res.statuses;
    if (res && res.priorities) S.priorities = res.priorities;

    const main = document.getElementById('app-main-content');
    const hash = window.location.hash;
    if (main && (hash === '#/admin' || hash === '#/admin/home' || hash === '#/admin/suporte')) {
      const mode = hash === '#/admin/suporte' ? 'suporte' : 'metricas';
      main.innerHTML = window.renderAdminView(mode);
      if (mode === 'metricas' && window.initAdminMapIfPresent) {
        window.initAdminMapIfPresent();
      }
    }
  } catch (err) {
    console.warn('Admin suporte tickets sync erro:', err);
  }
};

window.renderAdminView = function(activeSection = 'metricas') {
  const isSuporte = activeSection === 'suporte' || window.location.hash === '#/admin/suporte';
  const cached = window.adminMetricasCache;
  const volTrans = cached ? `R$ ${cached.volumeTransacionado.toFixed(2)}` : 'R$ 48.920,00';
  const taxaRet = cached ? `${cached.taxaRetencaoPlataforma.toFixed(1)}%` : '10.0%';
  const prosOnline = cached ? cached.profissionaisOnline : 9;
  const saloesCount = cached ? cached.saloesParceiros : 3;
  const espacosAtivos = cached ? cached.espacosAtivos : 7;
  const taxaVal = cached ? cached.taxaRetencaoPlataforma : 10;

  const S = window._adminSuporteState;
  const pendentesCount = (S.resumo.abertos || 0) + (S.resumo.em_analise || 0);

  // Carregar métricas reais da API em segundo plano se ainda não carregou
  if (!cached && window.API) {
    window.API.getAdminMetricas().then(res => {
      if (res && res.metricas) {
        window.adminMetricasCache = res.metricas;
        const main = document.getElementById('app-main-content');
        if (main && (window.location.hash === '#/admin' || window.location.hash === '#/admin/home')) {
          main.innerHTML = window.renderAdminView('metricas');
          if (window.initAdminMapIfPresent) window.initAdminMapIfPresent();
        }
      }
    }).catch(e => console.warn('Admin metricas sync fallback:', e));
  }

  // Carregar chamados de suporte em segundo plano
  if (!S.loaded) {
    setTimeout(() => window.syncAdminTickets(true), 15);
  }

  return `
    <div class="view-content-padded animate-fade-in">
      <div style="margin-bottom: 14px;">
        <span class="badge badge-teal" style="margin-bottom: 6px;">Gestão da Plataforma • Administrador</span>
        <h2 class="view-page-title">${isSuporte ? 'Central de Chamados (Suporte)' : 'Painel Geral de Métricas'}</h2>
        <p class="view-page-subtitle">
          ${isSuporte
            ? 'Visualize, filtre, responda e atualize o status dos tickets abertos pelos usuários'
            : 'Monitoramento da infraestrutura, transações e chamados conectados ao banco'}
        </p>
      </div>

      <!-- Seletor de Abas do Painel Administrativo -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: var(--bg-subtle); padding: 4px; border-radius: var(--radius-md); margin-bottom: 16px;">
        <button type="button" onclick="window.location.hash = '#/admin'" style="padding: 9px 10px; border-radius: var(--radius-sm); font-weight: 700; font-size: 0.78rem; cursor: pointer; border: none; ${!isSuporte ? 'background: white; color: var(--primary-teal); box-shadow: var(--shadow-sm);' : 'background: transparent; color: var(--text-secondary);'}">
          📊 Métricas & Mapa
        </button>
        <button type="button" onclick="window.location.hash = '#/admin/suporte'" style="padding: 9px 10px; border-radius: var(--radius-sm); font-weight: 700; font-size: 0.78rem; cursor: pointer; border: none; ${isSuporte ? 'background: white; color: var(--primary-teal); box-shadow: var(--shadow-sm);' : 'background: transparent; color: var(--text-secondary);'}">
          🎫 Suporte (${pendentesCount} pendente${pendentesCount === 1 ? '' : 's'})
        </button>
      </div>

      ${isSuporte ? window.renderAdminSuporteSection() : `
        <!-- Atalho de Chamados Pendentes no Dashboard -->
        <div class="surface-card" style="margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; gap: 10px; border-left: 4px solid ${pendentesCount > 0 ? '#F59E0B' : '#10B981'}; cursor: pointer;" onclick="window.location.hash = '#/admin/suporte'">
          <div>
            <div class="text-xs font-extrabold text-muted" style="text-transform: uppercase;">Central de Suporte</div>
            <div class="font-extrabold text-sm text-primary" style="margin-top: 2px;">
              ${S.resumo.abertos || 0} aberto(s) • ${S.resumo.em_analise || 0} em análise • ${S.resumo.total || 0} total
            </div>
          </div>
          <span class="badge badge-teal" style="white-space: nowrap;">Gerenciar ›</span>
        </div>

        <!-- Mapa de Supervisão -->
        <div class="surface-card" style="margin-bottom: 20px; padding: 0; overflow: hidden;">
          <div style="padding: 12px 16px 8px 16px; border-bottom: 1px solid var(--border-subtle); display: flex; justify-content: space-between; align-items: center;">
            <div>
              <h3 class="font-extrabold text-sm text-primary" style="margin-bottom: 2px;">🗺️ Mapa de Supervisão em Tempo Real</h3>
              <p class="text-xs text-muted">Profissionais online e salões parceiros na região</p>
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <span class="badge badge-emerald" style="font-size: 0.65rem; padding: 3px 8px;">● Profissionais</span>
              <span class="badge badge-teal" style="font-size: 0.65rem; padding: 3px 8px;">🏢 Salões</span>
            </div>
          </div>
          <div id="admin-leaflet-map" style="width: 100%; height: 260px; background: #e8f4f8;"></div>
        </div>

        <div class="quick-stats-row">
          <div class="stat-widget">
            <div class="stat-widget-label">Volume Transacionado</div>
            <div class="stat-widget-value text-teal" id="admin-vol-trans">${volTrans}</div>
            <span class="text-xs text-muted">Transações Auditadas</span>
          </div>
          <div class="stat-widget">
            <div class="stat-widget-label">Taxa Média Retenção</div>
            <div class="stat-widget-value text-emerald" id="admin-taxa-display">${taxaRet}</div>
            <span class="text-xs text-muted">Comissão Plataforma</span>
          </div>
        </div>

        <div class="quick-stats-row">
          <div class="stat-widget">
            <div class="stat-widget-label">Profissionais Ativos</div>
            <div class="stat-widget-value">${prosOnline}</div>
            <span class="text-xs text-emerald font-bold">● Online no radar</span>
          </div>
          <div class="stat-widget">
            <div class="stat-widget-label">Salões Parceiros</div>
            <div class="stat-widget-value">${saloesCount}</div>
            <span class="text-xs text-teal font-bold">${espacosAtivos} cadeiras ativas</span>
          </div>
        </div>

        <!-- Configuração de Split de Pagamentos -->
        <div class="surface-card" style="margin-bottom: 20px;">
          <h3 class="font-extrabold text-sm text-primary" style="margin-bottom: 8px;">Configuração da Taxa de Intermediação</h3>
          <p class="text-xs text-secondary" style="margin-bottom: 14px;">Define a taxa percentual retida nas transações de pronto atendimento e gravada em <code>configuracao_plataforma</code>.</p>
          
          <div class="flex justify-between items-center" style="margin-bottom: 10px;">
            <span class="text-sm font-semibold">Taxa Padrão da Plataforma:</span>
            <span class="font-extrabold text-teal" id="admin-rate-display">${taxaVal}%</span>
          </div>

          <input type="range" id="admin-rate-slider" min="5" max="25" value="${taxaVal}" style="width: 100%;" oninput="document.getElementById('admin-rate-display').textContent = this.value + '%'" />

          <button class="btn btn-primary btn-sm" style="margin-top: 14px; width: 100%;" onclick="window.handleSaveAdminTaxa()">
            Salvar Novas Diretrizes no Banco
          </button>
        </div>
      `}
    </div>
  `;
};

window.renderAdminSuporteSection = function() {
  const S = window._adminSuporteState;
  const r = S.resumo || {};
  const tickets = S.tickets || [];

  return `
    <!-- Resumo de Status -->
    <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px;">
      <div class="surface-card" style="padding: 10px 8px; text-align: center; cursor: pointer; border: ${S.filtroStatus === 'Aberto' ? '1.5px solid #D97706' : '1px solid var(--border-subtle)'};" onclick="window.setAdminTicketFiltro('filtroStatus', '${S.filtroStatus === 'Aberto' ? 'Todos' : 'Aberto'}')">
        <div style="font-size: 1.15rem; font-weight: 800; color: #B45309;">${r.abertos || 0}</div>
        <div style="font-size: 0.65rem; font-weight: 700; color: var(--text-muted);">Abertos</div>
      </div>
      <div class="surface-card" style="padding: 10px 8px; text-align: center; cursor: pointer; border: ${S.filtroStatus === 'Em Análise' ? '1.5px solid #2563EB' : '1px solid var(--border-subtle)'};" onclick="window.setAdminTicketFiltro('filtroStatus', '${S.filtroStatus === 'Em Análise' ? 'Todos' : 'Em Análise'}')">
        <div style="font-size: 1.15rem; font-weight: 800; color: #1D4ED8;">${r.em_analise || 0}</div>
        <div style="font-size: 0.65rem; font-weight: 700; color: var(--text-muted);">Análise</div>
      </div>
      <div class="surface-card" style="padding: 10px 8px; text-align: center; cursor: pointer; border: ${S.filtroStatus === 'Respondido' ? '1.5px solid #0D9488' : '1px solid var(--border-subtle)'};" onclick="window.setAdminTicketFiltro('filtroStatus', '${S.filtroStatus === 'Respondido' ? 'Todos' : 'Respondido'}')">
        <div style="font-size: 1.15rem; font-weight: 800; color: #0F766E;">${r.respondidos || 0}</div>
        <div style="font-size: 0.65rem; font-weight: 700; color: var(--text-muted);">Respond.</div>
      </div>
      <div class="surface-card" style="padding: 10px 8px; text-align: center; cursor: pointer; border: ${S.filtroStatus === 'Resolvido' ? '1.5px solid #059669' : '1px solid var(--border-subtle)'};" onclick="window.setAdminTicketFiltro('filtroStatus', '${S.filtroStatus === 'Resolvido' ? 'Todos' : 'Resolvido'}')">
        <div style="font-size: 1.15rem; font-weight: 800; color: #059669;">${(r.resolvidos || 0) + (r.fechados || 0)}</div>
        <div style="font-size: 0.65rem; font-weight: 700; color: var(--text-muted);">Finaliz.</div>
      </div>
    </div>

    <!-- Barra de Filtros RF27 -->
    <div class="surface-card" style="margin-bottom: 14px; padding: 12px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span class="text-xs font-extrabold text-muted" style="text-transform: uppercase;">Filtros de Chamados</span>
        <button type="button" class="btn-ghost text-xs font-bold" style="color: var(--primary-teal); padding: 2px 6px;" onclick="window.resetAdminTicketFiltros()">
          ↻ Atualizar / Limpar
        </button>
      </div>

      <input
        type="text"
        id="admin-ticket-search"
        class="form-input"
        placeholder="🔍 Buscar protocolo, assunto ou usuário..."
        value="${escapeHtmlAdmin(S.filtroBusca)}"
        oninput="window.handleAdminTicketBusca(this.value)"
        style="margin-bottom: 8px; font-size: 0.82rem;"
      />

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
        <select class="form-input" style="font-size: 0.78rem; padding: 7px 8px;" onchange="window.setAdminTicketFiltro('filtroStatus', this.value)">
          <option value="Todos" ${S.filtroStatus === 'Todos' ? 'selected' : ''}>Status: Todos</option>
          ${S.statuses.map(st => `<option value="${st}" ${S.filtroStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>

        <select class="form-input" style="font-size: 0.78rem; padding: 7px 8px;" onchange="window.setAdminTicketFiltro('filtroPerfil', this.value)">
          <option value="Todos" ${S.filtroPerfil === 'Todos' ? 'selected' : ''}>Perfil: Todos</option>
          <option value="Cliente" ${S.filtroPerfil === 'Cliente' ? 'selected' : ''}>Cliente</option>
          <option value="Freelancer" ${S.filtroPerfil === 'Freelancer' ? 'selected' : ''}>Freelancer</option>
          <option value="Salao" ${S.filtroPerfil === 'Salao' ? 'selected' : ''}>Salão Parceiro</option>
        </select>
      </div>

      <select class="form-input" style="font-size: 0.78rem; padding: 7px 8px;" onchange="window.setAdminTicketFiltro('filtroCategoria', this.value)">
        <option value="Todas" ${S.filtroCategoria === 'Todas' ? 'selected' : ''}>Categoria: Todas</option>
        ${S.categorias.map(cat => `<option value="${escapeHtmlAdmin(cat)}" ${S.filtroCategoria === cat ? 'selected' : ''}>${escapeHtmlAdmin(cat)}</option>`).join('')}
      </select>
    </div>

    <!-- Lista de Chamados -->
    <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px;">
      ${tickets.length === 0 ? `
        <div class="surface-card text-center" style="padding: 24px 16px;">
          <div style="font-size: 1.6rem; margin-bottom: 6px;">📭</div>
          <div class="font-bold text-sm text-primary">Nenhum chamado encontrado com os filtros atuais</div>
          <p class="text-xs text-muted" style="margin: 4px 0 0 0;">Ajuste os filtros acima ou clique em "Atualizar / Limpar".</p>
        </div>
      ` : tickets.map(t => {
        const st = window.getTicketStatusStyle ? window.getTicketStatusStyle(t.status) : { bg: '#F3F4F6', color: '#374151', border: '#E5E7EB', icon: '•' };
        const prio = getPrioridadeBadge(t.prioridade);
        const perfilLabel = t.papel_usuario === 'Salao' ? 'Salão Parceiro' : t.papel_usuario;
        const dt = window.formatarDataHoraSuporte ? window.formatarDataHoraSuporte(t.created_at) : t.created_at;
        return `
          <div class="surface-card" style="padding: 14px; border-left: 4px solid ${st.color};">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 8px;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <img src="${t.usuario_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80'}" alt="Avatar" style="width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--border-light);" />
                <div>
                  <div class="font-bold text-xs text-primary">${escapeHtmlAdmin(t.usuario_nome || 'Usuário')}</div>
                  <div class="text-xs text-muted" style="font-size: 0.68rem;">${escapeHtmlAdmin(perfilLabel)} • ${escapeHtmlAdmin(t.protocolo)}</div>
                </div>
              </div>
              <span style="font-size: 0.68rem; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: ${st.bg}; color: ${st.color}; border: 1px solid ${st.border}; white-space: nowrap;">
                ${st.icon} ${escapeHtmlAdmin(t.status)}
              </span>
            </div>

            <div class="font-extrabold text-sm text-primary" style="margin-bottom: 6px;">${escapeHtmlAdmin(t.assunto)}</div>

            <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px;">
              <span class="badge badge-teal" style="font-size: 0.66rem;">📁 ${escapeHtmlAdmin(t.categoria)}</span>
              <span style="font-size: 0.66rem; font-weight: 700; padding: 2px 7px; border-radius: 999px; background: ${prio.bg}; color: ${prio.color};">${prio.label}</span>
              ${t.id_atendimento ? `
                <span class="badge badge-emerald" style="font-size: 0.66rem;">
                  🔗 Atendimento #${t.id_atendimento}${t.atendimento_servico ? ` (${escapeHtmlAdmin(t.atendimento_servico)})` : ''}
                </span>
              ` : ''}
            </div>

            <p class="text-xs text-secondary" style="margin: 0 0 8px 0; line-height: 1.45;">
              ${escapeHtmlAdmin(t.descricao)}
            </p>

            ${t.resposta_admin ? `
              <div style="background: #F0FDFA; border: 1px solid #99F6E4; border-radius: var(--radius-sm); padding: 8px 10px; margin-bottom: 10px; font-size: 0.74rem;">
                <strong style="color: #0F766E;">Última resposta:</strong> ${escapeHtmlAdmin(t.resposta_admin)}
              </div>
            ` : ''}

            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <span class="text-xs text-muted" style="font-size: 0.68rem;">Aberto em ${dt}</span>
              <button type="button" class="btn btn-primary btn-sm" onclick="window.openAdminResponderTicketModal(${t.id_ticket})">
                💬 Responder / Status
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
};

window.setAdminTicketFiltro = function(campo, valor) {
  window._adminSuporteState[campo] = valor;
  window.syncAdminTickets(true);
};

window._adminBuscaTimer = null;
window.handleAdminTicketBusca = function(valor) {
  window._adminSuporteState.filtroBusca = valor;
  clearTimeout(window._adminBuscaTimer);
  window._adminBuscaTimer = setTimeout(() => {
    window.syncAdminTickets(true).then(() => {
      const input = document.getElementById('admin-ticket-search');
      if (input) {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      }
    });
  }, 220);
};

window.resetAdminTicketFiltros = function() {
  const S = window._adminSuporteState;
  S.filtroStatus = 'Todos';
  S.filtroPerfil = 'Todos';
  S.filtroCategoria = 'Todas';
  S.filtroBusca = '';
  window.syncAdminTickets(true);
};

window.openAdminResponderTicketModal = function(idTicket) {
  const S = window._adminSuporteState;
  const ticket = (S.tickets || []).find(t => Number(t.id_ticket) === Number(idTicket));
  if (!ticket) {
    UI.showToast('Chamado não encontrado.', 'error');
    return;
  }

  const historico = Array.isArray(ticket.historico) ? ticket.historico : [];
  const perfilLabel = ticket.papel_usuario === 'Salao' ? 'Salão Parceiro' : ticket.papel_usuario;

  UI.openModal(`
    <div style="max-height: 85vh; overflow-y: auto; padding-right: 2px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
        <div>
          <span class="badge badge-teal" style="font-size: 0.68rem;">Gestão de Chamado</span>
          <h3 class="modal-title" style="margin: 4px 0 0 0; font-size: 1rem;">${escapeHtmlAdmin(ticket.protocolo)}</h3>
          <p class="text-xs text-muted" style="margin: 2px 0 0 0;">${escapeHtmlAdmin(ticket.usuario_nome)} (${escapeHtmlAdmin(perfilLabel)}) • ${escapeHtmlAdmin(ticket.usuario_email || '')}</p>
        </div>
        <button class="btn-ghost" onclick="UI.closeModal()">✕</button>
      </div>

      <div class="surface-card" style="padding: 10px 12px; margin-bottom: 12px; background: #F9FAFB;">
        <div class="font-extrabold text-sm text-primary">${escapeHtmlAdmin(ticket.assunto)}</div>
        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px;">
          <span class="badge badge-teal" style="font-size: 0.68rem;">📁 ${escapeHtmlAdmin(ticket.categoria)}</span>
          ${ticket.id_atendimento ? `
            <span class="badge badge-emerald" style="font-size: 0.68rem;">
              🔗 Atendimento #${ticket.id_atendimento}${ticket.atendimento_servico ? ` • ${escapeHtmlAdmin(ticket.atendimento_servico)}` : ''}${ticket.atendimento_valor ? ` • R$ ${parseFloat(ticket.atendimento_valor).toFixed(2)}` : ''}
            </span>
          ` : ''}
        </div>
        <p class="text-xs text-secondary" style="margin: 8px 0 0 0; line-height: 1.45;">${escapeHtmlAdmin(ticket.descricao)}</p>
      </div>

      <!-- Histórico do Chamado -->
      <div style="margin-bottom: 12px;">
        <div class="text-xs font-extrabold text-muted" style="text-transform: uppercase; margin-bottom: 6px;">Histórico (${historico.length})</div>
        <div style="display: flex; flex-direction: column; gap: 6px; max-height: 160px; overflow-y: auto;">
          ${historico.map(ev => {
            const isAdm = ev.autor_papel === 'Administrador';
            const dt = window.formatarDataHoraSuporte ? window.formatarDataHoraSuporte(ev.data) : ev.data;
            return `
              <div style="padding: 7px 9px; border-radius: var(--radius-sm); background: ${isAdm ? '#F0FDFA' : '#F3F4F6'}; border: 1px solid ${isAdm ? '#99F6E4' : 'var(--border-subtle)'}; font-size: 0.74rem;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                  <strong>${isAdm ? '🛡️ ' : '👤 '}${escapeHtmlAdmin(ev.autor_nome)}</strong>
                  <span class="text-muted" style="font-size: 0.66rem;">${dt}</span>
                </div>
                <div class="text-secondary">${escapeHtmlAdmin(ev.mensagem)}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      <!-- Formulário de Resposta e Status do Administrador -->
      <form onsubmit="window.handleAdminSalvarRespostaTicket(event, ${ticket.id_ticket})">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 10px;">
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label text-xs font-bold">Novo Status *</label>
            <select id="admin-modal-ticket-status" class="form-input" style="font-size: 0.8rem;">
              ${S.statuses.map(st => {
                const defaultSelected = ticket.status === 'Aberto' ? 'Respondido' : ticket.status;
                return `<option value="${st}" ${defaultSelected === st ? 'selected' : ''}>${st}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label text-xs font-bold">Prioridade</label>
            <select id="admin-modal-ticket-prio" class="form-input" style="font-size: 0.8rem;">
              ${S.priorities.map(p => `<option value="${p}" ${ticket.prioridade === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-group" style="margin-bottom: 12px;">
          <label class="form-label text-xs font-bold">Resposta Oficial do Suporte</label>
          <textarea id="admin-modal-ticket-resposta" class="form-input" rows="3" placeholder="Escreva a orientação ou solução para o usuário..." style="resize: vertical;">${escapeHtmlAdmin(ticket.status === 'Aberto' ? '' : '')}</textarea>
        </div>

        <button type="submit" id="btn-admin-save-ticket" class="btn btn-emerald" style="width: 100%; margin-bottom: 8px;">
          ✓ Salvar Resposta e Atualizar Status
        </button>
        <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="UI.closeModal()">Cancelar</button>
      </form>
    </div>
  `);
};

window.handleAdminSalvarRespostaTicket = async function(event, idTicket) {
  event.preventDefault();
  const status = document.getElementById('admin-modal-ticket-status')?.value || 'Respondido';
  const prioridade = document.getElementById('admin-modal-ticket-prio')?.value || 'Normal';
  const resposta_admin = document.getElementById('admin-modal-ticket-resposta')?.value?.trim() || '';

  const state = window.appState.getState();
  const adminUser = (state.rolesData && state.rolesData.admin) || state.currentUser || {};
  const id_admin = adminUser.id_usuario || 99;

  const btn = document.getElementById('btn-admin-save-ticket');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Salvando atualização...';
  }

  try {
    const res = await window.API.adminUpdateSuporteTicket(idTicket, {
      status,
      prioridade,
      resposta_admin,
      id_admin
    });
    UI.closeModal();
    UI.showToast(res.message || 'Chamado atualizado com sucesso!', 'success');
    // Invalidar cache do usuário também para refletir imediatamente ao trocar de perfil no simulador
    if (window._suporteState) window._suporteState.ticketsLoadedUserId = null;
    await window.syncAdminTickets(true);
  } catch (err) {
    UI.showToast(err.message || 'Erro ao atualizar chamado.', 'error');
    if (btn) {
      btn.disabled = false;
      btn.textContent = '✓ Salvar Resposta e Atualizar Status';
    }
  }
};

window.initAdminMapIfPresent = function() {
  const mapEl = document.getElementById('admin-leaflet-map');
  if (!mapEl) return;
  if (typeof L === 'undefined') return;
  if (mapEl._leaflet_id) return; // já inicializado

  const state = window.appState ? window.appState.getState() : null;

  // Centro: IFSP Campus Birigui (Rua Pedro Cavalo, 709 - Residencial Portal da Pérola II, Birigui - SP)
  const adminMap = L.map('admin-leaflet-map', { zoomControl: true, scrollWheelZoom: false }).setView([-21.249180, -50.315340], 14);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 18
  }).addTo(adminMap);

  const iconCampus = L.divIcon({
    className: '',
    html: `<div style="background: #111827; color: white; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; font-size: 13px; box-shadow: 0 2px 8px rgba(0,0,0,0.45); border: 2px solid white;">🎓</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14]
  });
  L.marker([-21.249180, -50.315340], { icon: iconCampus })
    .addTo(adminMap)
    .bindPopup('<strong>IFSP Campus Birigui</strong><br><small>Rua Pedro Cavalo, 709 - Portal da Pérola II, Birigui - SP</small>');

  const iconPro = L.divIcon({
    className: '',
    html: `<div style="background: #10B981; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 14px; box-shadow: 0 2px 8px rgba(16,185,129,0.5); border: 2px solid white;">💇</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });

  const iconSalao = L.divIcon({
    className: '',
    html: `<div style="background: #0D9488; color: white; border-radius: 8px; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 14px; box-shadow: 0 2px 8px rgba(13,148,136,0.5); border: 2px solid white;">🏢</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });

  const profissionais = (state && state.profissionais) ? state.profissionais : [
    { nome_completo: 'Clara Mendes', especialidade: 'Design de Sobrancelhas', latitude: -21.246800, longitude: -50.312800, avaliacao: 4.8 },
    { nome_completo: 'Bia Oliveira', especialidade: 'Maquiagem Social', latitude: -21.252800, longitude: -50.313100, avaliacao: 5.0 },
    { nome_completo: 'Juliana Costa', especialidade: 'Manicure Gel', latitude: -21.247500, longitude: -50.320400, avaliacao: 5.0 },
    { nome_completo: 'Beatriz Ramos', especialidade: 'Hair Stylist', latitude: -21.255400, longitude: -50.319800, avaliacao: 5.0 }
  ];

  profissionais.forEach(pro => {
    if (!pro.latitude || !pro.longitude) return;
    const lat = parseFloat(pro.latitude);
    const lon = parseFloat(pro.longitude);
    if (isNaN(lat) || isNaN(lon)) return;
    L.marker([lat, lon], { icon: iconPro })
      .addTo(adminMap)
      .bindPopup(`
        <div style="font-family: 'Inter', sans-serif; min-width: 140px;">
          <strong style="color: #10B981;">${pro.nome_completo}</strong><br>
          <small style="color: #6B7280;">${pro.especialidade || 'Freelancer'}</small><br>
          <span style="color: #F59E0B; font-size: 12px;">★ ${pro.avaliacao || '5.0'}</span>
          <br><span class="badge" style="background: #D1FAE5; color: #065F46; font-size: 10px; padding: 2px 6px; border-radius: 4px;">● Online</span>
        </div>
      `);
  });

  const saloes = (state && state.saloes) ? state.saloes : [
    { nome_completo: 'Studio Elegance Jardins', especialidade: 'Cabelo & Estética', latitude: -21.251800, longitude: -50.314100, avaliacao: 4.9 },
    { nome_completo: 'Belle Époque', especialidade: 'Maquiagem & Penteados', latitude: -21.256200, longitude: -50.321500, avaliacao: 4.8 }
  ];

  saloes.forEach(salao => {
    const lat = parseFloat(salao.latitude);
    const lon = parseFloat(salao.longitude);
    if (isNaN(lat) || isNaN(lon)) return;
    L.marker([lat, lon], { icon: iconSalao })
      .addTo(adminMap)
      .bindPopup(`
        <div style="font-family: 'Inter', sans-serif; min-width: 140px;">
          <strong style="color: #0D9488;">${salao.nome_completo}</strong><br>
          <small style="color: #6B7280;">${salao.especialidade || 'Salão Parceiro'}</small><br>
          <span style="color: #F59E0B; font-size: 12px;">★ ${salao.avaliacao || '4.9'}</span>
          <br><span class="badge" style="background: #CCFBF1; color: #134E4A; font-size: 10px; padding: 2px 6px; border-radius: 4px;">🏢 Salão Parceiro</span>
        </div>
      `);
  });

  setTimeout(() => adminMap.invalidateSize(), 100);
};

window.handleSaveAdminTaxa = async function() {
  const slider = document.getElementById('admin-rate-slider');
  const novaTaxa = parseFloat(slider ? slider.value : 10);

  if (window.appState && window.appState.setTaxaPlataformaPercentual) {
    window.appState.setTaxaPlataformaPercentual(novaTaxa);
  }

  if (window.API) {
    try {
      await window.API.updateAdminTaxa(novaTaxa);
      if (window.adminMetricasCache) {
        window.adminMetricasCache.taxaRetencaoPlataforma = novaTaxa;
      }
      UI.showToast(`Taxa de ${novaTaxa}% gravada na tabela configuracao_plataforma!`, 'success');
      return;
    } catch (e) {
      console.warn('Erro ao salvar taxa no backend:', e);
    }
  }

  UI.showToast(`Taxa atualizada para ${novaTaxa}% com sucesso!`, 'success');
};
