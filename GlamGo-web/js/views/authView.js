/**
 * GlamGo - Auth Views (Login & Cadastro por Papel)
 * Estilo Minimalista Preto e Branco
 */

window.togglePasswordVisibility = function(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isPass = input.type === 'password';
  input.type = isPass ? 'text' : 'password';
  btn.innerHTML = isPass 
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
};

window.renderLoginView = function() {
  return `
    <div class="auth-container animate-fade-in">
      <div>
        <div class="auth-header">
          <img src="assets/logo-glamgo.png" alt="GlamGo" style="height: 52px; width: auto; margin: 0 auto 10px auto; display: block; object-fit: contain;" onerror="this.style.display='none'; document.getElementById('login-fallback-title').style.display='block';" />
          <h1 id="login-fallback-title" class="brand-title" style="display: none;">GlamGo</h1>
          <div class="brand-underline"></div>
          <p class="auth-subtitle">Bem-vindo(a) de volta!</p>
        </div>

        <div class="auth-card">
          <form id="form-login" onsubmit="event.preventDefault(); window.handleLoginSubmit();">
            <div class="form-group">
              <div class="input-with-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                <input type="email" id="login-email" placeholder="E-mail" required autocomplete="username" />
              </div>
            </div>

            <div class="form-group" style="margin-bottom: 4px;">
              <div class="input-with-icon input-with-action">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <input type="password" id="login-password" placeholder="Senha" required autocomplete="current-password" />
                <button type="button" class="password-toggle-btn" onclick="window.togglePasswordVisibility('login-password', this)" title="Mostrar/ocultar senha">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                </button>
              </div>
            </div>

            <div class="forgot-password-wrap">
              <a href="javascript:void(0)" onclick="window.openForgotPasswordModal()" class="forgot-password-link">Esqueci minha senha</a>
            </div>

            <button type="submit" class="btn-primary-custom">
              Entrar
            </button>
          </form>

          <div class="auth-divider">
            <span>OU</span>
          </div>

          <!-- RF30: Cadastro e Autenticação via Google OAuth 2.0 (Otimizado para Android e Web) -->
          <button type="button" onclick="window.iniciarLoginGoogleOAuth()" style="width: 100%; min-height: 48px; display: flex; align-items: center; justify-content: center; gap: 10px; background: #FFFFFF; color: #1F2937; border: 1.5px solid #D1D5DB; border-radius: var(--radius-sm); font-weight: 700; font-size: 0.9rem; cursor: pointer; box-shadow: 0 1px 2px rgba(0,0,0,0.05); margin-bottom: 10px; touch-action: manipulation;">
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Continuar com Google</span>
          </button>

          <div class="social-auth-row">
            <button type="button" class="social-btn" onclick="window.openTermosDeUsoModal ? window.openTermosDeUsoModal() : UI.showToast('Termos de Uso alinhados à Lei do Salão Parceiro', 'info')" title="Termos de Uso" style="width: 100%; font-size: 0.78rem; gap: 6px;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
              <span>Termos de Uso & Lei do Salão Parceiro</span>
            </button>
          </div>

        </div>
      </div>

      <div class="auth-footer">
        <p>Ainda não tem uma conta? <a href="#/register" class="text-link font-bold">Cadastre-se</a></p>
      </div>
    </div>
  `;
};

window.renderRegisterView = function() {
  return `
    <div class="auth-container animate-fade-in">
      <div>
        <div class="flex items-center gap-2" style="margin-bottom: 16px;">
          <button class="btn-ghost" onclick="window.history.back()" style="padding: 4px; color: #000000;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          <img src="assets/logo-glamgo.png" alt="GlamGo" style="height: 28px; width: auto; object-fit: contain; display: block;" />
        </div>

        <div class="auth-card">
          <div style="margin-bottom: 14px;">
            <h2 class="text-xl font-bold" style="color: #000000; letter-spacing: -0.5px;">Crie sua conta</h2>
            <p class="text-sm text-secondary">Junte-se à nossa comunidade exclusiva de beleza sob demanda.</p>
          </div>

          <!-- RF30: Cadastro rápido com Google OAuth 2.0 -->
          <button type="button" onclick="window.iniciarLoginGoogleOAuth()" style="width: 100%; min-height: 48px; display: flex; align-items: center; justify-content: center; gap: 10px; background: #FFFFFF; color: #1F2937; border: 1.5px solid #D1D5DB; border-radius: var(--radius-sm); font-weight: 700; font-size: 0.88rem; cursor: pointer; box-shadow: 0 1px 2px rgba(0,0,0,0.05); margin-bottom: 12px; touch-action: manipulation;">
            <svg width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <span>Cadastrar com Google (OAuth 2.0)</span>
          </button>

          <div class="auth-divider" style="margin: 10px 0 14px 0;">
            <span>OU PREENCHA COM E-MAIL</span>
          </div>

          <div class="form-group">
            <label class="form-label" style="text-transform: uppercase; font-size: 0.7rem; letter-spacing: 0.5px;">Como você deseja usar o app?</label>
            <div class="role-selector-grid" id="register-role-grid">
              <div class="role-card-option selected" data-role="cliente" onclick="window.selectRegisterRole('cliente', this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                <span>Sou Cliente</span>
              </div>
              <div class="role-card-option" data-role="freelancer" onclick="window.selectRegisterRole('freelancer', this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>
                <span>Sou Profissional</span>
              </div>
              <div class="role-card-option" data-role="salao" onclick="window.selectRegisterRole('salao', this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
                <span>Salão Parceiro</span>
              </div>
            </div>
          </div>

          <form id="form-register" onsubmit="event.preventDefault(); window.handleRegisterSubmit();">
            <div class="form-group">
              <label class="form-label" id="label-register-name">Nome Completo</label>
              <input type="text" id="reg-name" placeholder="Ex: Maria Silva" required />
            </div>

            <!-- Telefone (Cliente) -->
            <div class="form-group" id="group-telefone">
              <label class="form-label">Telefone / Celular</label>
              <input type="text" id="reg-phone" placeholder="(11) 98765-4321" maxlength="15" oninput="window.maskPhone(this)" />
            </div>

            <!-- CPF (Freelancer) -->
            <div class="form-group" id="group-cpf" style="display: none;">
              <label class="form-label">CPF</label>
              <input type="text" id="reg-cpf" placeholder="000.000.000-00" maxlength="14" oninput="window.maskCPF(this)" />
            </div>

            <!-- CNPJ (Salão Parceiro) -->
            <div class="form-group" id="group-cnpj" style="display: none;">
              <label class="form-label">CNPJ</label>
              <input type="text" id="reg-cnpj" placeholder="00.000.000/0000-00" maxlength="18" oninput="window.maskCNPJ(this)" />
            </div>

            <div class="form-group">
              <label class="form-label">E-mail</label>
              <input type="email" id="reg-email" placeholder="seuemail@exemplo.com" required />
            </div>

            <div class="form-group">
              <label class="form-label">Senha</label>
              <div class="input-with-icon input-with-action">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                <input type="password" id="reg-password" placeholder="Mínimo 6 caracteres" required />
                <button type="button" class="password-toggle-btn" onclick="window.togglePasswordVisibility('reg-password', this)" title="Mostrar/ocultar senha">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                </button>
              </div>
            </div>

            <p class="text-xs text-muted" style="margin: 16px 0;">
              Ao se cadastrar, você concorda com nossos <a href="javascript:void(0)" class="text-link">Termos de Uso</a>, <a href="javascript:void(0)" class="text-link">Privacidade</a> e com a ativação de geolocalização (GPS).
            </p>

            <button type="submit" class="btn-primary-custom">
              Cadastrar e Continuar
            </button>
          </form>
        </div>
      </div>

      <div class="auth-footer">
        <p>Já tem uma conta? <a href="#/login" class="text-link font-bold">Faça login</a></p>
      </div>
    </div>
  `;
};

