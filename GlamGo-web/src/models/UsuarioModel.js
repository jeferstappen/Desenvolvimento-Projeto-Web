/**
 * AGhataCris - Entidade e Repositório: Usuario (RF01, RF02, RF03, RF04)
 */

const { db } = require('../../database/db');
const { hashPassword } = require('../utils/crypto');
const { calculateHaversineDistance } = require('../utils/haversine');
const config = require('../config');

class UsuarioModel {
  /**
   * Cria um novo usuário com perfil segregado (RF01, RNF03)
   */
  static create({
    nome_completo,
    email,
    senha,
    tipo_perfil,
    avatar,
    foto_validada = 0,
    google_id = null,
    auth_provider = 'local',
    cadastro_completo = 1,
    especialidade,
    preco_estimado,
    modalidade,
    cpf,
    cnpj,
    telefone,
    latitude = -21.249180,
    longitude = -50.315340
  }) {
    // Normalizar perfil
    const perfisValidos = ['Cliente', 'Freelancer', 'Salao', 'Administrador'];
    const perfilFormatado = tipo_perfil.charAt(0).toUpperCase() + tipo_perfil.slice(1).toLowerCase();
    const finalPerfil = perfisValidos.includes(perfilFormatado) 
      ? (perfilFormatado === 'Salao' ? 'Salao' : perfilFormatado)
      : (tipo_perfil === 'salao' ? 'Salao' : 'Cliente');

    const senha_hash = hashPassword(senha || '12345678');
    const fotoValidadaNum = finalPerfil === 'Administrador' ? 1 : (foto_validada ? 1 : 0);
    // RF29: Freelancers e Salões iniciam offline até possuírem foto de perfil validada
    const isOnlineInicial = (finalPerfil === 'Freelancer' || finalPerfil === 'Salao')
      ? (fotoValidadaNum === 1 ? 1 : 0)
      : 1;
    const avatarDefault = avatar || (
      finalPerfil === 'Salao'
        ? 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=150&auto=format&fit=crop&q=80'
        : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    );

    const sql = `
      INSERT INTO usuario (
        nome_completo, email, senha_hash, tipo_perfil, avatar,
        foto_validada, google_id, auth_provider, cadastro_completo,
        especialidade, preco_estimado, modalidade, latitude, longitude,
        cpf, cnpj, telefone, is_online, saldo, ganhos_hoje, receita_passiva_mes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0, 0.0, 0.0)
    `;

    const result = db.run(sql, [
      nome_completo,
      email.toLowerCase().trim(),
      senha_hash,
      finalPerfil,
      avatarDefault,
      fotoValidadaNum,
      google_id || null,
      auth_provider || 'local',
      cadastro_completo ? 1 : 0,
      especialidade || null,
      parseFloat(preco_estimado) || 0.0,
      modalidade || 'Ambos',
      parseFloat(latitude),
      parseFloat(longitude),
      cpf || null,
      cnpj || null,
      telefone || null,
      isOnlineInicial
    ]);

    return this.findById(result.lastInsertRowid);
  }

  static findById(id) {
    const user = db.queryOne('SELECT * FROM usuario WHERE id_usuario = ?', [id]);
    if (!user) return null;
    delete user.senha_hash; // Nunca expor o hash de senha
    return user;
  }

  static findByIdWithPassword(id) {
    return db.queryOne('SELECT * FROM usuario WHERE id_usuario = ?', [id]);
  }

  static findByEmail(email) {
    return db.queryOne('SELECT * FROM usuario WHERE LOWER(email) = ?', [email.toLowerCase().trim()]);
  }

  static findByGoogleId(googleId) {
    if (!googleId) return null;
    return db.queryOne('SELECT * FROM usuario WHERE google_id = ?', [String(googleId).trim()]);
  }

  static linkGoogleAccount(id, googleId) {
    db.run(
      "UPDATE usuario SET google_id = ?, auth_provider = 'google' WHERE id_usuario = ?",
      [String(googleId).trim(), id]
    );
    return this.findById(id);
  }

  static findAll({ tipo_perfil, busca, is_online } = {}) {
    let sql = 'SELECT id_usuario, nome_completo, email, telefone, cpf, cnpj, tipo_perfil, avatar, foto_validada, google_id, auth_provider, cadastro_completo, especialidade, avaliacao, preco_estimado, modalidade, latitude, longitude, is_online, saldo, ganhos_hoje, receita_passiva_mes, created_at FROM usuario WHERE 1=1';
    const params = [];

    if (tipo_perfil) {
      sql += ' AND LOWER(tipo_perfil) = LOWER(?)';
      params.push(tipo_perfil);
    }

    if (is_online !== undefined) {
      sql += ' AND is_online = ?';
      params.push(is_online ? 1 : 0);
    }

    if (busca) {
      sql += ' AND (LOWER(nome_completo) LIKE ? OR LOWER(especialidade) LIKE ?)';
      params.push(`%${busca.toLowerCase()}%`, `%${busca.toLowerCase()}%`);
    }

    sql += ' ORDER BY id_usuario ASC';
    return db.query(sql, params);
  }

