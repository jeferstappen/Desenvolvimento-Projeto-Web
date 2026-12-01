/**
 * GlamGo - Tela de Dados Cadastrais & Segurança
 * Rota: #/perfil/editar
 * RNF01: Cliente sem CPF; Telefone editável; Troca de Telefone confirmada via E-mail
 *        e Troca de E-mail confirmada via WhatsApp ou SMS em TODOS os perfis.
 * RNF02: Dados simplificados no Freelancer, sem Preço Estimado e com destaque para Modalidade de Atendimento.
 */

window.renderEditarPerfilView = function() {
  const state = window.appState.getState();
  const user = state.currentUser || (state.rolesData && state.rolesData[state.currentRole]) || {
    nome_completo: 'Mariana Silva',
    email: 'mariana.silva@beauty.com',
    telefone: '(11) 99123-4567',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    tipo_perfil: 'Freelancer',
    modalidade: 'Ambos'
  };
  const role = state.currentRole || 'cliente';
  const isSalao = role === 'salao';
  const isFreelancer = role === 'freelancer';
  const isCliente = role === 'cliente';

  const telefoneAtual = user.telefone || (isSalao ? '(11) 3088-4422' : '(11) 98765-4321');
  const modalidadeAtual = user.modalidade || 'Ambos';

  // RNF01: Cliente NÃO possui campo CPF (somente Telefone editável).
  // Freelancer mantém CPF fiscal imutável; Salão mantém CNPJ fiscal imutável.
  const docField = isSalao
    ? `<div class="form-group">
        <label class="form-label" style="display:flex;align-items:center;justify-content:space-between;width:100%;">
          <span>CNPJ do Estabelecimento</span>
          <span style="background:#FEF3C7;color:#92400E;font-size:10px;padding:2px 8px;border-radius:20px;font-weight:700;">🔒 Não editável</span>
        </label>
        <input type="text" value="${user.cnpj || '12.345.678/0001-90'}" disabled
          style="background:var(--bg-subtle);color:var(--text-muted);cursor:not-allowed;border-color:var(--border-subtle);width:100%;" />
      </div>`
    : (isFreelancer
      ? `<div class="form-group">
          <label class="form-label" style="display:flex;align-items:center;justify-content:space-between;width:100%;">
            <span>CPF (Identificação Fiscal)</span>
            <span style="background:#FEF3C7;color:#92400E;font-size:10px;padding:2px 8px;border-radius:20px;font-weight:700;">🔒 Não editável</span>
          </label>
          <input type="text" value="${user.cpf || '234.567.890-11'}" disabled
            style="background:var(--bg-subtle);color:var(--text-muted);cursor:not-allowed;border-color:var(--border-subtle);width:100%;" />
        </div>`
      : '');

  // RNF02: Freelancer com formulário enxuto — SEM "Preço Estimado" e COM grande destaque para Modalidade de Atendimento!
  const freelancerFields = isFreelancer ? `
    <div style="background: linear-gradient(135deg, rgba(13,148,136,0.08), rgba(16,185,129,0.08)); border: 1.5px solid var(--primary-teal); border-radius: var(--radius-md); padding: 14px; margin-bottom: 16px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
        <label class="form-label" style="margin:0;color:var(--primary-teal);font-weight:800;font-size:0.85rem;">
          ✨ Modalidade de Atendimento
        </label>
        <span class="badge badge-teal" style="font-size:0.68rem;">Destaque no Perfil</span>
      </div>
      <p class="text-xs text-secondary" style="margin:0 0 10px 0;">
        Escolha onde você realiza seus atendimentos para aparecer nos filtros certos das clientes:
      </p>
      <input type="hidden" id="edit-modalidade" value="${modalidadeAtual}" />
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;" id="modalidade-cards-grid">
        <button type="button" data-mod="Ambos" onclick="window.selectEditModalidade('Ambos')"
          style="padding:10px 6px;border-radius:var(--radius-sm);cursor:pointer;text-align:center;border:2px solid ${modalidadeAtual === 'Ambos' ? 'var(--primary-teal)' : 'var(--border-light)'};background:${modalidadeAtual === 'Ambos' ? 'rgba(13,148,136,0.14)' : 'var(--bg-surface)'};">
          <div style="font-size:1.2rem;margin-bottom:2px;">🏠🏢</div>
          <div style="font-size:0.74rem;font-weight:800;color:var(--text-primary);">Ambos</div>
          <div style="font-size:0.64rem;color:var(--text-muted);">Casa e Salão</div>
        </button>
        <button type="button" data-mod="Domicilio" onclick="window.selectEditModalidade('Domicilio')"
          style="padding:10px 6px;border-radius:var(--radius-sm);cursor:pointer;text-align:center;border:2px solid ${modalidadeAtual === 'Domicilio' ? 'var(--primary-teal)' : 'var(--border-light)'};background:${modalidadeAtual === 'Domicilio' ? 'rgba(13,148,136,0.14)' : 'var(--bg-surface)'};">
          <div style="font-size:1.2rem;margin-bottom:2px;">🏠</div>
          <div style="font-size:0.74rem;font-weight:800;color:var(--text-primary);">Domicílio</div>
          <div style="font-size:0.64rem;color:var(--text-muted);">Na cliente</div>
        </button>
        <button type="button" data-mod="Salao" onclick="window.selectEditModalidade('Salao')"
          style="padding:10px 6px;border-radius:var(--radius-sm);cursor:pointer;text-align:center;border:2px solid ${modalidadeAtual === 'Salao' ? 'var(--primary-teal)' : 'var(--border-light)'};background:${modalidadeAtual === 'Salao' ? 'rgba(13,148,136,0.14)' : 'var(--bg-surface)'};">
          <div style="font-size:1.2rem;margin-bottom:2px;">🏢</div>
          <div style="font-size:0.74rem;font-weight:800;color:var(--text-primary);">No Salão</div>
          <div style="font-size:0.64rem;color:var(--text-muted);">Salão Parceiro</div>
        </button>
      </div>
    </div>

    <div class="form-group">
      <label class="form-label">Especialidade Principal</label>
      <input type="text" id="edit-especialidade" value="${user.especialidade || ''}" placeholder="Ex: Hair Specialist & Maquiagem" style="width:100%;" />
    </div>
  ` : '';

  const salaoFields = isSalao ? `
    <div class="form-group">
      <label class="form-label">Especialidade do Salão</label>
      <input type="text" id="edit-especialidade" value="${user.especialidade || ''}" placeholder="Ex: Salão Premium Multidisciplinar" style="width:100%;" />
    </div>
  ` : '';

  return `
    <div class="view-content-padded animate-fade-in" style="padding-bottom: 40px;">

      <!-- Header com botão Voltar -->
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:18px;">
        <button onclick="window.location.hash = '#/perfil'" style="background:var(--bg-surface);border:1px solid var(--border-light);border-radius:50%;width:38px;height:38px;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;box-shadow:var(--shadow-sm);">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>
        <div>
          <h2 class="view-page-title" style="margin:0;font-size:1.25rem;">Meus Dados Cadastrais</h2>
          <p class="text-xs text-muted" style="margin:0;">Mantenha suas informações atualizadas com segurança</p>
        </div>
      </div>

      <!-- Card Foto de Perfil com Validação Facial (RF24 & RNF09) -->
      <div class="surface-card" style="display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:var(--radius-md);margin-bottom:16px;">
        <img src="${user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}"
          alt="Avatar" style="width:56px;height:56px;border-radius:50%;object-fit:cover;border:2px solid var(--primary-teal);flex-shrink:0;" />
        <div style="flex:1;min-width:0;">
          <div class="font-bold text-sm text-primary">Foto de Perfil Verificada</div>
          <div class="text-xs text-muted">Validação facial biométrica (JPEG/PNG/WEBP até 5 MB)</div>
        </div>
        <button type="button" class="btn btn-sm btn-outline-teal" style="white-space:nowrap;font-size:0.74rem;" onclick="UI.openUploadAvatarModal && UI.openUploadAvatarModal()">
          📷 Alterar Foto
        </button>
      </div>

      <!-- Formulário de Edição de Dados -->
      <div class="surface-card" style="padding:18px;border-radius:var(--radius-md);margin-bottom:16px;">
        <div class="form-group">
          <label class="form-label">${isSalao ? 'Nome do Salão / Razão Social' : 'Nome Completo'}</label>
          <input type="text" id="edit-nome" value="${user.nome_completo || ''}" placeholder="Seu nome completo" style="width:100%;" />
        </div>

        ${freelancerFields}
        ${salaoFields}
        ${docField}

        <!-- RNF01: Telefone com troca verificada por E-mail (presente em TODOS os perfis) -->
        <div class="form-group" style="background:var(--bg-subtle);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border-light);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <label class="form-label" style="margin:0;">📱 Telefone / Celular</label>
            <button type="button" class="btn btn-sm btn-outline-teal" style="padding:4px 10px;font-size:0.72rem;" onclick="window.abrirModalTrocaTelefone()">
              ✉️ Trocar Telefone
            </button>
          </div>
          <input type="text" id="edit-telefone" value="${telefoneAtual}" maxlength="15" oninput="window.maskPhone && window.maskPhone(this)" placeholder="(11) 98765-4321" style="width:100%;background:var(--bg-surface);" />
          <p class="text-xs text-muted" style="margin:6px 0 0 0;line-height:1.35;">
            Para trocar seu número de telefone com segurança, clique em <strong>Trocar Telefone</strong> para receber um código de confirmação no seu <strong>e-mail</strong>.
          </p>
        </div>

        <!-- RNF01: E-mail com troca verificada por WhatsApp ou SMS (presente em TODOS os perfis) -->
        <div class="form-group" style="background:var(--bg-subtle);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border-light);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <label class="form-label" style="margin:0;">📧 E-mail de Acesso</label>
            <button type="button" class="btn btn-sm btn-outline-teal" style="padding:4px 10px;font-size:0.72rem;" onclick="window.abrirModalTrocaEmail()">
              💬 Trocar E-mail
            </button>
          </div>
          <input type="email" id="edit-email" value="${user.email || ''}" readonly
            style="width:100%;background:var(--bg-surface);color:var(--text-secondary);" />
          <p class="text-xs text-muted" style="margin:6px 0 0 0;line-height:1.35;">
            Para alterar seu e-mail, clique em <strong>Trocar E-mail</strong> e receba um código de verificação via <strong>WhatsApp ou SMS</strong> no seu celular.
          </p>
        </div>

        <button class="btn btn-primary" style="width:100%;margin-top:8px;" onclick="window.salvarDadosCadastrais()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          Salvar Alterações
        </button>

        ${!isCliente ? `
          <p class="text-xs text-muted text-center" style="margin-top:12px;line-height:1.4;">
            🔒 O ${isSalao ? 'CNPJ' : 'CPF'} é imutável após a criação da conta por requisitos fiscais da Lei do Salão Parceiro.
          </p>
        ` : `
          <p class="text-xs text-muted text-center" style="margin-top:12px;line-height:1.4;">
            🛡️ Sua conta de Cliente não exige CPF — a segurança é garantida pela dupla verificação por E-mail e WhatsApp/SMS.
          </p>
        `}
      </div>

      <!-- Zona de Exclusão de Conta -->
      <div style="background:#FFF1F2;border:1.5px solid #FECDD3;border-radius:var(--radius-md);padding:16px;margin-top:18px;box-shadow:var(--shadow-sm);">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#E11D48" stroke-width="2.5">
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
          <h3 style="margin:0;font-size:0.95rem;font-weight:800;color:#BE123C;">Excluir Conta</h3>
        </div>
        
        <p style="font-size:0.8rem;color:#9F1239;margin-bottom:14px;line-height:1.4;">
          Deseja encerrar seu cadastro na plataforma? Esta solicitação exigirá sua senha de acesso e enviará um e-mail de confirmação (LGPD).
        </p>

        <button type="button" class="btn" onclick="window.abrirModalExcluirConta()"
          style="background:#E11D48;color:white;border:none;width:100%;font-weight:700;box-shadow:0 2px 8px rgba(225,29,72,0.25);display:flex;align-items:center;justify-content:center;gap:8px;">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline points="3 6 5 6 21 6"></polyline>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            <line x1="10" y1="11" x2="10" y2="17"></line>
            <line x1="14" y1="11" x2="14" y2="17"></line>
          </svg>
          Excluir Minha Conta
        </button>
      </div>

    </div>
  `;
};

