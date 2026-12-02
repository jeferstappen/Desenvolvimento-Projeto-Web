/**
 * AGhataCris - Entidade e Repositório: Espaco (RF07, RF08, RF09)
 * Gerencia anúncios de infraestruturas ociosas de salões parceiros e reservas por freelancers.
 */

const { db } = require('../../database/db');
const { calculateHaversineDistance } = require('../utils/haversine');
const config = require('../config');

class EspacoModel {
  /**
   * Salão Parceiro anuncia novo espaço físico ocioso (RF07, RF12)
   * Suporta duas faixas por hora: tarifa base sem produtos e tarifa opcional com produtos básicos inclusos.
   */
  static create({
    id_salao,
    tipo_espaco,
    preco_hora,
    preco_hora_sem_produtos,
    preco_hora_com_produtos = null,
    foto,
    status = 'Disponível'
  }) {
    const defaultFoto = foto || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=200&auto=format&fit=crop&q=80';
    const precoBase = parseFloat(preco_hora_sem_produtos !== undefined && preco_hora_sem_produtos !== null && preco_hora_sem_produtos !== ''
      ? preco_hora_sem_produtos
      : preco_hora);
    const precoComProdutos = (preco_hora_com_produtos !== undefined && preco_hora_com_produtos !== null && preco_hora_com_produtos !== '')
      ? parseFloat(preco_hora_com_produtos)
      : null;

    if (isNaN(precoBase) || precoBase <= 0) {
      throw new Error('Tarifa base por hora (sem produtos) deve ser maior que zero.');
    }
    if (precoComProdutos !== null && (isNaN(precoComProdutos) || precoComProdutos < precoBase)) {
      throw new Error('A tarifa com produtos básicos inclusos deve ser maior ou igual à tarifa base sem produtos.');
    }

    const sql = `
      INSERT INTO espaco (
        id_salao, tipo_espaco, preco_hora, preco_hora_sem_produtos, preco_hora_com_produtos,
        status, foto, visualizacoes_hoje, tempo_reserva_segundos
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1800)
    `;

    const result = db.run(sql, [
      id_salao,
      tipo_espaco,
      precoBase,
      precoBase,
      precoComProdutos,
      status,
      defaultFoto
    ]);

    return this.findById(result.lastInsertRowid);
  }

  static findById(id) {
    const sql = `
      SELECT e.*, u.nome_completo AS nome_salao, u.latitude AS salao_latitude, u.longitude AS salao_longitude
      FROM espaco e
      JOIN usuario u ON e.id_salao = u.id_usuario
      WHERE e.id_espaco = ?
    `;
    return db.queryOne(sql, [id]);
  }