  /**
   * Atualização de GPS (RF02)
   */
  static updateLocation(id, latitude, longitude) {
    db.run(
      'UPDATE usuario SET latitude = ?, longitude = ? WHERE id_usuario = ?',
      [parseFloat(latitude), parseFloat(longitude), id]
    );
    return this.findById(id);
  }

  /**
   * Atualização de dados cadastrais do perfil (RNF01, RNF02)
   * Suporta telefone editável em todos os perfis; mantém CPF/CNPJ imutáveis.
   */
  static updateProfile(id, { nome_completo, email, telefone, especialidade, preco_estimado, modalidade }) {
    db.run(
      `UPDATE usuario SET
        nome_completo = COALESCE(?, nome_completo),
        email = COALESCE(?, email),
        telefone = COALESCE(?, telefone),
        especialidade = COALESCE(?, especialidade),
        preco_estimado = COALESCE(?, preco_estimado),
        modalidade = COALESCE(?, modalidade)
       WHERE id_usuario = ?`,
      [
        nome_completo || null,
        email ? email.toLowerCase().trim() : null,
        telefone !== undefined && telefone !== null ? telefone.trim() : null,
        especialidade || null,
        preco_estimado !== undefined && preco_estimado !== null ? parseFloat(preco_estimado) : null,
        modalidade || null,
        id
      ]
    );
    return this.findById(id);
  }

  /**
   * Atualizar avatar / foto de perfil validada (RF24, RF28, RF29, RNF09)
   * Libera a conta (foto_validada = 1) e permite operação na plataforma.
   */
  static updateAvatar(id, avatarUrl) {
    db.run('UPDATE usuario SET avatar = ?, foto_validada = 1 WHERE id_usuario = ?', [avatarUrl, id]);
    return this.findById(id);
  }

  /**
   * Alternar disponibilidade online
   */
  static updateOnlineStatus(id, isOnline) {
    db.run('UPDATE usuario SET is_online = ? WHERE id_usuario = ?', [isOnline ? 1 : 0, id]);
    return this.findById(id);
  }

  /**
   * Atualizar saldos ou ganhos
   */
  static updateFinances(id, { saldoIncrement = 0, ganhosHojeIncrement = 0, receitaPassivaIncrement = 0 }) {
    db.run(`
      UPDATE usuario 
      SET saldo = saldo + ?,
          ganhos_hoje = ganhos_hoje + ?,
          receita_passiva_mes = receita_passiva_mes + ?
      WHERE id_usuario = ?
    `, [saldoIncrement, ganhosHojeIncrement, receitaPassivaIncrement, id]);
    return this.findById(id);
  }

  /**
   * Busca e cálculo de profissionais no radar com Haversine (RF03, RF04, RNF01)
   */
  static findNearbyProfessionals({
    latitude = -21.249180,
    longitude = -50.315340,
    radiusKm = config.DEFAULT_RADIUS_KM,
    modalidade = 'todos',
    busca = ''
  } = {}) {
    const pros = db.query(`
      SELECT id_usuario, nome_completo, email, tipo_perfil, avatar, foto_validada,
             especialidade, avaliacao, preco_estimado, modalidade,
             latitude, longitude, is_online, created_at
      FROM usuario
      WHERE tipo_perfil = 'Freelancer' AND is_online = 1 AND foto_validada = 1
    `);

    const clientLat = parseFloat(latitude);
    const clientLon = parseFloat(longitude);
    const maxRadius = parseFloat(radiusKm);

    let list = pros.map(pro => {
      const dist = calculateHaversineDistance(
        clientLat,
        clientLon,
        parseFloat(pro.latitude),
        parseFloat(pro.longitude)
      );
      return {
        ...pro,
        distanciaKm: dist,
        isFavorita: [101, 102, 103, 104].includes(pro.id_usuario) // marcação de favoritas para demonstração
      };
    });

    // Filtrar estritamente dentro do raio de até 15km (RF03, RNF01)
    list = list.filter(p => p.distanciaKm <= maxRadius);

    // Filtrar por modalidade (RF04)
    if (modalidade === 'domicilio') {
      list = list.filter(p => p.modalidade === 'Domicilio' || p.modalidade === 'Ambos');
    } else if (modalidade === 'salao') {
      list = list.filter(p => p.modalidade === 'Salao' || p.modalidade === 'Ambos');
    }

    // Filtrar por termo de busca se informado
    if (busca) {
      const q = busca.toLowerCase();
      list = list.filter(p => 
        (p.nome_completo && p.nome_completo.toLowerCase().includes(q)) ||
        (p.especialidade && p.especialidade.toLowerCase().includes(q))
      );
    }

    // Ordenar por menor distância geográfica
    list.sort((a, b) => a.distanciaKm - b.distanciaKm);

    return list;
  }
}

module.exports = UsuarioModel;