// RNF02: Seleção visual da modalidade de atendimento no Freelancer
window.selectEditModalidade = function(mod) {
  const hidden = document.getElementById('edit-modalidade');
  if (hidden) hidden.value = mod;
  document.querySelectorAll('#modalidade-cards-grid button').forEach(btn => {
    const active = btn.getAttribute('data-mod') === mod;
    btn.style.borderColor = active ? 'var(--primary-teal)' : 'var(--border-light)';
    btn.style.background = active ? 'rgba(13,148,136,0.14)' : 'var(--bg-surface)';
  });
};

// Salvar dados cadastrais
window.salvarDadosCadastrais = async function() {
  const state = window.appState.getState();
  const user = state.currentUser || {};
  const userId = user.id_usuario;

  const nome = document.getElementById('edit-nome');
  const email = document.getElementById('edit-email');
  const telefone = document.getElementById('edit-telefone');
  const especialidade = document.getElementById('edit-especialidade');
  const modalidade = document.getElementById('edit-modalidade');

  const payload = {};
  if (nome && nome.value.trim()) payload.nome_completo = nome.value.trim();
  if (email && email.value.trim()) payload.email = email.value.trim();
  if (telefone && telefone.value.trim()) payload.telefone = telefone.value.trim();
  if (especialidade && especialidade.value.trim()) payload.especialidade = especialidade.value.trim();
  if (modalidade && modalidade.value) payload.modalidade = modalidade.value;

  if (!payload.nome_completo) {
    UI.showToast('Nome é obrigatório.', 'error');
    return;
  }

  try {
    if (window.API && userId) {
      const res = await window.API.updateUser(userId, payload);
      if (res && res.user) {
        Object.assign(window.appState.state.currentUser, res.user);
        const role = state.currentRole;
        if (window.appState.state.rolesData[role]) {
          Object.assign(window.appState.state.rolesData[role], res.user);
        }
        window.appState.saveState();
        UI.showToast('Dados cadastrais atualizados com sucesso!', 'success');
        window.location.hash = '#/perfil';
        return;
      }
    }
    Object.assign(window.appState.state.currentUser, payload);
    const role = state.currentRole;
    if (window.appState.state.rolesData[role]) {
      Object.assign(window.appState.state.rolesData[role], payload);
    }
    window.appState.saveState();
    UI.showToast('Dados cadastrais atualizados com sucesso!', 'success');
    window.location.hash = '#/perfil';
  } catch (err) {
    console.error('Erro ao salvar dados:', err);
    UI.showToast(err.message || 'Erro ao salvar dados cadastrais.', 'error');
  }
};