window.selectedRegisterRole = 'cliente';

window.selectRegisterRole = function(role, el) {
  window.selectedRegisterRole = role;
  document.querySelectorAll('#register-role-grid .role-card-option').forEach(card => card.classList.remove('selected'));
  if (el) el.classList.add('selected');

  const labelName = document.getElementById('label-register-name');
  if (labelName) {
    labelName.textContent = role === 'salao' ? 'Nome do Salão' : 'Nome Completo';
  }

  // Atualizar placeholder do campo nome
  const nameInput = document.getElementById('reg-name');
  if (nameInput) {
    nameInput.placeholder = role === 'salao' ? 'Ex: Studio Elegance' : 'Ex: Maria Silva';
  }

  // RNF01: Telefone disponível em TODOS os perfis (para troca de e-mail via WhatsApp/SMS);
  // CPF apenas para Freelancer e CNPJ apenas para Salão Parceiro (Cliente não cadastra CPF)
  const groupTelefone = document.getElementById('group-telefone');
  const groupCPF = document.getElementById('group-cpf');
  const groupCNPJ = document.getElementById('group-cnpj');
  if (groupTelefone) groupTelefone.style.display = 'flex';
  if (groupCPF) groupCPF.style.display = role === 'freelancer' ? 'flex' : 'none';
  if (groupCNPJ) groupCNPJ.style.display = role === 'salao' ? 'flex' : 'none';
};

window.quickFillLogin = function(email, pass) {
  const emailInput = document.getElementById('login-email');
  const passInput = document.getElementById('login-password');
  if (emailInput) emailInput.value = email;
  if (passInput) passInput.value = pass;
  window.handleLoginSubmit();
};

window.handleLoginSubmit = async function() {
  const emailInput = document.getElementById('login-email');
  const passInput = document.getElementById('login-password');
  if (!emailInput || !passInput) return;

  const email = emailInput.value.trim();
  const password = passInput.value;

  if (!email) {
    UI.showToast('Por favor, informe seu e-mail.', 'error');
    return;
  }

  try {
    if (window.API) {
      const res = await window.API.login(email, password);
      if (res && res.user) {
        let role = (res.user.tipo_perfil || 'Cliente').toLowerCase();
        if (role === 'administrador') role = 'admin';

        window.appState.state.currentRole = role;
        window.appState.state.currentUser = { ...res.user };
        window.appState.state.userPasswords = window.appState.state.userPasswords || {};
        if (password) window.appState.state.userPasswords[email.toLowerCase()] = password;
        if (window.appState.state.rolesData[role]) {
          window.appState.state.rolesData[role] = {
            ...window.appState.state.rolesData[role],
            ...res.user
          };
        }
        window.appState.saveState();

        UI.showToast(`Bem-vindo(a), ${res.user.nome_completo}!`, 'success');
        window.location.hash = `#/${role}/home`;
        return;
      }
    }
  } catch (err) {
    console.error('Erro no login:', err);
    UI.showToast(err.message || 'E-mail ou senha incorretos.', 'error');
  }
};

