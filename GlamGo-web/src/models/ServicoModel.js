/**
 * AGhataCris - Entidade e Repositório: ServicoModel
 * Gerencia os serviços ofertados por freelancers e salões parceiros
 */

const { db } = require('../../database/db');

class ServicoModel {
  static create({ id_usuario, nome, descricao = '', preco, preco_produtos_fixo = 0, duracao_minutos = 60, tipo_cobranca = null }) {
    // RF02: Salão Parceiro cobra serviço por hora em vez de tempo fixo
    let cobranca = tipo_cobranca;
    if (!cobranca) {
      const dono = db.queryOne('SELECT tipo_perfil FROM usuario WHERE id_usuario = ?', [id_usuario]);
      cobranca = (dono && dono.tipo_perfil === 'Salao') ? 'por_hora' : 'fixo';
    }
    const duracaoFinal = cobranca === 'por_hora' ? 60 : (parseInt(duracao_minutos, 10) || 60);
    const taxaProdutosFixo = (preco_produtos_fixo !== undefined && preco_produtos_fixo !== null && preco_produtos_fixo !== '')
      ? Math.max(0, parseFloat(preco_produtos_fixo) || 0)
      : 0;

    const sql = `
      INSERT INTO servico_ofertado (id_usuario, nome, descricao, preco, preco_produtos_fixo, duracao_minutos, tipo_cobranca, ativo)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `;
    const result = db.run(sql, [
      id_usuario,
      nome,
      descricao,
      parseFloat(preco),
      taxaProdutosFixo,
      duracaoFinal,
      cobranca
    ]);
    return this.findById(result.lastInsertRowid);
  }

  static update(id_servico, { id_usuario, nome, descricao, preco, preco_produtos_fixo, duracao_minutos, tipo_cobranca }) {
    const atual = this.findById(id_servico);
    if (!atual) return null;
    if (id_usuario && parseInt(atual.id_usuario, 10) !== parseInt(id_usuario, 10)) {
      throw new Error('Você não tem permissão para editar este serviço.');
    }

    const cobrancaFinal = tipo_cobranca || atual.tipo_cobranca || (atual.tipo_perfil === 'Salao' ? 'por_hora' : 'fixo');
    const duracaoFinal = cobrancaFinal === 'por_hora'
      ? 60
      : (duracao_minutos !== undefined ? parseInt(duracao_minutos, 10) : atual.duracao_minutos);
    const taxaProdutosFixo = preco_produtos_fixo !== undefined
      ? (preco_produtos_fixo === null || preco_produtos_fixo === '' ? 0 : Math.max(0, parseFloat(preco_produtos_fixo) || 0))
      : parseFloat(atual.preco_produtos_fixo || 0);

    db.run(
      `UPDATE servico_ofertado
       SET nome = COALESCE(?, nome),
           descricao = COALESCE(?, descricao),
           preco = COALESCE(?, preco),
           preco_produtos_fixo = ?,
           duracao_minutos = ?,
           tipo_cobranca = ?
       WHERE id_servico = ?`,
      [
        nome || null,
        descricao !== undefined ? descricao : null,
        preco !== undefined ? parseFloat(preco) : null,
        taxaProdutosFixo,
        duracaoFinal,
        cobrancaFinal,
        id_servico
      ]
    );
    return this.findById(id_servico);
  }

  static findById(id) {
    const sql = `
      SELECT s.*, u.nome_completo AS profissional_nome, u.tipo_perfil
      FROM servico_ofertado s
      JOIN usuario u ON s.id_usuario = u.id_usuario
      WHERE s.id_servico = ?
    `;
    return db.queryOne(sql, [id]);
  }

  static findByUsuario(id_usuario) {
    const sql = `
      SELECT * FROM servico_ofertado
      WHERE id_usuario = ? AND ativo = 1
      ORDER BY id_servico DESC
    `;
    return db.query(sql, [id_usuario]);
  }

  static findAll() {
    const sql = `
      SELECT s.*, u.nome_completo AS profissional_nome, u.tipo_perfil
      FROM servico_ofertado s
      JOIN usuario u ON s.id_usuario = u.id_usuario
      WHERE s.ativo = 1
      ORDER BY s.id_servico DESC
    `;
    return db.query(sql);
  }

  static delete(id, id_usuario) {
    const sql = id_usuario
      ? 'UPDATE servico_ofertado SET ativo = 0 WHERE id_servico = ? AND id_usuario = ?'
      : 'UPDATE servico_ofertado SET ativo = 0 WHERE id_servico = ?';
    const params = id_usuario ? [id, id_usuario] : [id];
    return db.run(sql, params);
  }
}

module.exports = ServicoModel;