// =========================================================================
// RNF01: Troca Segura de Telefone (com confirmação enviada por E-MAIL)
// =========================================================================
window._pendingContactCode = null;

window.abrirModalTrocaTelefone = function() {
  const state = window.appState.getState();
  const user = state.currentUser || {};

  UI.openModal(`
    <div style="text-align:left;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
        <div style="width:42px;height:42px;border-radius:50%;background:rgba(13,148,136,0.12);color:var(--primary-teal);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:1.2rem;">
          ✉️
        </div>
        <div>
          <h3 class="modal-title" style="margin:0;font-size:1.05rem;">Trocar Número de Telefone</h3>
          <p class="text-xs text-muted" style="margin:0;">Verificação de segurança via E-mail cadastrado</p>
        </div>
      </div>

      <div style="background:var(--bg-subtle);padding:10px 12px;border-radius:var(--radius-sm);font-size:0.78rem;color:var(--text-secondary);margin-bottom:14px;">
        Um código de 6 dígitos será enviado para o seu e-mail <strong>${user.email || 'cadastrado'}</strong> para confirmar a alteração do telefone.
      </div>

      <div class="form-group">
        <label class="form-label">Novo Número de Celular / Telefone</label>
        <input type="text" id="novo-telefone-input" placeholder="(11) 99999-8888" maxlength="15" oninput="window.maskPhone && window.maskPhone(this)" style="width:100%;" />
      </div>

      <div id="etapa-codigo-telefone" style="display:none;margin-top:12px;">
        <div id="aviso-codigo-email" style="background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;padding:10px 12px;border-radius:var(--radius-sm);font-size:0.78rem;margin-bottom:10px;"></div>
        <div class="form-group">
          <label class="form-label">Código Recebido no E-mail</label>
          <input type="text" id="codigo-troca-telefone" placeholder="000000" maxlength="6" style="width:100%;letter-spacing:4px;font-weight:800;text-align:center;font-size:1.1rem;" />
        </div>
        <button type="button" class="btn btn-emerald" style="width:100%;" onclick="window.confirmarTrocaTelefoneAction()">
          ✓ Confirmar Novo Telefone
        </button>
      </div>

      <div id="btn-wrap-enviar-email" style="display:flex;gap:8px;margin-top:14px;">
        <button type="button" class="btn btn-secondary" style="flex:1;" onclick="UI.closeModal()">Cancelar</button>
        <button type="button" class="btn btn-primary" style="flex:1.6;" onclick="window.enviarCodigoTrocaTelefone()">
          ✉️ Enviar Código por E-mail
        </button>
      </div>
    </div>
  `);
};

