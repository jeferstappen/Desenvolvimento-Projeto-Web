/**
 * GlamGo - Cliente Histórico View
 * Corresponds to Figura 5 (Visão da Cliente: Histórico de Atendimentos)
 * Inclui:
 *  - RF05: Botão "Pagar Serviço" para atendimentos concluídos com pagamento pendente
 *  - RF04: Botão "Solicitar Reembolso" (Saldo na conta, PIX ou Conta Bancária)
 *  - RF15 & RF18: Botão "Avaliar Profissional / Salão" com regra de avaliação cega
 */

window.renderClienteHistoricoView = function() {
  const state = window.appState.getState();
  const currentClientId = (state.currentUser && state.currentUser.id_usuario) || (state.rolesData && state.rolesData.cliente && state.rolesData.cliente.id_usuario) || 1;
  const historico = (state.atendimentos || []).filter(a =>
    (a.status === 'Concluído' || a.status_pagamento === 'Reembolsado') &&
    (!a.id_cliente || a.id_cliente == currentClientId)
  );
  const saldoCliente = parseFloat((state.rolesData && state.rolesData.cliente && state.rolesData.cliente.saldo) || (state.currentUser && state.currentUser.saldo) || 0);

  const metodoLabels = {
    pix: '⚡ PIX',
    cartao_credito: '💳 Crédito',
    cartao_debito: '🏧 Débito Virtual',
    apple_pay: '🍎 Apple Pay',
    google_pay: '🤖 Google Pay',
    saldo_carteira: '💎 Saldo / Cashback'
  };

  return `
    <div class="view-content-padded animate-fade-in">
      <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 16px;">
        <div>
          <span class="text-xs font-bold text-muted" style="text-transform: uppercase; letter-spacing: 0.5px;">SEU PERCURSO</span>
          <h2 class="view-page-title" style="margin-bottom: 0;">Últimos Atendimentos</h2>
        </div>
        <div class="badge badge-emerald" style="padding: 6px 10px; font-size: 0.74rem;">
          💎 Saldo: <strong>R$ ${saldoCliente.toFixed(2)}</strong>
        </div>
      </div>

      <div class="history-list">
        ${historico.map(at => {
          const isPendentePgto = at.status_pagamento === 'Pendente';
          const isReembolsado = at.status_pagamento === 'Reembolsado';
          const metodoTxt = at.metodo_pagamento ? (metodoLabels[at.metodo_pagamento] || at.metodo_pagamento) : '';

          const statusBadge = isReembolsado
            ? `<span class="badge badge-amber">Reembolsado</span>`
            : (isPendentePgto
              ? `<span class="badge badge-amber">💳 Aguardando Pagamento</span>`
              : `<span class="badge badge-emerald">Pago ${metodoTxt ? `• ${metodoTxt}` : ''}</span>`);

          return `
            <div class="history-card">
              <div class="history-header">
                <div class="history-pro-info">
                  <img src="${at.freelancer_avatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80'}" alt="Avatar" />
                  <div>
                    <h4 class="font-bold text-sm text-primary">${at.freelancer_nome}</h4>
                    <span class="text-xs text-muted">${at.tipo}${at.salao_nome ? ` • ${at.salao_nome}` : ''}</span>
                  </div>
                </div>
                ${statusBadge}
              </div>

              <div class="history-body">
                <div>
                  <div class="text-xs text-muted" style="margin-bottom: 2px;">📅 ${at.data || at.data_atendimento || 'Recente'}</div>
                  <div class="history-service">✂️ ${at.servico}</div>
                </div>
                <div class="history-price">R$ ${parseFloat(at.valor_total || 0).toFixed(2)}</div>
              </div>

              ${isPendentePgto ? `
                <div style="margin-top: 10px;">
                  <button class="btn btn-emerald btn-sm" style="width: 100%; font-weight: 800;" onclick="UI.openPagamentoAtendimentoModal(${at.id_atendimento})">
                    💳 Pagar Serviço Agora (PIX, Cartão, Apple/Google Pay ou Saldo)
                  </button>
                </div>
              ` : ''}

              <div class="history-actions" style="flex-wrap: wrap; gap: 6px;">
                <button class="download-receipt-btn" onclick="UI.openReciboModal(${at.id_atendimento})">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                  <span>Recibo</span>
                </button>

                <div style="display: flex; gap: 6px; align-items: center;">
                  <button class="btn btn-sm btn-outline-teal" style="font-size: 0.72rem; padding: 4px 9px;" onclick="UI.openAvaliacaoModal(${at.id_atendimento}, 'Cliente')">
                    ⭐ Avaliar
                  </button>
                  ${!isReembolsado ? `
                    <button class="btn btn-sm btn-ghost" style="font-size: 0.72rem; padding: 4px 8px; color: #D97706;" onclick="UI.openReembolsoModal(${at.id_atendimento})">
                      ↩️ Reembolso
                    </button>
                  ` : ''}
                </div>
              </div>
            </div>
          `;
        }).join('')}

        ${historico.length === 0 ? `
          <div class="text-center" style="padding: 32px; color: var(--text-muted);">
            Nenhum atendimento finalizado ainda.
          </div>
        ` : ''}
      </div>
    </div>
  `;
};