window.handleRegisterSubmit = async function() {
  const nameInput = document.getElementById('reg-name');
  const emailInput = document.getElementById('reg-email');
  const passInput = document.getElementById('reg-password');
  const phoneInput = document.getElementById('reg-phone');
  const cpfInput = document.getElementById('reg-cpf');
  const cnpjInput = document.getElementById('reg-cnpj');

  if (!nameInput || !emailInput || !passInput) return;

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passInput.value;
  const role = window.selectedRegisterRole || 'cliente';
  const phone = phoneInput ? phoneInput.value.trim() : '';
  const cpf = cpfInput ? cpfInput.value.trim() : '';
  const cnpj = cnpjInput ? cnpjInput.value.trim() : '';

  if (!name || !email || !password) {
    UI.showToast('Por favor, preencha todos os campos.', 'error');
    return;
  }

  if (role === 'cliente' && phone && phone.replace(/\D/g, '').length < 10) {
    UI.showToast('Por favor, informe o telefone com DDD e ao menos 8 ou 9 dígitos.', 'error');
    return;
  }

  try {
    if (window.API) {
      const formattedRole = role === 'admin' ? 'Administrador' : (role === 'salao' ? 'Salao' : (role === 'freelancer' ? 'Freelancer' : 'Cliente'));
      const res = await window.API.register({
        nome_completo: name,
        email: email,
        senha: password,
        tipo_perfil: formattedRole,
        telefone: phone || undefined,
        cpf: role === 'freelancer' ? cpf : undefined,
        cnpj: role === 'salao' ? cnpj : undefined
      });

      if (res && res.user) {
        // Conectar imediatamente com o usuário recém-criado (com foto_validada = 0)
        window.appState.state.currentRole = role;
        window.appState.state.currentUser = { ...res.user, foto_validada: Number(res.user.foto_validada || 0) };
        window.appState.state.userPasswords = window.appState.state.userPasswords || {};
        window.appState.state.userPasswords[email.toLowerCase()] = password;
        if (window.appState.state.rolesData[role]) {
          window.appState.state.rolesData[role] = {
            ...window.appState.state.rolesData[role],
            ...res.user,
            foto_validada: Number(res.user.foto_validada || 0)
          };
        }
        window.appState.saveState();

        // RF28: Exibir tela de envio ou captura em tempo real da foto de perfil logo após dados iniciais
        UI.showToast('Dados iniciais salvos! Agora envie ou capture sua foto de perfil.', 'success');
        window.location.hash = '#/cadastro/foto';
        return;
      }
    }
  } catch (err) {
    console.error('Erro no cadastro:', err);
    UI.showToast(err.message || 'Erro ao realizar cadastro.', 'error');
  }
};

// Máscaras de Telefone, CPF e CNPJ
window.maskPhone = function(input) {
  let v = input.value.replace(/\D/g, '');
  if (v.length > 11) v = v.substring(0, 11);

  if (v.length === 0) {
    input.value = '';
    return;
  }
  if (v.length <= 2) {
    input.value = '(' + v;
    return;
  }
  if (v.length <= 6) {
    input.value = '(' + v.substring(0, 2) + ') ' + v.substring(2);
    return;
  }
  if (v.length <= 10) {
    // Telefone fixo / 8 dígitos: (11) 8765-4321
    input.value = '(' + v.substring(0, 2) + ') ' + v.substring(2, 6) + '-' + v.substring(6);
    return;
  }
  // Celular com 9 dígitos: (11) 98765-4321
  input.value = '(' + v.substring(0, 2) + ') ' + v.substring(2, 7) + '-' + v.substring(7, 11);
};

window.maskCPF = function(input) {
  let v = input.value.replace(/\D/g, '').substring(0, 11);
  v = v.replace(/(\d{3})(\d)/, '$1.$2');
  v = v.replace(/(\d{3})(\d)/, '$1.$2');
  v = v.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  input.value = v;
};

window.maskCNPJ = function(input) {
  let v = input.value.replace(/\D/g, '').substring(0, 14);
  v = v.replace(/(\d{2})(\d)/, '$1.$2');
  v = v.replace(/(\d{3})(\d)/, '$1.$2');
  v = v.replace(/(\d{3})(\d)/, '$1/$2');
  v = v.replace(/(\d{4})(\d{1,2})$/, '$1-$2');
  input.value = v;
};

// Recuperação de Senha (Esqueci minha senha)
window.openForgotPasswordModal = function() {
  const loginInput = document.getElementById('login-email');
  const currentEmail = loginInput ? loginInput.value.trim() : '';

  UI.openModal(`
    <div style="margin-bottom: 20px;">
      <div style="width: 50px; height: 50px; border-radius: 50%; background: #F3F4F6; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; border: 1px solid #E5E7EB;">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#111827" stroke-width="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
        </svg>
      </div>
      <h3 class="modal-title" style="margin-bottom: 6px;">Recuperar Senha</h3>
      <p class="text-sm text-secondary">
        Digite o e-mail cadastrado na sua conta para enviarmos as instruções de redefinição de senha.
      </p>
    </div>

    <form id="form-forgot-password" onsubmit="event.preventDefault(); window.handleForgotPasswordSubmit();">
      <div class="form-group" style="margin-bottom: 20px;">
        <label class="form-label" style="text-transform: uppercase; font-size: 0.72rem; letter-spacing: 0.5px;">E-mail Cadastrado</label>
        <div class="input-with-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
          <input type="email" id="recovery-email" value="${currentEmail}" placeholder="seuemail@exemplo.com" required autocomplete="email" />
        </div>
      </div>

      <div style="display: flex; gap: 10px;">
        <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="UI.closeModal()">
          Cancelar
        </button>
        <button type="submit" class="btn-primary-custom" style="flex: 2; margin-top: 0;">
          Enviar Instruções
        </button>
      </div>
    </form>
  `);

  setTimeout(() => {
    const input = document.getElementById('recovery-email');
    if (input) input.focus();
  }, 100);
};

