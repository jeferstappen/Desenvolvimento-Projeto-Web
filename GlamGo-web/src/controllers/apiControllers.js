/**
 * AGhataCris - Controladores RESTful da API (Sprint 2)
 */

const fs = require('fs');
const path = require('path');
const UsuarioModel = require('../models/UsuarioModel');
const EspacoModel = require('../models/EspacoModel');
const AtendimentoModel = require('../models/AtendimentoModel');
const TransacaoModel = require('../models/TransacaoModel');
const AvaliacaoModel = require('../models/AvaliacaoModel');
const ReembolsoModel = require('../models/ReembolsoModel');
const SuporteModel = require('../models/SuporteModel');
const { verifyPassword } = require('../utils/crypto');
const { db } = require('../../database/db');
const config = require('../config');

// Armazenamento em memória para códigos de verificação de troca de contato (RNF01)
const pendingContactVerifications = new Map();

// Cache de sincronização de horário oficial (NTP/HTTP Time API -> fallback relógio do servidor)
const systemTimeSyncCache = {
  offsetMs: 0,
  source: 'server_clock',
  lastSyncAt: 0,
  syncing: false
};

async function syncExternalTimeOffsetIfNeeded() {
  const FIFTEEN_MIN = 15 * 60 * 1000;
  if (systemTimeSyncCache.syncing || (Date.now() - systemTimeSyncCache.lastSyncAt < FIFTEEN_MIN)) {
    return;
  }
  systemTimeSyncCache.syncing = true;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const t0 = Date.now();
    const resp = await fetch('https://worldtimeapi.org/api/timezone/America/Sao_Paulo', { signal: controller.signal });
    clearTimeout(timer);
    if (resp && resp.ok) {
      const data = await resp.json();
      const t1 = Date.now();
      const rtt = Math.max(0, t1 - t0);
      const serverMs = data.unixtime ? (data.unixtime * 1000) : (data.datetime ? Date.parse(data.datetime) : null);
      if (serverMs && !isNaN(serverMs)) {
        systemTimeSyncCache.offsetMs = (serverMs + Math.round(rtt / 2)) - t1;
        systemTimeSyncCache.source = 'worldtimeapi_ntp';
        systemTimeSyncCache.lastSyncAt = t1;
      }
    }
  } catch (e) {
    // Fallback silencioso para o relógio local do servidor (garante disponibilidade offline/sandbox)
    systemTimeSyncCache.lastSyncAt = Date.now();
  } finally {
    systemTimeSyncCache.syncing = false;
  }
}

function buildSystemTimePayload(timezone = 'America/Sao_Paulo') {
  const epochMs = Date.now() + systemTimeSyncCache.offsetMs;
  const nowDate = new Date(epochMs);

  let partsMap = {};
  try {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
    for (const p of fmt.formatToParts(nowDate)) {
      if (p.type !== 'literal') partsMap[p.type] = p.value;
    }
  } catch (e) {
    partsMap = {
      year: String(nowDate.getFullYear()),
      month: String(nowDate.getMonth() + 1).padStart(2, '0'),
      day: String(nowDate.getDate()).padStart(2, '0'),
      hour: String(nowDate.getHours()).padStart(2, '0'),
      minute: String(nowDate.getMinutes()).padStart(2, '0'),
      second: String(nowDate.getSeconds()).padStart(2, '0')
    };
  }

  const year = parseInt(partsMap.year, 10);
  const month = parseInt(partsMap.month, 10);
  const day = parseInt(partsMap.day, 10);
  const hour = partsMap.hour === '24' ? '00' : partsMap.hour;
  const minute = partsMap.minute;
  const second = partsMap.second;

  const dateIso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const dateBR = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
  const dayMonthBR = `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}`;

  // Limite máximo de agendamento: 1 mês à frente a partir da data atual
  const maxDateObj = new Date(year, month, day); // month é 1-indexed -> equivale a monthIndex + 1
  const maxYear = maxDateObj.getFullYear();
  const maxMonth = maxDateObj.getMonth() + 1;
  const maxDay = maxDateObj.getDate();
  const maxBookingDateIso = `${maxYear}-${String(maxMonth).padStart(2, '0')}-${String(maxDay).padStart(2, '0')}`;
  const maxBookingDateBR = `${String(maxDay).padStart(2, '0')}/${String(maxMonth).padStart(2, '0')}/${maxYear}`;

  const diasSemana = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const weekday = diasSemana[new Date(year, month - 1, day).getDay()];

  return {
    success: true,
    source: systemTimeSyncCache.source,
    timezone,
    epochMs,
    iso: nowDate.toISOString(),
    dateIso,
    dateBR,
    dayMonthBR,
    time: `${hour}:${minute}`,
    timeWithSeconds: `${hour}:${minute}:${second}`,
    year,
    month,
    monthIndex: month - 1,
    day,
    weekday,
    maxBookingDateIso,
    maxBookingDateBR
  };
}

// Helper RF29: Verifica se a conta possui foto de perfil biométrica validada
function hasValidatedPhoto(user) {
  if (!user) return false;
  if (user.tipo_perfil === 'Administrador') return true;
  return Number(user.foto_validada) === 1;
}

// Helper RF30: Decodifica payload de JWT ID Token do Google Identity Services (OAuth 2.0)
function decodeGoogleJwtPayload(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = Buffer.from(base64, 'base64').toString('utf8');
    return JSON.parse(json);
  } catch (e) {
    return null;
  }
}