  /**
   * Listar espaços ociosos com ordenação por proximidade geográfica (RF08)
   */
  static findAll({
    id_salao,
    status,
    latitude = -23.561684,
    longitude = -46.655981
  } = {}) {
    let sql = `
      SELECT e.*, u.nome_completo AS nome_salao, u.latitude AS salao_latitude, u.longitude AS salao_longitude
      FROM espaco e
      JOIN usuario u ON e.id_salao = u.id_usuario
      WHERE 1=1
    `;
    const params = [];

    if (id_salao) {
      sql += ' AND e.id_salao = ?';
      params.push(id_salao);
    }

    if (status) {
      sql += ' AND e.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY e.id_espaco DESC';
    const espacos = db.query(sql, params);

    const userLat = parseFloat(latitude);
    const userLon = parseFloat(longitude);

    const listWithDistance = espacos.map(esp => {
      const dist = calculateHaversineDistance(
        userLat,
        userLon,
        parseFloat(esp.salao_latitude || -23.561684),
        parseFloat(esp.salao_longitude || -46.655981)
      );
      return {
        ...esp,
        distanciaKm: dist
      };
    });

    // Ordenar por proximidade geográfica do usuário solicitante (RF08)
    listWithDistance.sort((a, b) => a.distanciaKm - b.distanciaKm);
    return listWithDistance;
  }

  /**
   * Freelancer reserva um espaço em salão parceiro (RF01, RF09, RF11)
   * Permite selecionar serviço/espaço, tempo em horas e modalidade ('sem_produtos' ou 'com_produtos').
   */
  static reserve(id_espaco, id_freelancer, options = {}) {
    const espaco = this.findById(id_espaco);
    if (!espaco) throw new Error('Espaço não encontrado');
    if (espaco.status === 'Reservado' && espaco.id_freelancer_reserva !== id_freelancer) {
      throw new Error('Espaço já se encontra reservado por outro profissional');
    }

    const duracaoHoras = Math.max(0.5, parseFloat(options.duracao_horas) || 1.0);
    const servicoSelecionado = options.servico_selecionado || espaco.tipo_espaco;
    const modalidade = options.modalidade_espaco === 'com_produtos' || options.modalidade_reserva === 'com_produtos'
      ? 'com_produtos'
      : 'sem_produtos';

    const tarifaSemProdutos = parseFloat(espaco.preco_hora_sem_produtos || espaco.preco_hora || 0);
    const tarifaComProdutos = espaco.preco_hora_com_produtos !== null && espaco.preco_hora_com_produtos !== undefined
      ? parseFloat(espaco.preco_hora_com_produtos)
      : null;
    const taxaProdutosFixo = (options.taxa_produtos_fixo !== undefined && options.taxa_produtos_fixo !== null && options.taxa_produtos_fixo !== '')
      ? Math.max(0, parseFloat(options.taxa_produtos_fixo) || 0)
      : (espaco.preco_produtos_fixo !== null && espaco.preco_produtos_fixo !== undefined ? Math.max(0, parseFloat(espaco.preco_produtos_fixo) || 0) : 0);

    if (modalidade === 'com_produtos' && tarifaComProdutos === null && taxaProdutosFixo <= 0 && !options.preco_hora_override) {
      throw new Error('Este espaço não disponibiliza a modalidade com produtos inclusos.');
    }

    let valorReservaTotal;
    if (modalidade === 'com_produtos' && taxaProdutosFixo > 0) {
      // Valor fixo de produtos NÃO multiplica por hora: (valor_hora * horas) + taxa_produtos_fixo
      const precoHoraBase = options.preco_hora_override ? parseFloat(options.preco_hora_override) : tarifaSemProdutos;
      valorReservaTotal = Math.round(((precoHoraBase * duracaoHoras) + taxaProdutosFixo) * 100) / 100;
    } else {
      const precoHoraAplicado = options.preco_hora_override
        ? parseFloat(options.preco_hora_override)
        : (modalidade === 'com_produtos' ? tarifaComProdutos : tarifaSemProdutos);
      valorReservaTotal = Math.round(precoHoraAplicado * duracaoHoras * 100) / 100;
    }

    db.run(`
      UPDATE espaco 
      SET status = 'Reservado', 
          id_freelancer_reserva = ?,
          tempo_reserva_segundos = 1800,
          duracao_horas = ?,
          modalidade_reserva = ?,
          valor_reserva_total = ?,
          servico_selecionado = ?
      WHERE id_espaco = ?
    `, [id_freelancer, duracaoHoras, modalidade, valorReservaTotal, servicoSelecionado, id_espaco]);

    return this.findById(id_espaco);
  }

  /**
   * Libera a reserva do espaço
   */
  static release(id_espaco) {
    db.run(`
      UPDATE espaco 
      SET status = 'Disponível', 
          id_freelancer_reserva = NULL,
          tempo_reserva_segundos = 1800
      WHERE id_espaco = ?
    `, [id_espaco]);

    return this.findById(id_espaco);
  }

  /**
   * Alternar status de disponibilidade
   */
  static toggleStatus(id_espaco) {
    const esp = this.findById(id_espaco);
    if (!esp) return null;
    const novoStatus = esp.status === 'Disponível' ? 'Reservado' : 'Disponível';
    db.run('UPDATE espaco SET status = ? WHERE id_espaco = ?', [novoStatus, id_espaco]);
    return this.findById(id_espaco);
  }

  static delete(id_espaco) {
    return db.run('DELETE FROM espaco WHERE id_espaco = ?', [id_espaco]);
  }
}

module.exports = EspacoModel;