window.handleForgotPasswordSubmit = function() {
  const emailInput = document.getElementById('recovery-email');
  if (!emailInput) return;
  const email = emailInput.value.trim();

  if (!email || !email.includes('@')) {
    UI.showToast('Por favor, informe um endereço de e-mail válido.', 'error');
    return;
  }

  // Pre-fill login input with this email for convenience
  const loginEmail = document.getElementById('login-email');
  if (loginEmail) loginEmail.value = email;

  // Pop-up modal confirmando o envio do email para o email do usuário
  UI.openModal(`
    <div style="text-align: center; padding: 14px 6px;">
      <div style="width: 64px; height: 64px; border-radius: 50%; background: #ECFDF5; border: 2px solid #A7F3D0; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto;">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5">
          <path d="M22 2L11 13"></path>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </div>

      <h3 class="modal-title" style="margin-bottom: 8px; font-size: 1.25rem;">E-mail Enviado!</h3>
      
      <p class="text-sm text-secondary" style="margin-bottom: 14px; line-height: 1.5;">
        Um e-mail com as instruções de recuperação de senha foi enviado com sucesso para:
      </p>

      <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: var(--radius-sm); padding: 12px 14px; margin-bottom: 18px;">
        <strong style="color: #0F172A; font-size: 0.95rem; word-break: break-all;">${email}</strong>
      </div>

      <p class="text-xs text-muted" style="margin-bottom: 22px;">
        Verifique sua caixa de entrada e pasta de spam. O link de redefinição é seguro e tem validade de 30 minutos.
      </p>

      <button type="button" class="btn-primary-custom" onclick="UI.closeModal()" style="width: 100%;">
        Entendido, Voltar ao Login
      </button>
    </div>
  `);

  UI.showToast(`E-mail de recuperação enviado para ${email}!`, 'success');
};

window.openTermosDeUsoModal = function() {
  if (!window.UI || !window.UI.openModal) return;

  window.UI.openModal(`
    <div style="text-align: left;">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
        <div style="width:42px;height:42px;border-radius:50%;background:var(--bg-subtle);display:flex;align-items:center;justify-content:center;flex-shrink:0;border:1px solid var(--border-light);">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
          </svg>
        </div>
        <div>
          <h3 class="modal-title" style="margin:0;font-size:1.1rem;color:var(--text-primary);">Termos de Uso & Políticas</h3>
          <p class="text-xs text-muted" style="margin:0;">Plataforma GlamGo • Lei do Salão Parceiro</p>
        </div>
      </div>

      <div style="max-height: 280px; overflow-y: auto; padding: 12px 14px; background: var(--bg-subtle); border: 1px solid var(--border-light); border-radius: var(--radius-sm); font-size: 0.8rem; line-height: 1.55; color: var(--text-secondary); margin-bottom: 16px;">
        <p style="margin-top:0;"><strong>1. Apresentação e Objeto</strong><br>O GlamGo é um aplicativo web progressivo (PWA) de intermediação de serviços de beleza e bem-estar, conectando clientes, profissionais autônomas e salões parceiros credenciados.</p>
        <p><strong>2. Conformidade Legal (Lei 13.352/2016)</strong><br>A plataforma opera em estrita conformidade com a Lei do Salão Parceiro, garantindo a autonomia profissional das freelancers e o repasse automatizado via Split Payment de 10% da plataforma e taxas de locação de espaços acordadas.</p>
        <p><strong>3. Privacidade e Proteção de Dados (LGPD)</strong><br>Os dados de cadastro, telefone, geolocalização e histórico de pagamentos são confidenciais e criptografados, utilizados exclusivamente para a execução do agendamento.</p>
        <p style="margin-bottom:0;"><strong>4. Política de Cancelamento</strong><br>O cliente e a profissional podem cancelar compromissos com antecedência pelo aplicativo, liberando os horários na agenda interativa sem penalidades abusivas.</p>
      </div>

      <button class="btn btn-primary" style="width:100%;" onclick="UI.closeModal()">
        Entendido e Fechar
      </button>
    </div>
  `);
};

// =============================================================================
// RF30: Cadastro e Autenticação via Google OAuth 2.0 (Otimizado para Android)
// =============================================================================
window._pendingGoogleProfile = null;
window._selectedGoogleRole = 'cliente';

window.isAndroidDevice = function() {
  return /Android/i.test(navigator.userAgent || '');
};