class AuthController {
  static async register(req, res) {
    try {
      const { nome_completo, email, senha, tipo_perfil, especialidade, preco_estimado, modalidade, cpf, cnpj, telefone, latitude, longitude } = req.body;
      
      if (!nome_completo || !email || !tipo_perfil) {
        return res.status(400).json({ success: false, error: 'Campos obrigatórios ausentes (nome_completo, email, tipo_perfil).' });
      }

      const existingUser = UsuarioModel.findByEmail(email);
      if (existingUser) {
        return res.status(409).json({ success: false, error: 'Já existe um usuário cadastrado com este e-mail.' });
      }

      const newUser = UsuarioModel.create({
        nome_completo,
        email,
        senha,
        tipo_perfil,
        foto_validada: 0, // RF28/RF29: exige validação biométrica da foto de perfil
        auth_provider: 'local',
        cadastro_completo: 1,
        especialidade,
        preco_estimado,
        modalidade,
        cpf,
        cnpj,
        telefone,
        latitude,
        longitude
      });

      return res.status(201).json({
        success: true,
        requiresPhotoValidation: Number(newUser.foto_validada) !== 1,
        message: 'Usuário cadastrado com sucesso! Prossiga para o envio ou captura da sua foto de perfil.',
        user: newUser
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * RF30: Retorna configuração pública do Google OAuth 2.0 (otimizado para Android/Web)
   */
  static async getGoogleConfig(req, res) {
    return res.status(200).json({
      success: true,
      clientId: config.GOOGLE_CLIENT_ID || '',
      oauthConfigured: Boolean(config.GOOGLE_CLIENT_ID),
      androidOptimized: true,
      supportedFlows: ['google_identity_services', 'android_one_tap', 'oauth2_redirect']
    });
  }

  /**
   * RF30: Autenticação / Início de Cadastro via Google OAuth 2.0
   * Aceita ID Token JWT (credential) do Google Identity Services ou payload OAuth 2.0.
   * - Se usuário já existir: autentica e retorna sessão.
   * - Se for novo: importa automaticamente nome e e-mail e direciona para seleção de perfil e dados restantes.
   */
  static async googleAuth(req, res) {
    try {
      const { credential, google_id, email, nome_completo, picture, platform } = req.body;
      let gSub = google_id || null;
      let gEmail = email || null;
      let gName = nome_completo || null;
      let gPicture = picture || null;

      if (credential) {
        const claims = decodeGoogleJwtPayload(credential);
        if (!claims || !claims.email) {
          return res.status(400).json({ success: false, error: 'Token Google OAuth 2.0 inválido.' });
        }
        gSub = claims.sub || gSub;
        gEmail = claims.email;
        gName = claims.name || claims.given_name || gName || claims.email.split('@')[0];
        gPicture = claims.picture || gPicture;
      }

      if (!gEmail || !String(gEmail).includes('@')) {
        return res.status(400).json({ success: false, error: 'Conta Google sem endereço de e-mail válido.' });
      }

      const normalizedEmail = String(gEmail).toLowerCase().trim();
      const finalGoogleId = gSub ? String(gSub).trim() : `google_${Buffer.from(normalizedEmail).toString('hex').slice(0, 20)}`;
      const finalName = (gName && String(gName).trim()) || normalizedEmail.split('@')[0];

      // 1. Verificar se já existe usuário cadastrado por google_id ou e-mail
      let existing = UsuarioModel.findByGoogleId(finalGoogleId) || UsuarioModel.findByEmail(normalizedEmail);

      if (existing) {
        if (!existing.google_id) {
          existing = UsuarioModel.linkGoogleAccount(existing.id_usuario, finalGoogleId);
        }
        const cleanUser = { ...existing };
        delete cleanUser.senha_hash;
        return res.status(200).json({
          success: true,
          isNewUser: false,
          needsProfileCompletion: Number(cleanUser.cadastro_completo) === 0,
          requiresPhotoValidation: !hasValidatedPhoto(cleanUser),
          message: `Autenticado com Google! Bem-vindo(a), ${cleanUser.nome_completo}.`,
          user: cleanUser
        });
      }

      // 2. Novo usuário via Google -> importar nome/e-mail e direcionar para seleção de perfil + dados obrigatórios (RF30)
      return res.status(200).json({
        success: true,
        isNewUser: true,
        needsProfileCompletion: true,
        message: 'Conta Google verificada! Selecione seu perfil e preencha os dados obrigatórios restantes.',
        googleProfile: {
          google_id: finalGoogleId,
          email: normalizedEmail,
          nome_completo: finalName,
          picture: gPicture || null,
          platform: platform || 'web'
        }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * RF30: Conclusão do cadastro Google com perfil selecionado e dados obrigatórios restantes
   * (telefone para todos, CPF para Freelancer, CNPJ para Salão Parceiro) -> encaminha para RF28 (foto de perfil)
   */
  static async googleComplete(req, res) {
    try {
      const { google_id, email, nome_completo, tipo_perfil, telefone, cpf, cnpj, especialidade, modalidade, latitude, longitude } = req.body;
      if (!email || !nome_completo || !tipo_perfil) {
        return res.status(400).json({ success: false, error: 'Nome, e-mail e perfil são obrigatórios para concluir o cadastro Google.' });
      }

      const normalizedEmail = String(email).toLowerCase().trim();
      const existing = UsuarioModel.findByEmail(normalizedEmail);
      if (existing) {
        return res.status(409).json({ success: false, error: 'Já existe uma conta cadastrada com este e-mail Google.' });
      }

      const perfilLow = String(tipo_perfil).toLowerCase();
      const phoneDigits = String(telefone || '').replace(/\D/g, '');
      const cpfDigits = String(cpf || '').replace(/\D/g, '');
      const cnpjDigits = String(cnpj || '').replace(/\D/g, '');

      if (phoneDigits.length < 10) {
        return res.status(400).json({ success: false, error: 'Informe um número de telefone válido com DDD para concluir o cadastro.' });
      }
      if (perfilLow === 'freelancer' && cpfDigits.length < 11) {
        return res.status(400).json({ success: false, error: 'CPF válido é obrigatório para o perfil Freelancer.' });
      }
      if ((perfilLow === 'salao' || perfilLow === 'salão') && cnpjDigits.length < 14) {
        return res.status(400).json({ success: false, error: 'CNPJ válido é obrigatório para o perfil Salão Parceiro.' });
      }

      const finalGoogleId = google_id || `google_${Buffer.from(normalizedEmail).toString('hex').slice(0, 20)}`;
      const randomPwd = `GAuth_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

      const newUser = UsuarioModel.create({
        nome_completo: String(nome_completo).trim(),
        email: normalizedEmail,
        senha: randomPwd,
        tipo_perfil: perfilLow === 'salao' || perfilLow === 'salão' ? 'Salao' : (perfilLow === 'freelancer' ? 'Freelancer' : 'Cliente'),
        foto_validada: 0, // RF28/RF29: exige foto de perfil validada
        google_id: finalGoogleId,
        auth_provider: 'google',
        cadastro_completo: 1,
        telefone: String(telefone).trim(),
        cpf: perfilLow === 'freelancer' ? String(cpf).trim() : null,
        cnpj: (perfilLow === 'salao' || perfilLow === 'salão') ? String(cnpj).trim() : null,
        especialidade: especialidade || null,
        modalidade: modalidade || 'Ambos',
        latitude: latitude || -23.561684,
        longitude: longitude || -46.655981
      });

      return res.status(201).json({
        success: true,
        requiresPhotoValidation: true,
        message: 'Dados obrigatórios salvos via Google! Agora envie ou capture sua foto de perfil.',
        user: newUser
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async login(req, res) {
    try {
      const { email, senha } = req.body;
      if (!email) {
        return res.status(400).json({ success: false, error: 'E-mail é obrigatório para autenticação.' });
      }

      const user = UsuarioModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ success: false, error: 'Credenciais inválidas ou usuário não encontrado.' });
      }

      // Se senha for fornecida, validar hash; em modo mock/demo aceita se passar validação
      if (senha && senha !== '••••••••' && user.senha_hash) {
        const isValid = verifyPassword(senha, user.senha_hash);
        if (!isValid) {
          return res.status(401).json({ success: false, error: 'Senha incorreta.' });
        }
      }

      const cleanUser = { ...user };
      delete cleanUser.senha_hash;

      return res.status(200).json({
        success: true,
        message: 'Login autenticado com sucesso!',
        user: cleanUser
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getMe(req, res) {
    try {
      const id = req.query.id_usuario || 1;
      const user = UsuarioModel.findById(id);
      if (!user) return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      return res.status(200).json({ success: true, user });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async verifyPassword(req, res) {
    try {
      const { email, id_usuario, senha } = req.body;
      if (!senha) {
        return res.status(400).json({ success: false, error: 'Senha é obrigatória para verificação.' });
      }

      let user = null;
      if (id_usuario) {
        user = UsuarioModel.findByIdWithPassword(id_usuario);
      }
      if (!user && email) {
        user = UsuarioModel.findByEmail(email);
      }

      if (!user) {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }

      const isValid = verifyPassword(senha, user.senha_hash);
      if (!isValid) {
        return res.status(400).json({ success: false, error: 'Senha incorreta. Verifique e tente novamente.' });
      }

      return res.status(200).json({
        success: true,
        message: 'Senha autenticada com sucesso.'
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class UsuarioController {
  static async list(req, res) {
    try {
      const { tipo_perfil, busca, is_online } = req.query;
      const users = UsuarioModel.findAll({ tipo_perfil, busca, is_online });
      return res.status(200).json({ success: true, count: users.length, users });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getById(req, res) {
    try {
      const user = UsuarioModel.findById(req.params.id);
      if (!user) return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      return res.status(200).json({ success: true, user });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async updateLocation(req, res) {
    try {
      const { latitude, longitude } = req.body;
      if (latitude === undefined || longitude === undefined) {
        return res.status(400).json({ success: false, error: 'Latitude e longitude são obrigatórias.' });
      }

      const updated = UsuarioModel.updateLocation(req.params.id, latitude, longitude);
      return res.status(200).json({
        success: true,
        message: 'Geolocalização atualizada com sucesso no banco de dados.',
        user: updated
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async updateOnlineStatus(req, res) {
    try {
      const { is_online } = req.body;
      const user = UsuarioModel.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }

      // RF29: Bloquear ficar online se Freelancer/Salão não possuir foto de perfil validada
      if (Boolean(is_online) && (user.tipo_perfil === 'Freelancer' || user.tipo_perfil === 'Salao') && !hasValidatedPhoto(user)) {
        return res.status(403).json({
          success: false,
          code: 'PHOTO_VALIDATION_REQUIRED',
          error: 'Ação bloqueada: envie e valide sua foto de perfil antes de ficar online e operar na plataforma.'
        });
      }

      const updated = UsuarioModel.updateOnlineStatus(req.params.id, is_online);
      return res.status(200).json({ success: true, user: updated });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async update(req, res) {
    try {
      const { nome_completo, email, telefone, especialidade, preco_estimado, modalidade } = req.body;
      const updated = UsuarioModel.updateProfile(req.params.id, { nome_completo, email, telefone, especialidade, preco_estimado, modalidade });
      if (!updated) return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      return res.status(200).json({
        success: true,
        message: 'Dados cadastrais atualizados com sucesso!',
        user: updated
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * RNF01: Solicitar troca segura de Telefone (via E-mail) ou de E-mail (via WhatsApp/SMS)
   * Disponível para todos os perfis.
   */
  static async solicitarTrocaContato(req, res) {
    try {
      const idUsuario = parseInt(req.params.id, 10);
      const { tipo_alteracao, novo_valor, canal } = req.body;
      const user = UsuarioModel.findById(idUsuario);
      if (!user) return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });

      if (!['telefone', 'email'].includes(tipo_alteracao) || !novo_valor) {
        return res.status(400).json({ success: false, error: 'tipo_alteracao (telefone ou email) e novo_valor são obrigatórios.' });
      }

      const canalEfetivo = tipo_alteracao === 'telefone'
        ? 'email'
        : (canal === 'sms' ? 'sms' : 'whatsapp');

      const codigo = String(Math.floor(100000 + Math.random() * 900000));
      pendingContactVerifications.set(`${idUsuario}:${tipo_alteracao}`, {
        codigo,
        novo_valor: novo_valor.trim(),
        canal: canalEfetivo,
        expiresAt: Date.now() + 15 * 60 * 1000
      });

      const destinoNotificacao = tipo_alteracao === 'telefone'
        ? (user.email || 'seu e-mail cadastrado')
        : (user.telefone || 'seu número de celular cadastrado');

      return res.status(200).json({
        success: true,
        canal: canalEfetivo,
        destino: destinoNotificacao,
        codigo_simulacao: codigo,
        message: tipo_alteracao === 'telefone'
          ? `Código de confirmação enviado para o e-mail ${destinoNotificacao}.`
          : `Código de confirmação enviado via ${canalEfetivo.toUpperCase()} para ${destinoNotificacao}.`
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async confirmarTrocaContato(req, res) {
    try {
      const idUsuario = parseInt(req.params.id, 10);
      const { tipo_alteracao, codigo, novo_valor } = req.body;
      const key = `${idUsuario}:${tipo_alteracao}`;
      const pending = pendingContactVerifications.get(key);

      if (!pending || Date.now() > pending.expiresAt) {
        return res.status(400).json({ success: false, error: 'Código expirado ou não solicitado. Solicite um novo código.' });
      }
      if (String(codigo).trim() !== pending.codigo) {
        return res.status(400).json({ success: false, error: 'Código de verificação incorreto.' });
      }

      const valorFinal = novo_valor ? novo_valor.trim() : pending.novo_valor;
      const updated = UsuarioModel.updateProfile(
        idUsuario,
        tipo_alteracao === 'telefone' ? { telefone: valorFinal } : { email: valorFinal }
      );
      pendingContactVerifications.delete(key);

      return res.status(200).json({
        success: true,
        message: tipo_alteracao === 'telefone'
          ? 'Telefone atualizado com sucesso após confirmação por e-mail!'
          : 'E-mail atualizado com sucesso após confirmação via WhatsApp/SMS!',
        user: updated
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  /**
   * RF24 & RNF09: Upload Seguro de Foto de Perfil com Validação de Formato, Tamanho (<= 5 MB),
   * Magic Bytes e Pré-Validação Biométrica Facial (confidence >= 80%, rosto único humano).
   */
  static async uploadAvatar(req, res) {
    try {
      const idUsuario = parseInt(req.params.id, 10);
      const user = UsuarioModel.findById(idUsuario);
      if (!user) {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }

      const { imageData, mimeType, biometricValidation } = req.body;
      if (!imageData || typeof imageData !== 'string') {
        return res.status(400).json({ success: false, error: 'Imagem (imageData) é obrigatória.' });
      }

      // 1. Validar pré-validação biométrica facial do cliente (RF24, RNF09)
      if (!biometricValidation || !biometricValidation.passed) {
        return res.status(422).json({
          success: false,
          error: 'A imagem precisa passar pela validação facial biométrica antes do envio.'
        });
      }
      if (biometricValidation.faceCount !== 1) {
        return res.status(422).json({
          success: false,
          error: 'A foto de perfil deve conter exatamente 1 rosto humano (fotos em grupo ou sem rosto são recusadas).'
        });
      }
      if (parseFloat(biometricValidation.confidence || 0) < 0.80) {
        return res.status(422).json({
          success: false,
          error: 'Índice de confiança facial abaixo de 80%. Envie uma foto nítida de um rosto humano real.'
        });
      }
      if (biometricValidation.realPhotoCheck === false || parseFloat(biometricValidation.syntheticScore || 0) >= 3) {
        return res.status(422).json({
          success: false,
          error: 'Imagem recusada: anime, desenho, ilustração ou avatar 3D detectado. Envie apenas uma fotografia real.'
        });
      }

      // 2. Extrair MIME type e conteúdo Base64
      let detectedMime = mimeType || '';
      let base64Payload = imageData;
      const dataUrlMatch = imageData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (dataUrlMatch) {
        detectedMime = dataUrlMatch[1].toLowerCase();
        base64Payload = dataUrlMatch[2];
      }

      const allowedMimes = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp'
      };
      if (!allowedMimes[detectedMime]) {
        return res.status(400).json({
          success: false,
          error: 'Formato não permitido. Aceitamos apenas JPEG, PNG e WEBP.'
        });
      }

      const buffer = Buffer.from(base64Payload, 'base64');
      const MAX_BYTES = 5 * 1024 * 1024; // 5 MB (RNF09)
      if (!buffer || buffer.length === 0) {
        return res.status(400).json({ success: false, error: 'Arquivo de imagem vazio ou corrompido.' });
      }
      if (buffer.length > MAX_BYTES) {
        return res.status(413).json({
          success: false,
          error: 'Imagem excede o limite máximo permitido de 5 MB.'
        });
      }

      // 3. Validar Magic Bytes reais do arquivo binário (segurança RNF09)
      const isJpeg = buffer.length >= 3 && buffer[0] === 0xFF && buffer[1] === 0xD8 && buffer[2] === 0xFF;
      const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4E && buffer[3] === 0x47;
      const isWebp = buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      const magicValid =
        (detectedMime === 'image/jpeg' && isJpeg) ||
        (detectedMime === 'image/png' && isPng) ||
        (detectedMime === 'image/webp' && isWebp);

      if (!magicValid) {
        return res.status(400).json({
          success: false,
          error: 'Assinatura binária da imagem inválida ou incompatível com o formato declarado (JPEG/PNG/WEBP).'
        });
      }

      // 4. Armazenar imagem de forma segura no servidor e atualizar coluna avatar
      const uploadsDir = path.join(__dirname, '../../uploads/avatars');
      fs.mkdirSync(uploadsDir, { recursive: true });

      const ext = allowedMimes[detectedMime];
      const fileName = `avatar_user_${idUsuario}_${Date.now()}.${ext}`;
      const filePath = path.join(uploadsDir, fileName);
      fs.writeFileSync(filePath, buffer);

      const publicUrl = `/uploads/avatars/${fileName}`;
      const updatedUser = UsuarioModel.updateAvatar(idUsuario, publicUrl);

      return res.status(200).json({
        success: true,
        message: 'Foto de perfil validada e atualizada com sucesso!',
        avatar: publicUrl,
        size_bytes: buffer.length,
        confidence: biometricValidation.confidence,
        user: updatedUser
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class ProfissionalController {
  static async listNearby(req, res) {
    try {
      const {
        latitude = -23.561684,
        longitude = -46.655981,
        raio = config.DEFAULT_RADIUS_KM,
        modalidade = 'todos',
        busca = ''
      } = req.query;

      const profissionais = UsuarioModel.findNearbyProfessionals({
        latitude,
        longitude,
        radiusKm: raio,
        modalidade,
        busca
      });

      return res.status(200).json({
        success: true,
        count: profissionais.length,
        raio_max_km: parseFloat(raio),
        profissionais
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class EspacoController {
  static async list(req, res) {
    try {
      const { id_salao, status, latitude, longitude } = req.query;
      const espacos = EspacoModel.findAll({ id_salao, status, latitude, longitude });
      return res.status(200).json({ success: true, count: espacos.length, espacos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getById(req, res) {
    try {
      const espaco = EspacoModel.findById(req.params.id);
      if (!espaco) return res.status(404).json({ success: false, error: 'Espaço não encontrado.' });
      return res.status(200).json({ success: true, espaco });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async create(req, res) {
    try {
      const { id_salao, tipo_espaco, preco_hora, preco_hora_sem_produtos, preco_hora_com_produtos, foto } = req.body;
      const precoBase = preco_hora_sem_produtos !== undefined && preco_hora_sem_produtos !== ''
        ? preco_hora_sem_produtos
        : preco_hora;

      if (!id_salao || !tipo_espaco || !precoBase) {
        return res.status(400).json({ success: false, error: 'id_salao, tipo_espaco e preco_hora_sem_produtos (tarifa base) são obrigatórios.' });
      }

      // RF29: Bloquear anúncio de espaços enquanto Salão Parceiro não possuir foto de perfil validada
      const salao = UsuarioModel.findById(id_salao);
      if (salao && !hasValidatedPhoto(salao)) {
        return res.status(403).json({
          success: false,
          code: 'PHOTO_VALIDATION_REQUIRED',
          error: 'Ação bloqueada: valide a foto de perfil da sua conta antes de anunciar espaços na plataforma.'
        });
      }

      const novoEspaco = EspacoModel.create({
        id_salao,
        tipo_espaco,
        preco_hora: precoBase,
        preco_hora_sem_produtos: precoBase,
        preco_hora_com_produtos,
        foto
      });
      return res.status(201).json({
        success: true,
        message: 'Espaço ocioso cadastrado e anunciado com sucesso!',
        espaco: novoEspaco
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  static async reserve(req, res) {
    try {
      const { id_freelancer, duracao_horas, servico_selecionado, preco_hora_override, taxa_produtos_fixo, modalidade_espaco, modalidade_reserva } = req.body;
      if (!id_freelancer) {
        return res.status(400).json({ success: false, error: 'id_freelancer é obrigatório para reserva.' });
      }

      // RF29: Bloquear reserva de espaço por Freelancer sem foto de perfil validada
      const freelancer = UsuarioModel.findById(id_freelancer);
      if (freelancer && !hasValidatedPhoto(freelancer)) {
        return res.status(403).json({
          success: false,
          code: 'PHOTO_VALIDATION_REQUIRED',
          error: 'Ação bloqueada: envie e valide sua foto de perfil antes de reservar espaços na plataforma.'
        });
      }

      const reservado = EspacoModel.reserve(req.params.id, id_freelancer, {
        duracao_horas,
        servico_selecionado,
        preco_hora_override,
        taxa_produtos_fixo,
        modalidade_espaco: modalidade_espaco || modalidade_reserva || 'sem_produtos'
      });
      return res.status(200).json({
        success: true,
        message: `Espaço reservado por ${reservado.duracao_horas || 1}h (${reservado.modalidade_reserva === 'com_produtos' ? 'Com Produtos Inclusos' : 'Apenas Espaço'})! Cronômetro de 30 minutos ativado.`,
        espaco: reservado
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  static async toggleStatus(req, res) {
    try {
      const espaco = EspacoModel.toggleStatus(req.params.id);
      return res.status(200).json({ success: true, espaco });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async delete(req, res) {
    try {
      EspacoModel.delete(req.params.id);
      return res.status(200).json({ success: true, message: 'Espaço removido com sucesso.' });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class AtendimentoController {
  static async list(req, res) {
    try {
      const { id_cliente, id_freelancer, status } = req.query;
      const atendimentos = AtendimentoModel.findAll({ id_cliente, id_freelancer, status });
      return res.status(200).json({ success: true, count: atendimentos.length, atendimentos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getById(req, res) {
    try {
      const atendimento = AtendimentoModel.findById(req.params.id);
      if (!atendimento) return res.status(404).json({ success: false, error: 'Atendimento não encontrado.' });
      return res.status(200).json({ success: true, atendimento });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async create(req, res) {
    try {
      const {
        id_cliente,
        id_freelancer,
        id_espaco,
        id_salao,
        servico,
        tipo,
        modalidade_espaco,
        valor_total,
        taxa_salao,
        distancia_km,
        previsao_chegada,
        data_agendamento,
        hora_agendamento,
        duracao_minutos,
        servicos_adicionais_json
      } = req.body;
      
      if (!id_cliente || !id_freelancer || !servico || !valor_total) {
        return res.status(400).json({ success: false, error: 'id_cliente, id_freelancer, servico e valor_total são obrigatórios.' });
      }

      // RF29: Bloquear agendamento e solicitação de atendimento para Cliente sem foto de perfil validada
      const cliente = UsuarioModel.findById(id_cliente);
      if (cliente && !hasValidatedPhoto(cliente)) {
        return res.status(403).json({
          success: false,
          code: 'PHOTO_VALIDATION_REQUIRED',
          error: 'Ação bloqueada: envie e valide sua foto de perfil antes de agendar ou solicitar atendimentos.'
        });
      }

      const novoAtendimento = AtendimentoModel.create({
        id_cliente,
        id_freelancer,
        id_espaco,
        id_salao,
        servico,
        tipo,
        modalidade_espaco,
        status: req.body.status || 'Pendente',
        valor_total,
        taxa_salao,
        distancia_km,
        previsao_chegada,
        data_agendamento,
        hora_agendamento,
        duracao_minutos,
        servicos_adicionais_json
      });

      return res.status(201).json({
        success: true,
        message: 'Solicitação de agendamento/atendimento criada com sucesso!',
        atendimento: novoAtendimento
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getHorariosOcupados(req, res) {
    try {
      const { id_freelancer, data } = req.query;
      if (!id_freelancer || !data) {
        return res.status(400).json({ success: false, error: 'id_freelancer e data são obrigatórios.' });
      }
      const ocupados = AtendimentoModel.getHorariosOcupados(parseInt(id_freelancer), data);
      return res.status(200).json({ success: true, count: ocupados.length, ocupados });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async updateStatus(req, res) {
    try {
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ success: false, error: 'Novo status é obrigatório.' });
      }

      // RF29: Bloquear aceite de chamados por Freelancer sem foto de perfil validada
      if (status === 'Em Andamento') {
        const atual = AtendimentoModel.findById(req.params.id);
        if (atual && atual.id_freelancer) {
          const freelancer = UsuarioModel.findById(atual.id_freelancer);
          if (freelancer && !hasValidatedPhoto(freelancer)) {
            return res.status(403).json({
              success: false,
              code: 'PHOTO_VALIDATION_REQUIRED',
              error: 'Ação bloqueada: envie e valide sua foto de perfil antes de aceitar chamados na plataforma.'
            });
          }
        }
      }

      const updated = AtendimentoModel.updateStatus(req.params.id, status);
      return res.status(200).json({
        success: true,
        message: `Status do atendimento alterado para ${status}.`,
        atendimento: updated
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  /**
   * RF03 & RF13: Finalizar serviço adicionando serviços adicionais e insumos específicos do salão
   */
  static async finalizar(req, res) {
    try {
      const { servicos_adicionais = [], insumos_salao = [] } = req.body;
      const updated = AtendimentoModel.finalizarComAdicionais(req.params.id, { servicos_adicionais, insumos_salao });
      return res.status(200).json({
        success: true,
        message: 'Atendimento finalizado! Split Payment atualizado e opções de pagamento liberadas para a cliente.',
        atendimento: updated
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  /**
   * RF05: Cliente efetua pagamento pós-atendimento com as 5 modalidades
   */
  static async pagar(req, res) {
    try {
      const { metodo_pagamento } = req.body;
      if (!metodo_pagamento) {
        return res.status(400).json({ success: false, error: 'metodo_pagamento é obrigatório.' });
      }
      const resultado = AtendimentoModel.registrarPagamento(req.params.id, { metodo_pagamento });
      return res.status(200).json({
        success: true,
        message: 'Pagamento confirmado com sucesso!',
        ...resultado
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
}

class AdminController {
  static async getMetricas(req, res) {
    try {
      const transacaoStats = TransacaoModel.getTotalStats();
      const totalUsuarios = db.queryOne('SELECT COUNT(*) AS count FROM usuario').count;
      const totalProfissionaisOnline = db.queryOne("SELECT COUNT(*) AS count FROM usuario WHERE tipo_perfil = 'Freelancer' AND is_online = 1").count;
      const totalSaloes = db.queryOne("SELECT COUNT(*) AS count FROM usuario WHERE tipo_perfil = 'Salao'").count;
      const totalEspacosAtivos = db.queryOne("SELECT COUNT(*) AS count FROM espaco WHERE status = 'Disponível'").count;
      
      const configTaxa = db.queryOne("SELECT valor FROM configuracao_plataforma WHERE chave = 'taxa_plataforma_percentual'");

      return res.status(200).json({
        success: true,
        metricas: {
          volumeTransacionado: transacaoStats.total_transacionado,
          taxaRetencaoPlataforma: parseFloat(configTaxa?.valor || 10.0),
          totalComissaoPlataforma: transacaoStats.total_comissao_plataforma,
          totalRepassesFreelancers: transacaoStats.total_repasses_freelancers,
          totalRepassesSaloes: transacaoStats.total_repasses_salao,
          profissionaisOnline: totalProfissionaisOnline,
          saloesParceiros: totalSaloes,
          espacosAtivos: totalEspacosAtivos,
          totalUsuarios
        }
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async updateTaxa(req, res) {
    try {
      const { taxa } = req.body;
      if (taxa === undefined) {
        return res.status(400).json({ success: false, error: 'Taxa é obrigatória.' });
      }

      db.run("UPDATE configuracao_plataforma SET valor = ? WHERE chave = 'taxa_plataforma_percentual'", [String(taxa)]);
      return res.status(200).json({
        success: true,
        message: `Taxa da plataforma atualizada para ${taxa}%.`,
        taxa: parseFloat(taxa)
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async health(req, res) {
    try {
      const userCount = db.queryOne('SELECT COUNT(*) AS count FROM usuario').count;
      const espacoCount = db.queryOne('SELECT COUNT(*) AS count FROM espaco').count;
      const atendimentoCount = db.queryOne('SELECT COUNT(*) AS count FROM atendimento').count;
      
      return res.status(200).json({
        status: 'online',
        database: 'connected (relational SQLite/MySQL compatible)',
        timestamp: new Date().toISOString(),
        systemTime: buildSystemTimePayload('America/Sao_Paulo'),
        entities: {
          usuarios: userCount,
          espacos: espacoCount,
          atendimentos: atendimentoCount
        }
      });
    } catch (err) {
      return res.status(500).json({ status: 'error', error: err.message });
    }
  }

  static async getSystemTime(req, res) {
    try {
      const tz = (req.query && req.query.timezone) || 'America/Sao_Paulo';
      if (!req.query || req.query.noExternal !== '1') {
        syncExternalTimeOffsetIfNeeded().catch(() => {});
      }
      return res.status(200).json(buildSystemTimePayload(tz));
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class ServicoController {
  static async list(req, res) {
    try {
      const { id_usuario } = req.query;
      const ServicoModel = require('../models/ServicoModel');
      const servicos = id_usuario
        ? ServicoModel.findByUsuario(parseInt(id_usuario))
        : ServicoModel.findAll();
      return res.status(200).json({ success: true, count: servicos.length, servicos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async create(req, res) {
    try {
      const { id_usuario, nome, descricao, preco, preco_produtos_fixo, duracao_minutos, tipo_cobranca, senha } = req.body;
      if (!id_usuario || !nome || preco === undefined) {
        return res.status(400).json({ success: false, error: 'Campos obrigatórios: id_usuario, nome e preco.' });
      }

      // RF13: Confirmação de senha obrigatória para cadastrar serviço
      if (!senha) {
        return res.status(400).json({ success: false, error: 'Confirmação de senha é obrigatória para salvar alterações nos serviços.' });
      }

      const user = UsuarioModel.findByIdWithPassword(id_usuario);
      if (!user) {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }

      const isPasswordValid = verifyPassword(senha, user.senha_hash);
      if (!isPasswordValid) {
        return res.status(401).json({ success: false, error: 'Senha incorreta. A alteração não foi salva.' });
      }

      const ServicoModel = require('../models/ServicoModel');
      const cobranca = user.tipo_perfil === 'Salao' ? 'por_hora' : (tipo_cobranca || 'fixo');
      const novoServico = ServicoModel.create({
        id_usuario,
        nome,
        descricao,
        preco,
        preco_produtos_fixo: req.body.preco_produtos_fixo,
        duracao_minutos: cobranca === 'por_hora' ? 60 : (duracao_minutos || 60),
        tipo_cobranca: cobranca
      });

      return res.status(201).json({
        success: true,
        message: 'Serviço cadastrado com sucesso!',
        servico: novoServico
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async update(req, res) {
    try {
      const id = parseInt(req.params.id, 10);
      const { id_usuario, nome, descricao, preco, preco_produtos_fixo, duracao_minutos, tipo_cobranca, senha } = req.body;

      // RF13: Confirmação de senha obrigatória para editar serviço
      if (!senha) {
        return res.status(400).json({ success: false, error: 'Confirmação de senha é obrigatória para editar serviços.' });
      }

      const ServicoModel = require('../models/ServicoModel');
      const existente = ServicoModel.findById(id);
      if (!existente) {
        return res.status(404).json({ success: false, error: 'Serviço não encontrado.' });
      }

      const ownerId = id_usuario || existente.id_usuario;
      const user = UsuarioModel.findByIdWithPassword(ownerId);
      if (!user) {
        return res.status(404).json({ success: false, error: 'Usuário não encontrado.' });
      }

      if (!verifyPassword(senha, user.senha_hash)) {
        return res.status(401).json({ success: false, error: 'Senha incorreta. A edição não foi salva.' });
      }

      const atualizado = ServicoModel.update(id, {
        id_usuario: ownerId,
        nome,
        descricao,
        preco,
        preco_produtos_fixo,
        duracao_minutos,
        tipo_cobranca: user.tipo_perfil === 'Salao' ? 'por_hora' : tipo_cobranca
      });

      return res.status(200).json({
        success: true,
        message: 'Serviço atualizado com sucesso!',
        servico: atualizado
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  static async delete(req, res) {
    try {
      const id = req.params.id;
      const { id_usuario, senha } = req.body;

      // RF13: Validar senha na exclusão quando fornecida
      if (senha !== undefined) {
        const ownerId = id_usuario || require('../models/ServicoModel').findById(id)?.id_usuario;
        const user = ownerId ? UsuarioModel.findByIdWithPassword(ownerId) : null;
        if (!user || !verifyPassword(senha, user.senha_hash)) {
          return res.status(401).json({ success: false, error: 'Senha incorreta. Não foi possível excluir o serviço.' });
        }
      }

      const ServicoModel = require('../models/ServicoModel');
      ServicoModel.delete(id, id_usuario);
      return res.status(200).json({ success: true, message: 'Serviço removido com sucesso.' });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class PagamentoController {
  static async getByUsuario(req, res) {
    try {
      const id_usuario = req.query.id_usuario || (req.params && req.params.id);
      if (!id_usuario) {
        return res.status(400).json({ success: false, error: 'id_usuario é obrigatório.' });
      }
      const PagamentoModel = require('../models/PagamentoModel');
      const pagamentos = PagamentoModel.findByUsuario(parseInt(id_usuario));
      return res.status(200).json({ success: true, count: pagamentos.length, pagamentos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async save(req, res) {
    try {
      const { id_usuario, tipo, dados } = req.body;
      if (!id_usuario || !tipo || !dados) {
        return res.status(400).json({ success: false, error: 'id_usuario, tipo e dados são obrigatórios.' });
      }

      // RF12: Regras estritas por perfil
      const user = UsuarioModel.findById(id_usuario);
      if (user) {
        if (user.tipo_perfil === 'Salao' && tipo !== 'conta_corrente') {
          return res.status(400).json({
            success: false,
            error: 'Conforme a Lei do Salão Parceiro, salões parceiros só podem receber repasses via Conta Corrente bancária vinculada ao CNPJ.'
          });
        }
        if (user.tipo_perfil === 'Freelancer' && !['pix', 'conta_corrente'].includes(tipo)) {
          return res.status(400).json({
            success: false,
            error: 'Profissionais Freelancers podem cadastrar apenas Chave PIX ou Conta Corrente para recebimento.'
          });
        }
        if (user.tipo_perfil === 'Cliente' && !['cartao_credito', 'cartao_debito'].includes(tipo)) {
          return res.status(400).json({
            success: false,
            error: 'Clientes podem gerenciar Cartão de Crédito ou Cartão de Débito nas formas de pagamento salvas.'
          });
        }
      }

      const PagamentoModel = require('../models/PagamentoModel');
      const saved = PagamentoModel.save({
        id_usuario,
        tipo,
        dados_json: dados,
        is_preferencial: 1
      });

      return res.status(200).json({
        success: true,
        message: 'Forma de pagamento salva com sucesso!',
        pagamento: saved
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async delete(req, res) {
    try {
      const PagamentoModel = require('../models/PagamentoModel');
      PagamentoModel.delete(req.params.id, req.body?.id_usuario);
      return res.status(200).json({ success: true, message: 'Forma de pagamento removida com sucesso.' });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class ReembolsoController {
  static async list(req, res) {
    try {
      const { id_cliente } = req.query;
      if (!id_cliente) {
        return res.status(400).json({ success: false, error: 'id_cliente é obrigatório.' });
      }
      const reembolsos = ReembolsoModel.findByCliente(parseInt(id_cliente, 10));
      return res.status(200).json({ success: true, count: reembolsos.length, reembolsos });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async create(req, res) {
    try {
      const { id_atendimento, id_cliente, valor, destino, dados_destino } = req.body;
      if (!id_atendimento || !id_cliente || !valor || !destino) {
        return res.status(400).json({ success: false, error: 'id_atendimento, id_cliente, valor e destino são obrigatórios.' });
      }

      const reembolso = ReembolsoModel.create({
        id_atendimento,
        id_cliente,
        valor,
        destino,
        dados_destino
      });
      const clienteAtualizado = UsuarioModel.findById(id_cliente);

      return res.status(201).json({
        success: true,
        message: destino === 'saldo'
          ? `Reembolso de R$ ${parseFloat(valor).toFixed(2)} creditado imediatamente no seu Saldo GlamGo!`
          : `Solicitação de reembolso de R$ ${parseFloat(valor).toFixed(2)} via ${destino === 'pix' ? 'PIX' : 'Conta Bancária'} registrada!`,
        reembolso,
        cliente_saldo: clienteAtualizado ? parseFloat(clienteAtualizado.saldo || 0) : 0
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }
}

class AvaliacaoController {
  static async create(req, res) {
    try {
      const { id_atendimento, id_avaliador, id_avaliado, papel_avaliador, papel_avaliado, nota, tags, comentario } = req.body;
      if (!id_atendimento || !id_avaliador || !id_avaliado || !nota) {
        return res.status(400).json({ success: false, error: 'id_atendimento, id_avaliador, id_avaliado e nota são obrigatórios.' });
      }

      const avaliador = UsuarioModel.findById(id_avaliador);
      const avaliado = UsuarioModel.findById(id_avaliado);

      const avaliacao = AvaliacaoModel.create({
        id_atendimento,
        id_avaliador,
        id_avaliado,
        papel_avaliador: papel_avaliador || (avaliador ? avaliador.tipo_perfil : 'Cliente'),
        papel_avaliado: papel_avaliado || (avaliado ? avaliado.tipo_perfil : 'Freelancer'),
        nota,
        tags: tags || [],
        comentario: comentario || ''
      });

      return res.status(201).json({
        success: true,
        liberada: avaliacao.liberada,
        message: avaliacao.liberada
          ? 'Avaliação registrada e liberada! As médias foram atualizadas.'
          : 'Avaliação registrada! Por regra de avaliação cega, será exibida quando a outra parte avaliar ou após 24 horas.',
        avaliacao
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  static async getByUsuario(req, res) {
    try {
      const resumo = AvaliacaoModel.findPublicByAvaliado(req.params.id);
      return res.status(200).json({ success: true, ...resumo });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getByAtendimento(req, res) {
    try {
      const viewerId = req.query.viewer_id || null;
      const avaliacoes = AvaliacaoModel.findByAtendimento(req.params.id, viewerId);
      return res.status(200).json({ success: true, count: avaliacoes.length, avaliacoes });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async simular24h(req, res) {
    try {
      const avaliacoes = AvaliacaoModel.simularExpiracao24h(req.params.id);
      return res.status(200).json({
        success: true,
        message: 'Prazo de 24h simulado! Avaliações liberadas e médias recalculadas.',
        avaliacoes
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }
}

class SuporteController {
  // RF25: Central de Perguntas Frequentes (FAQ) filtrada dinamicamente pelo perfil do usuário
  static async getFaq(req, res) {
    try {
      const perfil = req.query.perfil || 'Cliente';
      const busca = req.query.q || req.query.busca || '';
      const categoria = req.query.categoria || '';
      const resultado = SuporteModel.getFaqByPerfil(perfil, busca, categoria);
      return res.status(200).json({
        success: true,
        ...resultado
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // RF26 & RF27: Listar tickets (do usuário ou todos no painel admin com filtros)
  static async listTickets(req, res) {
    try {
      const { id_usuario, status, categoria, papel_usuario, busca } = req.query;
      const { tickets, resumo } = SuporteModel.listTickets({
        id_usuario,
        status,
        categoria,
        papel_usuario,
        busca
      });
      return res.status(200).json({
        success: true,
        count: tickets.length,
        resumo,
        categorias: SuporteModel.getCategorias(),
        statuses: SuporteModel.getStatuses(),
        priorities: SuporteModel.getPriorities(),
        tickets
      });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  static async getTicketById(req, res) {
    try {
      const ticket = SuporteModel.getById(req.params.id);
      if (!ticket) {
        return res.status(404).json({ success: false, error: 'Chamado de suporte não encontrado.' });
      }
      return res.status(200).json({ success: true, ticket });
    } catch (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  // RF26: Abrir novo chamado de suporte categorizado por assunto com vínculo opcional a atendimento
  static async createTicket(req, res) {
    try {
      const { id_usuario, papel_usuario, categoria, assunto, descricao, id_atendimento, prioridade } = req.body;
      if (!id_usuario || !categoria || !assunto || !descricao) {
        return res.status(400).json({
          success: false,
          error: 'id_usuario, categoria, assunto e descricao são obrigatórios para abrir um chamado.'
        });
      }

      const ticket = SuporteModel.createTicket({
        id_usuario: parseInt(id_usuario, 10),
        papel_usuario,
        categoria,
        assunto,
        descricao,
        id_atendimento,
        prioridade
      });

      return res.status(201).json({
        success: true,
        message: `Chamado ${ticket.protocolo} aberto com sucesso! Acompanhe o status em Ajuda e Suporte.`,
        ticket
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  // RF26: Usuário envia réplica / complemento no histórico do chamado
  static async addUserMessage(req, res) {
    try {
      const { id_usuario, mensagem } = req.body;
      const ticket = SuporteModel.adicionarMensagemUsuario(req.params.id, { id_usuario, mensagem });
      return res.status(200).json({
        success: true,
        message: 'Mensagem adicionada ao histórico do chamado.',
        ticket
      });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message });
    }
  }

  // RF27: Administrador responde e altera status/prioridade do chamado no painel administrativo
  static async adminUpdateTicket(req, res) {
    try {
      const { resposta_admin, status, prioridade, id_admin } = req.body;
      if (!status && (!resposta_admin || !String(resposta_admin).trim()) && !prioridade) {
        return res.status(400).json({
          success: false,
          error: 'Informe uma resposta e/ou novo status para atualizar o chamado.'
        });
      }

      const ticket = SuporteModel.responderEAtualizar(req.params.id, {
        resposta_admin,
        status,
        prioridade,
        id_admin: id_admin ? parseInt(id_admin, 10) : 99
      });

      return res.status(200).json({
        success: true,
        message: `Chamado ${ticket.protocolo} atualizado para "${ticket.status}" com sucesso!`,
        ticket
      });
    } catch (err) {
      const code = err.message.includes('Apenas usuários com perfil Administrador') ? 403 : 400;
      return res.status(code).json({ success: false, error: err.message });
    }
  }
}

module.exports = {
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
};