window.enviarCodigoTrocaTelefone = async function() {
  const input = document.getElementById('novo-telefone-input');
  const novoTelefone = input ? input.value.trim() : '';
  if (!novoTelefone || novoTelefone.replace(/\D/g, '').length < 10) {
    UI.showToast('Informe um número de telefone válido com DDD.', 'error');
    return;
  }

  const state = window.appState.getState();
  const user = state.currentUser || {};
  let codigo = String(Math.floor(100000 + Math.random() * 900000));
  let msg = `E-mail enviado para ${user.email || 'sua caixa de entrada'}.`;

  try {
    if (window.API && user.id_usuario) {
      const res = await window.API.solicitarTrocaContato(user.id_usuario, {
        tipo_alteracao: 'telefone',
        novo_valor: novoTelefone,
        canal: 'email'
      });
      if (res && res.codigo_simulacao) {
        codigo = res.codigo_simulacao;
        msg = res.message;
      }
    }
  } catch (e) {
    console.warn('Troca telefone fallback local:', e);
  }

  window._pendingContactCode = { tipo: 'telefone', codigo, novo_valor: novoTelefone };
  const etapa = document.getElementById('etapa-codigo-telefone');
  const aviso = document.getElementById('aviso-codigo-email');
  const btnWrap = document.getElementById('btn-wrap-enviar-email');
  if (aviso) {
    aviso.innerHTML = `✅ ${msg}<br><strong>Código enviado (simulação): ${codigo}</strong>`;
  }
  if (etapa) etapa.style.display = 'block';
  if (btnWrap) btnWrap.style.display = 'none';
  UI.showToast(`Código enviado por e-mail!`, 'success');
};