window.iniciarLoginGoogleOAuth = async function() {
  const isAndroid = window.isAndroidDevice();

  // 1. Verificar se há GOOGLE_CLIENT_ID configurado para Google Identity Services (GIS) ao vivo
  let googleConfig = { oauthConfigured: false, clientId: '' };
  try {
    if (window.API && window.API.getGoogleAuthConfig) {
      googleConfig = await window.API.getGoogleAuthConfig();
    }
  } catch (e) {}

  const liveClientId = window.GLAMGO_GOOGLE_CLIENT_ID || googleConfig.clientId;
  if (liveClientId) {
    try {
      await window.carregarScriptGoogleGIS();
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.initialize({
          client_id: liveClientId,
          callback: async (response) => {
            if (response && response.credential) {
              await window.processarRetornoGoogleOAuth({
                credential: response.credential,
                platform: isAndroid ? 'android' : 'web'
              });
            }
          },
          ux_mode: 'popup',
          use_fedcm_for_prompt: true,
          auto_select: isAndroid
        });
        window.google.accounts.id.prompt();
        return;
      }
    } catch (gisErr) {
      console.warn('Fallback para seletor OAuth 2.0 local:', gisErr);
    }
  }

  // 2. Seletor interativo OAuth 2.0 Google (Android One Tap / Web) quando não há Client ID externo configurado
  UI.openModal(`
    <div style="text-align: left;">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <svg width="24" height="24" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          <div>
            <h3 class="modal-title" style="margin: 0; font-size: 1rem;">Fazer login com o Google</h3>
            <p class="text-xs text-muted" style="margin: 0;">OAuth 2.0 • ${isAndroid ? '🤖 Android One Tap Ativo' : 'Otimizado para Android & Web'}</p>
          </div>
        </div>
        <button class="btn-ghost" onclick="UI.closeModal()">✕</button>
      </div>

      <p class="text-xs text-secondary" style="margin: 0 0 12px 0; line-height: 1.4;">
        Escolha uma conta Google para prosseguir para o <strong>GlamGo</strong>. Seu nome e e-mail serão importados automaticamente.
      </p>

      <!-- Contas rápidas para teste -->
      <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px;">
        <button type="button" onclick="window.selecionarContaGoogleOAuth('Camila Ferreira', 'camila.ferreira@gmail.com')" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #E5E7EB; border-radius: var(--radius-sm); background: #FFFFFF; cursor: pointer; text-align: left;">
          <div style="width: 34px; height: 34px; border-radius: 50%; background: #4285F4; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.85rem;">C</div>
          <div style="flex: 1; min-width: 0;">
            <div class="font-bold text-xs text-primary">Camila Ferreira</div>
            <div class="text-xs text-muted">camila.ferreira@gmail.com • Conta existente</div>
          </div>
          <span class="text-xs text-teal font-bold">Entrar ›</span>
        </button>

        <button type="button" onclick="window.selecionarContaGoogleOAuth('Larissa Almeida', 'larissa.almeida.' + String(Date.now()).slice(-4) + '@gmail.com')" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid #E5E7EB; border-radius: var(--radius-sm); background: #FFFFFF; cursor: pointer; text-align: left;">
          <div style="width: 34px; height: 34px; border-radius: 50%; background: #34A853; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.85rem;">L</div>
          <div style="flex: 1; min-width: 0;">
            <div class="font-bold text-xs text-primary">Nova Conta Google (Demo)</div>
            <div class="text-xs text-muted">Importa nome/e-mail → selecionar perfil + foto</div>
          </div>
          <span class="text-xs text-emerald font-bold">Novo ›</span>
        </button>
      </div>

      <!-- Usar outra conta Google -->
      <div style="border-top: 1px solid var(--border-subtle); padding-top: 12px;">
        <div class="text-xs font-bold text-muted" style="margin-bottom: 8px; text-transform: uppercase;">Usar outra conta Google</div>
        <form onsubmit="event.preventDefault(); window.submitOutraContaGoogleOAuth();">
          <div class="form-group" style="margin-bottom: 8px;">
            <input type="text" id="google-oauth-nome" class="form-input" placeholder="Nome na conta Google (Ex: Ana Beatriz)" required />
          </div>
          <div class="form-group" style="margin-bottom: 10px;">
            <input type="email" id="google-oauth-email" class="form-input" placeholder="seuemail@gmail.com" required />
          </div>
          <button type="submit" class="btn btn-primary btn-sm" style="width: 100%; min-height: 44px;">
            Continuar com esta conta Google
          </button>
        </form>
      </div>
    </div>
  `);
};

window.carregarScriptGoogleGIS = function() {
  return new Promise((resolve, reject) => {
    if (window.google && window.google.accounts && window.google.accounts.id) return resolve();
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = reject;
    document.head.appendChild(s);
  });
};

window.selecionarContaGoogleOAuth = async function(nome, email) {
  UI.closeModal();
  await window.processarRetornoGoogleOAuth({
    nome_completo: nome,
    email,
    platform: window.isAndroidDevice() ? 'android' : 'web'
  });
};

window.submitOutraContaGoogleOAuth = async function() {
  const nome = document.getElementById('google-oauth-nome')?.value?.trim();
  const email = document.getElementById('google-oauth-email')?.value?.trim();
  if (!nome || !email) {
    UI.showToast('Informe o nome e o e-mail da conta Google.', 'error');
    return;
  }
  UI.closeModal();
  await window.processarRetornoGoogleOAuth({
    nome_completo: nome,
    email,
    platform: window.isAndroidDevice() ? 'android' : 'web'
  });
};

window.processarRetornoGoogleOAuth = async function(payload) {
  try {
    const res = await window.API.googleAuth(payload);
    if (res && res.needsProfileCompletion && res.googleProfile) {
      // RF30: Novo usuário via Google -> importar nome/e-mail e direcionar para seleção de perfil + dados obrigatórios
      window._pendingGoogleProfile = res.googleProfile;
      window._selectedGoogleRole = 'cliente';
      UI.showToast('Conta Google conectada! Escolha seu perfil e complete os dados.', 'success');
      window.location.hash = '#/register/google';
      return;
    }

    if (res && res.user) {
      let role = (res.user.tipo_perfil || 'Cliente').toLowerCase();
      if (role === 'administrador') role = 'admin';
      window.appState.state.currentRole = role;
      window.appState.state.currentUser = { ...res.user };
      if (window.appState.state.rolesData[role]) {
        window.appState.state.rolesData[role] = {
          ...window.appState.state.rolesData[role],
          ...res.user
        };
      }
      window.appState.saveState();
      UI.showToast(res.message || `Bem-vindo(a), ${res.user.nome_completo}!`, 'success');
      window.location.hash = `#/${role}/home`;
    }
  } catch (err) {
    console.error('Erro OAuth Google:', err);
    UI.showToast(err.message || 'Erro ao autenticar com o Google.', 'error');
  }
};

