/**
 * GlamGo - Freelancer Espaços View (Salões Parceiros & Locação por Hora)
 * RF01: Freelancer seleciona qual serviço/infraestrutura quer do Salão Parceiro e por quanto tempo.
 * RF02: Salão Parceiro cobra por hora em vez de tempo fixo.
 * RF08/RF09: Listagem por proximidade e reserva com tolerância de 30 minutos.
 */

window.renderFreelancerEspacosView = function () {
  const state = window.appState.getState();
  const espacos = state.espacos || [];
  const saloes = window.getSaloesList ? window.getSaloesList() : [];
  const freeData = state.rolesData && state.rolesData.freelancer;
  const reservaAtiva = freeData && freeData.reservaAtiva;

  return `
    <div class="view-content-padded animate-fade-in">
      <div style="margin-bottom: 16px;">
        <h2 class="view-page-title">Salões & Serviços Parceiros</h2>
        <p class="view-page-subtitle">Escolha qual serviço/espaço do Salão Parceiro deseja e por quantas horas (RF01 & RF02)</p>
      </div>

      ${reservaAtiva && reservaAtiva.tempoRestanteSegundos > 0 ? `
        <div class="surface-card" style="border: 2px solid var(--primary-teal); background: rgba(13,148,136,0.06); padding: 14px; margin-bottom: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <span class="badge badge-teal">✓ Reserva Ativa</span>
            <strong class="text-emerald">R$ ${parseFloat(reservaAtiva.valor_total || 0).toFixed(2)}</strong>
          </div>
          <div class="font-bold text-sm text-primary">${reservaAtiva.servico_selecionado || 'Espaço Reservado'}</div>
          <div class="text-xs text-secondary" style="margin-top: 2px;">
            🏢 ${reservaAtiva.nome_salao} • ⏱️ <strong>${reservaAtiva.duracao_horas || 1}h</strong> • ${reservaAtiva.modalidade_espaco === 'com_produtos' ? '🧴 Espaço + Produtos Básicos' : '🪑 Apenas Espaço (Coworking Seco)'}
          </div>
        </div>
      ` : ''}

      <!-- Seção por Salão Parceiro (RF01: Escolher serviço do salão e duração) -->
      ${saloes.length > 0 ? `
        <div style="margin-bottom: 20px;">
          <div class="text-xs font-bold text-muted" style="text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
            🏢 Salões Parceiros Próximos
          </div>
          ${saloes.map(salao => {
    const servicosSalao = window.appState.getServicosByUsuario(salao.id_usuario);
    const espacosSalao = espacos.filter(e => e.id_salao == salao.id_usuario);
    const espacoPadrao = espacosSalao.find(e => e.status === 'Disponível') || espacosSalao[0];
    return `
              <div class="surface-card" style="padding: 14px; margin-bottom: 12px; border: 1px solid var(--border-light);">
                <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 10px;">
                  <img src="${salao.avatar}" alt="${salao.nome_completo}" style="width: 56px; height: 56px; border-radius: var(--radius-sm); object-fit: cover; border: 1px solid var(--border-light);" />
                  <div style="flex: 1; min-width: 0;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                      <strong class="text-sm text-primary">${salao.nome_completo}</strong>
                      <span class="badge badge-emerald" style="font-size: 0.72rem;">★ ${parseFloat(salao.avaliacao || 4.9).toFixed(1)}</span>
                    </div>
                    <div class="text-xs text-muted" style="margin-top: 2px;">📍 ${salao.endereco || 'Próximo a você'} • ${salao.distanciaKm || 1.2} km</div>
                    <div class="text-xs text-teal font-bold" style="margin-top: 3px;">
                      ${servicosSalao.length + espacosSalao.length} opções cobradas por hora (R$/h)
                    </div>
                  </div>
                </div>
                <button class="btn btn-primary btn-sm" style="width: 100%;" onclick="UI.openReservaEspacoModal(${espacoPadrao ? espacoPadrao.id_espaco : 1}, ${salao.id_usuario})">
                  ⏱️ Escolher Serviço e Tempo neste Salão
                </button>
              </div>
            `;
  }).join('')}
        </div>
      ` : ''}

      <!-- Lista Direta de Espaços Físicos -->
      <div class="text-xs font-bold text-muted" style="text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
        💺 Cadeiras & Infraestruturas Disponíveis
      </div>
      <div class="espacos-list">
        ${espacos.map(esp => {
          const precoBase = parseFloat(esp.preco_hora_sem_produtos || esp.preco_hora || 0);
          const precoProd = esp.preco_hora_com_produtos !== null && esp.preco_hora_com_produtos !== undefined && esp.preco_hora_com_produtos !== ''
            ? parseFloat(esp.preco_hora_com_produtos)
            : null;
          return `
          <div class="surface-card flex items-center justify-between gap-3" style="margin-bottom: 12px; padding: 14px;">
            <img src="${esp.foto}" alt="${esp.tipo_espaco}" style="width: 58px; height: 58px; border-radius: var(--radius-sm); object-fit: cover;" />
            <div style="flex: 1; min-width: 0;">
              <div class="flex items-center gap-2">
                <h4 class="font-bold text-sm text-primary" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esp.tipo_espaco}</h4>
                <span class="badge ${esp.status === 'Disponível' ? 'badge-emerald' : 'badge-amber'}">${esp.status}</span>
              </div>
              <p class="text-xs text-secondary">${esp.nome_salao}</p>
              <div class="flex items-center gap-2 flex-wrap" style="margin-top: 4px; font-size: 0.73rem;">
                <span class="text-muted">📍 ${esp.distanciaKm || 1.2} km</span>
                <span class="font-bold text-emerald">🪑 R$ ${precoBase.toFixed(2)}/h</span>
                ${precoProd !== null ? `<span class="badge badge-teal" style="font-size: 0.66rem; padding: 1px 6px;">🧴 +Produtos: R$ ${precoProd.toFixed(2)}/h</span>` : ''}
              </div>
              ${esp.status === 'Reservado' && esp.duracao_horas ? `
                <div class="text-xs text-teal font-bold" style="margin-top: 2px;">
                  Reservado: ${esp.servico_selecionado || esp.tipo_espaco} (${esp.duracao_horas}h • ${esp.modalidade_reserva === 'com_produtos' ? 'Com Produtos' : 'Apenas Espaço'} • R$ ${parseFloat(esp.valor_reserva_total || (precoBase * esp.duracao_horas)).toFixed(2)})
                </div>
              ` : ''}
            </div>
            <div>
              ${esp.status === 'Disponível' ? `
                <button class="btn btn-primary btn-sm" onclick="UI.openReservaEspacoModal(${esp.id_espaco}, ${esp.id_salao})">
                  Reservar
                </button>
              ` : `
                <button class="btn btn-secondary btn-sm" disabled style="opacity: 0.6;">
                  Ocupado
                </button>
              `}
            </div>
          </div>
        `;
        }).join('')}
      </div>
    </div>
  `;
};