window.confirmarTrocaTelefoneAction = async function() {
  const codigoInput = document.getElementById('codigo-troca-telefone');
  const codigo = codigoInput ? codigoInput.value.trim() : '';
  const pending = window._pendingContactCode;

  if (!pending || !codigo) {
    UI.showToast('Digite o código de 6 dígitos enviado ao seu e-mail.', 'error');
    return;
  }

  const state = window.appState.getState();
  const user = state.currentUser || {};
  const role = state.currentRole;

  try {
    if (window.API && user.id_usuario) {
      const res = await window.API.confirmarTrocaContato(user.id_usuario, {
        tipo_alteracao: 'telefone',
        codigo,
        novo_valor: pending.novo_valor
      });
      if (res && res.user) {
        Object.assign(window.appState.state.currentUser, res.user);
        if (window.appState.state.rolesData[role]) Object.assign(window.appState.state.rolesData[role], res.user);
      }
    } else {
      if (codigo !== pending.codigo) throw new Error('Código de verificação incorreto.');
      window.appState.state.currentUser.telefone = pending.novo_valor;
      if (window.appState.state.rolesData[role]) window.appState.state.rolesData[role].telefone = pending.novo_valor;
    }

    window.appState.saveState();
    UI.closeModal();
    UI.showToast('Telefone atualizado com sucesso via confirmação por E-mail!', 'success');
    if (window.router) window.router.renderCurrentRoute();
  } catch (err) {
    UI.showToast(err.message || 'Código inválido. Verifique e tente novamente.', 'error');
  }
};