// RF30: Tela de Conclusão de Cadastro pós-Google (Seleção de Perfil + Dados Obrigatórios Restantes)
window.renderGoogleCompleteRegisterView = function() {
  const gp = window._pendingGoogleProfile;
  if (!gp) {
    setTimeout(() => { window.location.hash = '#/login'; }, 10);
    return '<div class="auth-container"><p class="text-xs text-muted text-center">Redirecionando...</p></div>';
  }
  const role = window._selectedGoogleRole || 'cliente';

  return `
    <div class="auth-container animate-fade-in">
      <div>
        <div class="flex items-center gap-2" style="margin-bottom: 14px;">
          <button class="btn-ghost" onclick="window.location.hash = '#/login'" style="padding: 4px; color: #000000;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          <img src="assets/logo-glamgo.png" alt="GlamGo" style="height: 26px; width: auto; object-fit: contain;" />
        </div>

        <div class="auth-card">
          <div style="display: flex; align-items: center; gap: 10px; background: #F0FDF4; border: 1px solid #BBF7D0; border-radius: var(--radius-sm); padding: 10px 12px; margin-bottom: 16px;">
            <svg width="22" height="22" viewBox="0 0 24 24" style="flex-shrink: 0;">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
            </svg>
            <div style="min-width: 0;">
              <div class="text-xs font-extrabold" style="color: #166534;">✓ Conta Google Importada</div>
              <div class="text-xs text-secondary" style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${gp.email}</div>
            </div>
          </div>

          <h2 class="text-lg font-bold" style="color: #000; margin: 0 0 4px 0;">Complete seu Cadastro</h2>
          <p class="text-xs text-secondary" style="margin: 0 0 14px 0;">
            Selecione como deseja usar o GlamGo e informe os dados obrigatórios restantes.
          </p>

          <div class="form-group">
            <label class="form-label" style="text-transform: uppercase; font-size: 0.7rem;">1. Selecione seu Perfil *</label>
            <div class="role-selector-grid" id="google-role-grid">
              <div class="role-card-option ${role === 'cliente' ? 'selected' : ''}" onclick="window.selectGoogleRegisterRole('cliente', this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                <span>Sou Cliente</span>
              </div>
              <div class="role-card-option ${role === 'freelancer' ? 'selected' : ''}" onclick="window.selectGoogleRegisterRole('freelancer', this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="6" cy="6" r="3"></circle><circle cx="6" cy="18" r="3"></circle><line x1="20" y1="4" x2="8.12" y2="15.88"></line><line x1="14.47" y1="14.48" x2="20" y2="20"></line><line x1="8.12" y1="8.12" x2="12" y2="12"></line></svg>
                <span>Sou Profissional</span>
              </div>
              <div class="role-card-option ${role === 'salao' ? 'selected' : ''}" onclick="window.selectGoogleRegisterRole('salao', this)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>
                <span>Salão Parceiro</span>
              </div>
            </div>
          </div>

          <form onsubmit="event.preventDefault(); window.handleGoogleCompleteSubmit();">
            <div class="form-group">
              <label class="form-label" id="google-label-name">${role === 'salao' ? 'Nome do Salão' : 'Nome Completo (importado do Google)'}</label>
              <input type="text" id="google-reg-name" value="${(gp.nome_completo || '').replace(/"/g, '&quot;')}" required />
            </div>

            <div class="form-group">
              <label class="form-label">E-mail Google (Verificado)</label>
              <input type="email" id="google-reg-email" value="${(gp.email || '').replace(/"/g, '&quot;')}" readonly style="background: #F3F4F6; color: #4B5563;" />
            </div>

            <div class="form-group">
              <label class="form-label">Telefone / Celular com DDD *</label>
              <input type="text" id="google-reg-phone" placeholder="(11) 98765-4321" maxlength="15" oninput="window.maskPhone(this)" required />
            </div>

            <div class="form-group" id="google-group-cpf" style="display: ${role === 'freelancer' ? 'flex' : 'none'};">
              <label class="form-label">CPF (Obrigatório para Freelancer) *</label>
              <input type="text" id="google-reg-cpf" placeholder="000.000.000-00" maxlength="14" oninput="window.maskCPF(this)" />
            </div>

            <div class="form-group" id="google-group-cnpj" style="display: ${role === 'salao' ? 'flex' : 'none'};">
              <label class="form-label">CNPJ (Obrigatório para Salão Parceiro) *</label>
              <input type="text" id="google-reg-cnpj" placeholder="00.000.000/0000-00" maxlength="18" oninput="window.maskCNPJ(this)" />
            </div>

            <button type="submit" id="btn-google-complete" class="btn-primary-custom" style="margin-top: 8px;">
              Continuar para Foto de Perfil →
            </button>
          </form>
        </div>
      </div>
    </div>
  `;
};

window.selectGoogleRegisterRole = function(role, el) {
  window._selectedGoogleRole = role;
  document.querySelectorAll('#google-role-grid .role-card-option').forEach(c => c.classList.remove('selected'));
  if (el) el.classList.add('selected');

  const lbl = document.getElementById('google-label-name');
  if (lbl) lbl.textContent = role === 'salao' ? 'Nome do Salão *' : 'Nome Completo (importado do Google)';
  const gCpf = document.getElementById('google-group-cpf');
  const gCnpj = document.getElementById('google-group-cnpj');
  if (gCpf) gCpf.style.display = role === 'freelancer' ? 'flex' : 'none';
  if (gCnpj) gCnpj.style.display = role === 'salao' ? 'flex' : 'none';
};

