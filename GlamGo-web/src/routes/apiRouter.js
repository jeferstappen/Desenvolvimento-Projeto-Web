/**
 * AGhataCris - Roteador RESTful Centralizado
 * Trata requisições HTTP para todos os endpoints da API /api/*
 */

const {
  AuthController,
  UsuarioController,
  ProfissionalController,
  EspacoController,
  AtendimentoController,
  ServicoController,
  PagamentoController,
  ReembolsoController,
  AvaliacaoController,
  SuporteController,
  AdminController
} = require('../controllers/apiControllers');

/**
 * Função auxiliar para ler o corpo da requisição em JSON
 */
function parseRequestBody(req) {
  return new Promise((resolve, reject) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'DELETE' && !req.headers['content-length']) {
      return resolve({});
    }
    const MAX_BODY_BYTES = 8 * 1024 * 1024; // 8 MB para suportar imagens base64 de até 5 MB (RNF09)
    let totalBytes = 0;
    const chunks = [];
    req.on('data', chunk => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error('PAYLOAD_TOO_LARGE');
        err.statusCode = 413;
        return reject(err);
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const body = Buffer.concat(chunks).toString('utf8');
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        resolve({});
      }
    });
  });
}

/**
 * Cria wrappers de res.json, res.status para padrão express-like
 */
function enhanceResponse(res) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=UTF-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  res.status = function(code) {
    res.statusCode = code;
    return res;
  };

  res.json = function(data) {
    res.end(JSON.stringify(data));
  };

  return res;
}

/**
 * Despachante principal de requisições /api
 */