// =========================================================================
// RNF01: Troca Segura de E-mail (com confirmação via WHATSAPP ou SMS)
// =========================================================================
window.abrirModalTrocaEmail = function() {
  const state = window.appState.getState();
  const user = state.currentUser || {};
  const tel = user.telefone || '(11) 98765-4321';

  UI.openModal(`
    <div style="text-align:left;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
        <div style="width:42px;height:42px;border-radius:50%;background:rgba(16,185,129,0.14);color:#059669;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:1.2rem;">
          💬
        </div>
        <div>
          <h3 class="modal-title" style="margin:0;font-size:1.05rem;">Trocar Endereço de E-mail</h3>
          <p class="text-xs text-muted" style="margin:0;">Verificação via WhatsApp ou SMS para ${tel}</p>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">Novo E-mail</label>
        <input type="email" id="novo-email-input" placeholder="novo.email@exemplo.com" style="width:100%;" />
      </div>

      <div class="form-group">
        <label class="form-label">Como deseja receber o código de verificação?</label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <label style="display:flex;align-items:center;gap:8px;padding:10px;border:1.5px solid var(--primary-teal);border-radius:var(--radius-sm);cursor:pointer;background:rgba(13,148,136,0.06);">
            <input type="radio" name="canal-troca-email" value="whatsapp" checked />
            <span style="font-size:0.82rem;font-weight:700;">🟢 WhatsApp</span>
          </label>
          <label style="display:flex;align-items:center;gap:8px;padding:10px;border:1.5px solid var(--border-light);border-radius:var(--radius-sm);cursor:pointer;background:var(--bg-surface);">
            <input type="radio" name="canal-troca-email" value="sms" />
            <span style="font-size:0.82rem;font-weight:700;">📩 SMS</span>
          </label>
        </div>
      </div>

      <div id="etapa-codigo-email" style="display:none;margin-top:12px;">
        <div id="aviso-codigo-msg" style="background:#ECFDF5;border:1px solid #A7F3D0;color:#065F46;padding:10px 12px;border-radius:var(--radius-sm);font-size:0.78rem;margin-bottom:10px;"></div>
        <div class="form-group">
          <label class="form-label">Código Recebido no Celular</label>
          <input type="text" id="codigo-troca-email" placeholder="000000" maxlength="6" style="width:100%;letter-spacing:4px;font-weight:800;text-align:center;font-size:1.1rem;" />
        </div>
        <button type="button" class="btn btn-emerald" style="width:100%;" onclick="window.confirmarTrocaEmailAction()">
          ✓ Confirmar Novo E-mail
        </button>
      </div>

      <div id="btn-wrap-enviar-msg" style="display:flex;gap:8px;margin-top:14px;">
        <button type="button" class="btn btn-secondary" style="flex:1;" onclick="UI.closeModal()">Cancelar</button>
        <button type="button" class="btn btn-primary" style="flex:1.6;" onclick="window.enviarCodigoTrocaEmail()">
          💬 Enviar Código no Celular
        </button>
      </div>
    </div>
  `);
};

window.enviarCodigoTrocaEmail = async function() {
  const input = document.getElementById('novo-email-input');
  const novoEmail = input ? input.value.trim() : '';
  const canalRadio = document.querySelector('input[name="canal-troca-email"]:checked');
  const canal = canalRadio ? canalRadio.value : 'whatsapp';

  if (!novoEmail || !novoEmail.includes('@')) {
    UI.showToast('Informe um endereço de e-mail válido.', 'error');
    return;
  }

  const state = window.appState.getState();
  const user = state.currentUser || {};
  let codigo = String(Math.floor(100000 + Math.random() * 900000));
  let msg = `Mensagem enviada via ${canal.toUpperCase()} para ${user.telefone || 'seu celular'}.`;

  try {
    if (window.API && user.id_usuario) {
      const res = await window.API.solicitarTrocaContato(user.id_usuario, {
        tipo_alteracao: 'email',
        novo_valor: novoEmail,
        canal
      });
      if (res && res.codigo_simulacao) {
        codigo = res.codigo_simulacao;
        msg = res.message;
      }
    }
  } catch (e) {
    console.warn('Troca email fallback local:', e);
  }

  window._pendingContactCode = { tipo: 'email', codigo, novo_valor: novoEmail, canal };
  const etapa = document.getElementById('etapa-codigo-email');
  const aviso = document.getElementById('aviso-codigo-msg');
  const btnWrap = document.getElementById('btn-wrap-enviar-msg');
  if (aviso) {
    aviso.innerHTML = `✅ ${msg}<br><strong>Código enviado (${canal.toUpperCase()} - simulação): ${codigo}</strong>`;
  }
  if (etapa) etapa.style.display = 'block';
  if (btnWrap) btnWrap.style.display = 'none';
  UI.showToast(`Código enviado via ${canal.toUpperCase()}!`, 'success');
};