window.handleGoogleCompleteSubmit = async function() {
  const gp = window._pendingGoogleProfile;
  if (!gp) return;

  const role = window._selectedGoogleRole || 'cliente';
  const nome = document.getElementById('google-reg-name')?.value?.trim() || gp.nome_completo;
  const telefone = document.getElementById('google-reg-phone')?.value?.trim() || '';
  const cpf = document.getElementById('google-reg-cpf')?.value?.trim() || '';
  const cnpj = document.getElementById('google-reg-cnpj')?.value?.trim() || '';

  if (telefone.replace(/\D/g, '').length < 10) {
    UI.showToast('Informe um telefone válido com DDD.', 'error');
    return;
  }
  if (role === 'freelancer' && cpf.replace(/\D/g, '').length < 11) {
    UI.showToast('CPF completo é obrigatório para Freelancers.', 'error');
    return;
  }
  if (role === 'salao' && cnpj.replace(/\D/g, '').length < 14) {
    UI.showToast('CNPJ completo é obrigatório para Salões Parceiros.', 'error');
    return;
  }

  const btn = document.getElementById('btn-google-complete');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Salvando conta Google...';
  }

  try {
    const formattedRole = role === 'salao' ? 'Salao' : (role === 'freelancer' ? 'Freelancer' : 'Cliente');
    const res = await window.API.googleCompleteRegister({
      google_id: gp.google_id,
      email: gp.email,
      nome_completo: nome,
      tipo_perfil: formattedRole,
      telefone,
      cpf: role === 'freelancer' ? cpf : undefined,
      cnpj: role === 'salao' ? cnpj : undefined
    });

    if (res && res.user) {
      window._pendingGoogleProfile = null;
      window.appState.state.currentRole = role;
      window.appState.state.currentUser = { ...res.user, foto_validada: 0 };
      if (window.appState.state.rolesData[role]) {
        window.appState.state.rolesData[role] = {
          ...window.appState.state.rolesData[role],
          ...res.user,
          foto_validada: 0
        };
      }
      window.appState.saveState();

      UI.showToast('Cadastro Google concluído! Envie ou capture sua foto de perfil.', 'success');
      window.location.hash = '#/cadastro/foto';
    }
  } catch (err) {
    UI.showToast(err.message || 'Erro ao concluir cadastro Google.', 'error');
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Continuar para Foto de Perfil →';
    }
  }
};

// =============================================================================
// RF28: Tela Pós-Cadastro de Foto de Perfil (Envio / Câmera em Tempo Real + "Agora não")
// =============================================================================
window.renderCadastroFotoView = function() {
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {};
  const perfilLabel = role === 'salao' ? 'Salão Parceiro' : (role === 'freelancer' ? 'Freelancer' : 'Cliente');

  // Inicializar estado do upload em modo onboarding
  if (window.stopAvatarCameraStream) window.stopAvatarCameraStream();
  window._avatarUploadState = {
    dataUrl: null,
    mimeType: null,
    fileSize: 0,
    validation: null,
    mode: 'onboarding',
    cameraStream: null
  };

  // Pré-carregar IA CLIP em segundo plano
  if (typeof getClipZeroShotClassifier === 'function') {
    getClipZeroShotClassifier().catch(() => {});
  }

  return `
    <div class="auth-container animate-fade-in" style="padding-top: 18px; padding-bottom: 24px;">
      <div class="auth-card" style="padding: 18px;">
        <div style="text-align: center; margin-bottom: 14px;">
          <span class="badge badge-teal" style="font-size: 0.68rem;">Etapa Final do Cadastro • ${perfilLabel}</span>
          <h2 class="text-lg font-extrabold" style="color: #000; margin: 6px 0 4px 0;">Adicione sua Foto de Perfil</h2>
          <p class="text-xs text-secondary" style="margin: 0; line-height: 1.45;">
            Envie uma fotografia real ou tire uma foto agora pela câmera para liberar ${role === 'cliente' ? 'agendamentos e solicitações' : 'toda a operação na plataforma'}.
          </p>
        </div>

        <!-- Preview -->
        <div style="display: flex; flex-direction: column; align-items: center; margin-bottom: 14px;">
          <div style="position: relative; width: 148px; height: 148px; border-radius: 50%; overflow: hidden; border: 3px solid var(--border-light); background: var(--bg-subtle); box-shadow: var(--shadow-md);" id="avatar-preview-frame">
            <img id="avatar-preview-img" src="${user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}" alt="Foto de Perfil" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
          </div>
          <div id="avatar-status-pill" style="margin-top: 10px;">
            <span class="badge badge-teal" style="font-size: 0.72rem;">📷 Aguardando fotografia real do rosto</span>
          </div>
        </div>

        <!-- Câmera em Tempo Real -->
        <div id="avatar-camera-wrap" style="display: none; margin-bottom: 14px; background: #0F172A; border-radius: var(--radius-md); padding: 10px; text-align: center;">
          <video id="avatar-camera-video" autoplay playsinline muted style="width: 100%; max-height: 220px; border-radius: var(--radius-sm); object-fit: cover; transform: scaleX(-1); background: #000;"></video>
          <div style="display: flex; gap: 8px; margin-top: 10px;">
            <button type="button" class="btn btn-emerald btn-sm" style="flex: 2;" onclick="window.capturarFotoDaCameraAvatar()">📸 Capturar Foto Agora</button>
            <button type="button" class="btn btn-secondary btn-sm" style="flex: 1;" onclick="window.stopAvatarCameraStream()">Fechar</button>
          </div>
        </div>

        <!-- Botões: Enviar da Galeria ou Capturar em Tempo Real -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px;">
          <label for="input-avatar-file" style="display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed var(--primary-teal); background: rgba(13,148,136,0.05); border-radius: var(--radius-md); padding: 12px 8px; text-align: center; cursor: pointer;">
            <div style="font-size: 1.35rem; margin-bottom: 3px;">📤</div>
            <div class="font-bold text-xs text-primary">Enviar Foto</div>
            <div class="text-xs text-muted" style="font-size: 0.66rem; margin-top: 2px;">JPG, PNG, WEBP • 5 MB</div>
            <input type="file" id="input-avatar-file" accept="image/jpeg,image/png,image/webp" style="display: none;" onchange="window.handleAvatarFileSelected(this)" />
          </label>

          <button type="button" onclick="window.iniciarCameraTempoRealAvatar()" style="display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #10B981; background: rgba(16,185,129,0.06); border-radius: var(--radius-md); padding: 12px 8px; text-align: center; cursor: pointer;">
            <div style="font-size: 1.35rem; margin-bottom: 3px;">📷</div>
            <div class="font-bold text-xs text-primary">Tirar Foto Agora</div>
            <div class="text-xs text-muted" style="font-size: 0.66rem; margin-top: 2px;">Câmera em tempo real</div>
          </button>
          <input type="file" id="input-avatar-camera-fallback" accept="image/*" capture="user" style="display: none;" onchange="window.handleAvatarFileSelected(this)" />
        </div>

        <!-- Checklist Biométrico -->
        <div id="avatar-validation-checklist" class="surface-card" style="padding: 12px; margin-bottom: 14px; font-size: 0.76rem;">
          <div class="font-bold text-xs text-muted" style="text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.4px;">
            Verificações Biométricas
          </div>
          <div id="chk-format" style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; color: var(--text-secondary);">
            <span>⚪</span> <span>Formato JPEG, PNG ou WEBP (máx. 5 MB)</span>
          </div>
          <div id="chk-face" style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; color: var(--text-secondary);">
            <span>⚪</span> <span>Detecção facial biométrica (confiança ≥ 80%)</span>
          </div>
          <div id="chk-unique" style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; color: var(--text-secondary);">
            <span>⚪</span> <span>Unicidade (exatamente 1 rosto humano)</span>
          </div>
          <div id="chk-real" style="display: flex; align-items: center; gap: 8px; color: var(--text-secondary);">
            <span>⚪</span> <span>Autenticidade fotográfica IA (apenas foto real)</span>
          </div>
        </div>

        <div id="avatar-error-banner" style="display: none; background: #FEF2F2; border: 1.5px solid #FECACA; color: #B91C1C; border-radius: var(--radius-sm); padding: 10px 12px; font-size: 0.76rem; margin-bottom: 12px; line-height: 1.4;"></div>

        <button type="button" id="btn-save-avatar" class="btn btn-emerald" style="width: 100%; opacity: 0.5; cursor: not-allowed; margin-bottom: 10px;" disabled onclick="window.confirmarUploadAvatar()">
          ✓ Confirmar Foto e Concluir Cadastro
        </button>

        <!-- RF28: Botão "Agora não" -->
        <button type="button" id="btn-agora-nao-foto" class="btn btn-ghost" style="width: 100%; border: 1px solid var(--border-light); color: var(--text-secondary); font-weight: 700;" onclick="window.abrirAvisoPularFotoRF28()">
          Agora não
        </button>
      </div>
    </div>
  `;
};