async function handleApiRequest(req, res) {
  enhanceResponse(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }

  const parsedUrl = new URL(req.url, 'http://localhost:3000');
  const pathname = parsedUrl.pathname;
  const method = req.method.toUpperCase();

  req.query = Object.fromEntries(parsedUrl.searchParams.entries());
  try {
    req.body = await parseRequestBody(req);
  } catch (bodyErr) {
    if (bodyErr && bodyErr.statusCode === 413) {
      res.status(413).json({ success: false, error: 'Arquivo excede o tamanho máximo permitido de 5 MB.' });
      return true;
    }
    req.body = {};
  }
  req.params = {};

  try {
    // -------------------------------------------------------------
    // Health & System
    // -------------------------------------------------------------
    if (pathname === '/api/health' && method === 'GET') {
      await AdminController.health(req, res);
      return true;
    }
    if (pathname === '/api/system/time' && method === 'GET') {
      await AdminController.getSystemTime(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Auth Routes (RF01, RNF03)
    // -------------------------------------------------------------
    if (pathname === '/api/auth/register' && method === 'POST') {
      await AuthController.register(req, res);
      return true;
    }
    if (pathname === '/api/auth/login' && method === 'POST') {
      await AuthController.login(req, res);
      return true;
    }
    if (pathname === '/api/auth/me' && method === 'GET') {
      await AuthController.getMe(req, res);
      return true;
    }
    if (pathname === '/api/auth/verificar-senha' && method === 'POST') {
      await AuthController.verifyPassword(req, res);
      return true;
    }
    // RF30: Cadastro e autenticação via Google OAuth 2.0
    if (pathname === '/api/auth/google/config' && method === 'GET') {
      await AuthController.getGoogleConfig(req, res);
      return true;
    }
    if (pathname === '/api/auth/google' && method === 'POST') {
      await AuthController.googleAuth(req, res);
      return true;
    }
    if (pathname === '/api/auth/google/complete' && method === 'POST') {
      await AuthController.googleComplete(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Profissionais & Busca Espacial Radar 15km (RF03, RF04, RNF01)
    // -------------------------------------------------------------
    if (pathname === '/api/profissionais' && method === 'GET') {
      await ProfissionalController.listNearby(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Usuários & GPS (RF02)
    // -------------------------------------------------------------
    if (pathname === '/api/usuarios' && method === 'GET') {
      await UsuarioController.list(req, res);
      return true;
    }

    const userLocMatch = pathname.match(/^\/api\/usuarios\/(\d+)\/localizacao$/);
    if (userLocMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(userLocMatch[1]);
      await UsuarioController.updateLocation(req, res);
      return true;
    }

    const userOnlineMatch = pathname.match(/^\/api\/usuarios\/(\d+)\/status-online$/);
    if (userOnlineMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(userOnlineMatch[1]);
      await UsuarioController.updateOnlineStatus(req, res);
      return true;
    }

    const userSolicitarTrocaMatch = pathname.match(/^\/api\/usuarios\/(\d+)\/solicitar-troca-contato$/);
    if (userSolicitarTrocaMatch && method === 'POST') {
      req.params.id = parseInt(userSolicitarTrocaMatch[1]);
      await UsuarioController.solicitarTrocaContato(req, res);
      return true;
    }

    const userAvatarMatch = pathname.match(/^\/api\/usuarios\/(\d+)\/avatar$/);
    if (userAvatarMatch && (method === 'POST' || method === 'PUT')) {
      req.params.id = parseInt(userAvatarMatch[1]);
      await UsuarioController.uploadAvatar(req, res);
      return true;
    }

    const userConfirmarTrocaMatch = pathname.match(/^\/api\/usuarios\/(\d+)\/confirmar-troca-contato$/);
    if (userConfirmarTrocaMatch && method === 'POST') {
      req.params.id = parseInt(userConfirmarTrocaMatch[1]);
      await UsuarioController.confirmarTrocaContato(req, res);
      return true;
    }

    const userDetailMatch = pathname.match(/^\/api\/usuarios\/(\d+)$/);
    if (userDetailMatch && method === 'GET') {
      req.params.id = parseInt(userDetailMatch[1]);
      await UsuarioController.getById(req, res);
      return true;
    }
    if (userDetailMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(userDetailMatch[1]);
      await UsuarioController.update(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Espaços Ociosos em Salões (RF07, RF08, RF09)
    // -------------------------------------------------------------
    if (pathname === '/api/espacos' && method === 'GET') {
      await EspacoController.list(req, res);
      return true;
    }
    if (pathname === '/api/espacos' && method === 'POST') {
      await EspacoController.create(req, res);
      return true;
    }

    const espacoReservaMatch = pathname.match(/^\/api\/espacos\/(\d+)\/reserva$/);
    if (espacoReservaMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(espacoReservaMatch[1]);
      await EspacoController.reserve(req, res);
      return true;
    }

    const espacoStatusMatch = pathname.match(/^\/api\/espacos\/(\d+)\/status$/);
    if (espacoStatusMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(espacoStatusMatch[1]);
      await EspacoController.toggleStatus(req, res);
      return true;
    }

    const espacoDetailMatch = pathname.match(/^\/api\/espacos\/(\d+)$/);
    if (espacoDetailMatch) {
      req.params.id = parseInt(espacoDetailMatch[1]);
      if (method === 'GET') {
        await EspacoController.getById(req, res);
        return true;
      }
      if (method === 'DELETE') {
        await EspacoController.delete(req, res);
        return true;
      }
    }

    // -------------------------------------------------------------
    // Atendimentos & Split Payment (RF05, RF06, RF10)
    // -------------------------------------------------------------
    if (pathname === '/api/atendimentos' && method === 'GET') {
      await AtendimentoController.list(req, res);
      return true;
    }
    if (pathname === '/api/atendimentos' && method === 'POST') {
      await AtendimentoController.create(req, res);
      return true;
    }
    if (pathname === '/api/agendamentos/ocupados' && method === 'GET') {
      await AtendimentoController.getHorariosOcupados(req, res);
      return true;
    }

    const atendimentoStatusMatch = pathname.match(/^\/api\/atendimentos\/(\d+)\/status$/);
    if (atendimentoStatusMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(atendimentoStatusMatch[1]);
      await AtendimentoController.updateStatus(req, res);
      return true;
    }

    const atendimentoFinalizarMatch = pathname.match(/^\/api\/atendimentos\/(\d+)\/finalizar$/);
    if (atendimentoFinalizarMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(atendimentoFinalizarMatch[1]);
      await AtendimentoController.finalizar(req, res);
      return true;
    }

    const atendimentoPagarMatch = pathname.match(/^\/api\/atendimentos\/(\d+)\/pagar$/);
    if (atendimentoPagarMatch && (method === 'POST' || method === 'PUT')) {
      req.params.id = parseInt(atendimentoPagarMatch[1]);
      await AtendimentoController.pagar(req, res);
      return true;
    }

    const atendimentoDetailMatch = pathname.match(/^\/api\/atendimentos\/(\d+)$/);
    if (atendimentoDetailMatch && method === 'GET') {
      req.params.id = parseInt(atendimentoDetailMatch[1]);
      await AtendimentoController.getById(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Serviços Ofertados (Freelancer & Salão - RF02, RF13)
    // -------------------------------------------------------------
    if (pathname === '/api/servicos' && method === 'GET') {
      await ServicoController.list(req, res);
      return true;
    }
    if (pathname === '/api/servicos' && method === 'POST') {
      await ServicoController.create(req, res);
      return true;
    }

    const servicoDetailMatch = pathname.match(/^\/api\/servicos\/(\d+)$/);
    if (servicoDetailMatch) {
      req.params.id = parseInt(servicoDetailMatch[1]);
      if (method === 'PUT') {
        await ServicoController.update(req, res);
        return true;
      }
      if (method === 'DELETE') {
        await ServicoController.delete(req, res);
        return true;
      }
    }

    // -------------------------------------------------------------
    // Formas de Pagamento (Cliente, Freelancer, Salão - RF12)
    // -------------------------------------------------------------
    if (pathname === '/api/pagamentos' && method === 'GET') {
      await PagamentoController.getByUsuario(req, res);
      return true;
    }
    if (pathname === '/api/pagamentos' && method === 'POST') {
      await PagamentoController.save(req, res);
      return true;
    }

    const pagamentoDetailMatch = pathname.match(/^\/api\/pagamentos\/(\d+)$/);
    if (pagamentoDetailMatch && method === 'DELETE') {
      req.params.id = parseInt(pagamentoDetailMatch[1]);
      await PagamentoController.delete(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Reembolsos (RF04)
    // -------------------------------------------------------------
    if (pathname === '/api/reembolsos' && method === 'GET') {
      await ReembolsoController.list(req, res);
      return true;
    }
    if (pathname === '/api/reembolsos' && method === 'POST') {
      await ReembolsoController.create(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Avaliações Bidirecionais & Avaliação Cega (RF15, RF16, RF17, RF18)
    // -------------------------------------------------------------
    if (pathname === '/api/avaliacoes' && method === 'POST') {
      await AvaliacaoController.create(req, res);
      return true;
    }

    const avalUsuarioMatch = pathname.match(/^\/api\/avaliacoes\/usuario\/(\d+)$/);
    if (avalUsuarioMatch && method === 'GET') {
      req.params.id = parseInt(avalUsuarioMatch[1]);
      await AvaliacaoController.getByUsuario(req, res);
      return true;
    }

    const avalSimular24hMatch = pathname.match(/^\/api\/avaliacoes\/atendimento\/(\d+)\/simular-24h$/);
    if (avalSimular24hMatch && method === 'POST') {
      req.params.id = parseInt(avalSimular24hMatch[1]);
      await AvaliacaoController.simular24h(req, res);
      return true;
    }

    const avalAtendMatch = pathname.match(/^\/api\/avaliacoes\/atendimento\/(\d+)$/);
    if (avalAtendMatch && method === 'GET') {
      req.params.id = parseInt(avalAtendMatch[1]);
      await AvaliacaoController.getByAtendimento(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Ajuda e Suporte: FAQ Dinâmico e Chamados (RF25, RF26, RF27)
    // -------------------------------------------------------------
    if (pathname === '/api/suporte/faq' && method === 'GET') {
      await SuporteController.getFaq(req, res);
      return true;
    }
    if (pathname === '/api/suporte/tickets' && method === 'GET') {
      await SuporteController.listTickets(req, res);
      return true;
    }
    if (pathname === '/api/suporte/tickets' && method === 'POST') {
      await SuporteController.createTicket(req, res);
      return true;
    }

    const ticketMsgMatch = pathname.match(/^\/api\/suporte\/tickets\/(\d+)\/mensagens$/);
    if (ticketMsgMatch && method === 'POST') {
      req.params.id = parseInt(ticketMsgMatch[1]);
      await SuporteController.addUserMessage(req, res);
      return true;
    }

    const ticketDetailMatch = pathname.match(/^\/api\/suporte\/tickets\/(\d+)$/);
    if (ticketDetailMatch && method === 'GET') {
      req.params.id = parseInt(ticketDetailMatch[1]);
      await SuporteController.getTicketById(req, res);
      return true;
    }

    const adminTicketMatch = pathname.match(/^\/api\/admin\/suporte\/tickets\/(\d+)$/);
    if (adminTicketMatch && (method === 'PUT' || method === 'POST')) {
      req.params.id = parseInt(adminTicketMatch[1]);
      await SuporteController.adminUpdateTicket(req, res);
      return true;
    }

    // -------------------------------------------------------------
    // Admin & Métricas
    // -------------------------------------------------------------
    if (pathname === '/api/admin/metricas' && method === 'GET') {
      await AdminController.getMetricas(req, res);
      return true;
    }
    if (pathname === '/api/admin/taxa' && (method === 'PUT' || method === 'POST')) {
      await AdminController.updateTaxa(req, res);
      return true;
    }

    // Rota API não encontrada
    res.status(404).json({ success: false, error: `Endpoint da API não encontrado: ${method} ${pathname}` });
    return true;
  } catch (err) {
    res.status(500).json({ success: false, error: 'Erro interno no servidor: ' + err.message });
    return true;
  }
}

module.exports = {
  handleApiRequest
};