window.confirmarTrocaEmailAction = async function() {
  const codigoInput = document.getElementById('codigo-troca-email');
  const codigo = codigoInput ? codigoInput.value.trim() : '';
  const pending = window._pendingContactCode;

  if (!pending || !codigo) {
    UI.showToast('Digite o código de 6 dígitos recebido no seu celular.', 'error');
    return;
  }

  const state = window.appState.getState();
  const user = state.currentUser || {};
  const role = state.currentRole;

  try {
    if (window.API && user.id_usuario) {
      const res = await window.API.confirmarTrocaContato(user.id_usuario, {
        tipo_alteracao: 'email',
        codigo,
        novo_valor: pending.novo_valor
      });
      if (res && res.user) {
        Object.assign(window.appState.state.currentUser, res.user);
        if (window.appState.state.rolesData[role]) Object.assign(window.appState.state.rolesData[role], res.user);
      }
    } else {
      if (codigo !== pending.codigo) throw new Error('Código de verificação incorreto.');
      window.appState.state.currentUser.email = pending.novo_valor;
      if (window.appState.state.rolesData[role]) window.appState.state.rolesData[role].email = pending.novo_valor;
    }

    window.appState.saveState();
    UI.closeModal();
    UI.showToast(`E-mail atualizado com sucesso via ${pending.canal.toUpperCase()}!`, 'success');
    if (window.router) window.router.renderCurrentRoute();
  } catch (err) {
    UI.showToast(err.message || 'Código inválido. Verifique e tente novamente.', 'error');
  }
};

// Modal de confirmação de senha para exclusão de conta
window.abrirModalExcluirConta = function() {
  const state = window.appState.getState();
  const user = state.currentUser || {};

  UI.openModal(`
    <div style="text-align:left;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
        <div style="width:40px;height:40px;border-radius:50%;background:#FEE2E2;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#DC2626" stroke-width="2.2">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
        </div>
        <div>
          <h3 class="modal-title" style="margin:0;font-size:1.1rem;color:var(--text-primary);">Confirmar com Senha</h3>
          <p class="text-xs text-muted" style="margin:0;">Segurança da conta e conformidade LGPD</p>
        </div>
      </div>

      <p style="font-size:0.85rem;color:var(--text-secondary);line-height:1.45;margin-bottom:16px;">
        Para solicitar a exclusão da sua conta (<strong>${user.email || 'usuário'}</strong>), por favor confirme sua senha atual de acesso:
      </p>

      <div class="form-group" style="margin-bottom:16px;">
        <label class="form-label" for="confirm-delete-password">Sua Senha Atual</label>
        <div style="position:relative;width:100%;">
          <input type="password" id="confirm-delete-password" placeholder="Digite sua senha" autocomplete="current-password"
            style="width:100%;padding-right:44px;"
            onkeydown="if(event.key==='Enter') window.confirmarExclusaoConta()" />
          <button type="button" onclick="window.toggleExcluirSenhaVisibilidade()"
            style="position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;cursor:pointer;color:var(--text-muted);font-size:16px;padding:4px;"
            title="Mostrar / Ocultar Senha">
            👁️
          </button>
        </div>
        <div id="delete-password-error" style="color:#DC2626;font-size:0.75rem;font-weight:600;margin-top:6px;display:none;"></div>
      </div>

      <div style="display:flex;gap:10px;margin-top:20px;">
        <button class="btn btn-secondary" style="flex:1;" onclick="UI.closeModal()">
          Cancelar
        </button>
        <button id="btn-confirm-delete" class="btn" style="flex:1.2;background:#DC2626;color:white;border:none;font-weight:700;" onclick="window.confirmarExclusaoConta()">
          Confirmar
        </button>
      </div>
    </div>
  `);

  setTimeout(() => {
    const input = document.getElementById('confirm-delete-password');
    if (input) input.focus();
  }, 100);
};