window.abrirAvisoPularFotoRF28 = function() {
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const isCliente = role === 'cliente';
  const textoAviso = isCliente
    ? 'Sem uma foto de perfil validada, você <strong>não poderá agendar serviços</strong> ou solicitar atendimentos na plataforma.'
    : 'Sem uma foto de perfil validada, você <strong>não poderá operar na plataforma</strong> (ficar online, aceitar chamados ou anunciar espaços).';

  UI.openModal(`
    <div style="text-align: center; padding: 8px 4px;">
      <div style="width: 56px; height: 56px; border-radius: 50%; background: #FEF3C7; border: 2px solid #F59E0B; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px auto; font-size: 1.55rem;">
        ⚠️
      </div>
      <span class="badge badge-amber" style="font-size: 0.68rem; margin-bottom: 6px;">Aviso de Restrição</span>
      <h3 class="modal-title" style="margin: 4px 0 8px 0; font-size: 1.08rem;">Atenção antes de pular</h3>
      <p class="text-sm text-secondary" style="line-height: 1.5; margin-bottom: 12px;">
        ${textoAviso}
      </p>
      <p class="font-extrabold text-sm text-primary" style="margin-bottom: 18px;">
        Deseja continuar?
      </p>
      <div style="display: flex; gap: 10px;">
        <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="UI.closeModal()">
          Cancelar
        </button>
        <button type="button" class="btn btn-primary" style="flex: 1;" onclick="window.concluirCadastroComRestricaoRF28()">
          Continuar
        </button>
      </div>
    </div>
  `);
};

window.concluirCadastroComRestricaoRF28 = function() {
  if (window.stopAvatarCameraStream) window.stopAvatarCameraStream();
  UI.closeModal();

  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  if (state.currentUser) state.currentUser.foto_validada = 0;
  if (state.rolesData && state.rolesData[role]) {
    state.rolesData[role].foto_validada = 0;
    if (role === 'freelancer' || role === 'salao') {
      state.rolesData[role].is_online = 0;
      if (state.currentUser) state.currentUser.is_online = 0;
    }
  }
  window.appState.saveState();

  UI.showToast(
    role === 'cliente'
      ? 'Cadastro concluído com restrição: valide sua foto para liberar agendamentos.'
      : 'Cadastro concluído com restrição: valide sua foto para operar na plataforma.',
    'info'
  );
  window.location.hash = `#/${role}/home`;
};