window.toggleExcluirSenhaVisibilidade = function() {
  const input = document.getElementById('confirm-delete-password');
  if (input) {
    input.type = input.type === 'password' ? 'text' : 'password';
  }
};

window.confirmarExclusaoConta = async function() {
  const state = window.appState.getState();
  const user = state.currentUser || {};
  const passInput = document.getElementById('confirm-delete-password');
  const errorEl = document.getElementById('delete-password-error');
  const btnConfirm = document.getElementById('btn-confirm-delete');

  if (!passInput) return;
  const password = passInput.value;

  if (!password) {
    if (errorEl) {
      errorEl.textContent = 'Por favor, digite sua senha de acesso.';
      errorEl.style.display = 'block';
    }
    passInput.style.borderColor = '#DC2626';
    passInput.focus();
    return;
  }

  if (btnConfirm) {
    btnConfirm.disabled = true;
    btnConfirm.textContent = 'Validando...';
  }

  let isPasswordValid = false;

  try {
    if (window.API && window.API.verifyPassword && user.email) {
      const res = await window.API.verifyPassword(user.email, password, user.id_usuario);
      if (res && res.success) {
        isPasswordValid = true;
      }
    }
  } catch (err) {
    if (err && err.message && (err.message.includes('Senha incorreta') || err.message.includes('incorret'))) {
      if (errorEl) {
        errorEl.textContent = 'Senha incorreta. Verifique sua senha e tente novamente.';
        errorEl.style.display = 'block';
      }
      passInput.style.borderColor = '#DC2626';
      if (btnConfirm) {
        btnConfirm.disabled = false;
        btnConfirm.textContent = 'Confirmar';
      }
      return;
    }
  }

  if (!isPasswordValid) {
    const userEmailKey = (user.email || '').toLowerCase().trim();
    const storedPassword = state.userPasswords && state.userPasswords[userEmailKey];
    const defaultDemoPasswords = ['12345678', '123456', 'admin123'];
    if ((storedPassword && storedPassword === password) || (!storedPassword && defaultDemoPasswords.includes(password)) || (user.senha && user.senha === password)) {
      isPasswordValid = true;
    }
  }

  if (!isPasswordValid) {
    if (errorEl) {
      errorEl.textContent = 'Senha incorreta. Verifique sua senha e tente novamente.';
      errorEl.style.display = 'block';
    }
    passInput.style.borderColor = '#DC2626';
    passInput.focus();
    if (btnConfirm) {
      btnConfirm.disabled = false;
      btnConfirm.textContent = 'Confirmar';
    }
    return;
  }

  UI.openModal(`
    <div style="text-align:center;padding:12px 6px 8px 6px;">
      <div style="width:64px;height:64px;border-radius:50%;background:#ECFDF5;border:2px solid #10B981;display:flex;align-items:center;justify-content:center;margin:0 auto 16px auto;">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#0D9488" stroke-width="2.3">
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
          <polyline points="22,6 12,13 2,6"></polyline>
        </svg>
      </div>

      <h3 class="modal-title" style="margin-bottom:8px;font-size:1.15rem;color:var(--text-primary);">
        E-mail de Confirmação Enviado
      </h3>

      <p style="font-size:0.9rem;color:var(--text-secondary);line-height:1.5;margin-bottom:18px;">
        Um e-mail foi enviado para <strong>${user.email || 'seu e-mail'}</strong> para confirmar a exclusão da sua conta.
      </p>

      <button class="btn btn-primary" style="width:100%;font-weight:700;" onclick="UI.closeModal()">
        Entendido
      </button>
    </div>
  `);
};
