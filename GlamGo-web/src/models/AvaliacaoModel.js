/**
 * GlamGo - Entidade e Repositório: Avaliacao (RF15, RF16, RF17, RF18)
 * Sistema de Avaliação Bidirecional com Regra de Avaliação Cega (Simultânea ou 24h)
 */

const { db } = require('../../database/db');

class AvaliacaoModel {
  /**
   * Registra uma avaliação (Cliente -> Freelancer/Salão ou Freelancer/Salão -> Cliente)
   * Aplica imediatamente a verificação da regra de avaliação cega (RF18).
   */
  static create({
    id_atendimento,
    id_avaliador,
    id_avaliado,
    papel_avaliador,
    papel_avaliado,
    nota,
    tags = [],
    comentario = ''
  }) {
    const notaInt = Math.min(5, Math.max(1, parseInt(nota, 10) || 5));
    const tagsJson = Array.isArray(tags) ? JSON.stringify(tags) : (typeof tags === 'string' ? tags : '[]');

    const existente = db.queryOne(
      'SELECT id_avaliacao FROM avaliacao WHERE id_atendimento = ? AND id_avaliador = ? AND id_avaliado = ?',
      [id_atendimento, id_avaliador, id_avaliado]
    );

    let idAvaliacao;
    if (existente) {
      db.run(
        `UPDATE avaliacao SET nota = ?, tags_json = ?, comentario = ? WHERE id_avaliacao = ?`,
        [notaInt, tagsJson, comentario || '', existente.id_avaliacao]
      );
      idAvaliacao = existente.id_avaliacao;
    } else {
      const result = db.run(
        `INSERT INTO avaliacao (
          id_atendimento, id_avaliador, id_avaliado,
          papel_avaliador, papel_avaliado, nota, tags_json, comentario, liberada
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
        [id_atendimento, id_avaliador, id_avaliado, papel_avaliador, papel_avaliado, notaInt, tagsJson, comentario || '']
      );
      idAvaliacao = result.lastInsertRowid;
    }

    // Executar motor de liberação de avaliação cega (RF18)
    this.processarLiberacoes(id_atendimento);

    return this.findById(idAvaliacao);
  }

  /**
   * RF18: Regra de Avaliação Simultânea (Avaliação Cega)
   * Libera visualização e recálculo da média SOMENTE quando:
   *  1) Ambas as partes (A -> B e B -> A) avaliaram o atendimento, OU
   *  2) Já se passaram 24 horas desde a conclusão do atendimento / envio da avaliação.
   */
  static processarLiberacoes(id_atendimento = null) {
    const pendentes = id_atendimento
      ? db.query(
          `SELECT av.*, a.concluido_em
           FROM avaliacao av
           LEFT JOIN atendimento a ON av.id_atendimento = a.id_atendimento
           WHERE av.id_atendimento = ? AND av.liberada = 0`,
          [id_atendimento]
        )
      : db.query(
          `SELECT av.*, a.concluido_em
           FROM avaliacao av
           LEFT JOIN atendimento a ON av.id_atendimento = a.id_atendimento
           WHERE av.liberada = 0`
        );

    const usuariosParaRecalcular = new Set();

    for (const av of pendentes) {
      // 1. Verificar se a contraparte também avaliou neste mesmo atendimento
      const contraparte = db.queryOne(
        `SELECT id_avaliacao FROM avaliacao
         WHERE id_atendimento = ? AND id_avaliador = ? AND id_avaliado = ?`,
        [av.id_atendimento, av.id_avaliado, av.id_avaliador]
      );

      // 2. Verificar prazo de 24 horas (com base em concluido_em ou created_at)
      const refTimestamp = av.concluido_em || av.created_at;
      const passou24h = refTimestamp
        ? db.queryOne(
            `SELECT (julianday('now') - julianday(?)) * 24.0 >= 24.0 AS expirou`,
            [refTimestamp]
          )?.expirou === 1
        : false;

      if (contraparte || passou24h) {
        db.run('UPDATE avaliacao SET liberada = 1 WHERE id_avaliacao = ?', [av.id_avaliacao]);
        usuariosParaRecalcular.add(av.id_avaliado);

        if (contraparte) {
          db.run('UPDATE avaliacao SET liberada = 1 WHERE id_avaliacao = ?', [contraparte.id_avaliacao]);
          usuariosParaRecalcular.add(av.id_avaliador);
        }
      }
    }

    for (const uid of usuariosParaRecalcular) {
      this.recalcularMediaUsuario(uid);
    }
  }

  /**
   * Recalcula a média de notas do usuário considerando EXCLUSIVAMENTE avaliações liberadas (RF17, RF18)
   */
  static recalcularMediaUsuario(id_usuario) {
    const stats = db.queryOne(
      `SELECT COUNT(*) AS total, AVG(nota) AS media
       FROM avaliacao
       WHERE id_avaliado = ? AND liberada = 1`,
      [id_usuario]
    );

    if (stats && stats.total > 0 && stats.media !== null) {
      const mediaArredondada = Math.round(stats.media * 10) / 10;
      db.run('UPDATE usuario SET avaliacao = ? WHERE id_usuario = ?', [mediaArredondada, id_usuario]);
      return mediaArredondada;
    }
    return null;
  }

  static _formatRow(row) {
    if (!row) return null;
    let tags = [];
    try {
      tags = row.tags_json ? JSON.parse(row.tags_json) : [];
    } catch (e) {
      tags = [];
    }
    return {
      ...row,
      tags,
      liberada: Boolean(row.liberada)
    };
  }

  static findById(id) {
    const row = db.queryOne(
      `SELECT av.*,
              u1.nome_completo AS avaliador_nome,
              u1.avatar AS avaliador_avatar,
              u2.nome_completo AS avaliado_nome
       FROM avaliacao av
       JOIN usuario u1 ON av.id_avaliador = u1.id_usuario
       JOIN usuario u2 ON av.id_avaliado = u2.id_usuario
       WHERE av.id_avaliacao = ?`,
      [id]
    );
    return this._formatRow(row);
  }

  /**
   * RF17: Histórico público de avaliações, média e tags de um usuário (somente liberadas)
   */
  static findPublicByAvaliado(id_avaliado) {
    this.processarLiberacoes();

    const rows = db.query(
      `SELECT av.*,
              u1.nome_completo AS avaliador_nome,
              u1.avatar AS avaliador_avatar,
              a.servico AS atendimento_servico,
              a.data_atendimento
       FROM avaliacao av
       JOIN usuario u1 ON av.id_avaliador = u1.id_usuario
       LEFT JOIN atendimento a ON av.id_atendimento = a.id_atendimento
       WHERE av.id_avaliado = ? AND av.liberada = 1
       ORDER BY av.created_at DESC, av.id_avaliacao DESC`,
      [id_avaliado]
    ).map(r => this._formatRow(r));

    const user = db.queryOne('SELECT id_usuario, nome_completo, avaliacao, tipo_perfil FROM usuario WHERE id_usuario = ?', [id_avaliado]);

    // Contagem das tags mais citadas
    const tagCounts = {};
    rows.forEach(r => {
      (r.tags || []).forEach(t => {
        tagCounts[t] = (tagCounts[t] || 0) + 1;
      });
    });
    const topTags = Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([tag, count]) => ({ tag, count }));

    return {
      id_usuario: parseInt(id_avaliado, 10),
      media: user ? parseFloat(user.avaliacao || 5.0) : 5.0,
      total_avaliacoes: rows.length,
      top_tags: topTags,
      avaliacoes: rows
    };
  }

  /**
   * Consulta avaliações de um atendimento respeitando avaliação cega (RF18):
   * - Avaliações liberadas são visíveis a todos.
   * - Avaliações NÃO liberadas só mostram status para o próprio autor; ficam ocultas para o avaliado.
   */
  static findByAtendimento(id_atendimento, viewerId = null) {
    this.processarLiberacoes(id_atendimento);

    const rows = db.query(
      `SELECT av.*,
              u1.nome_completo AS avaliador_nome,
              u2.nome_completo AS avaliado_nome
       FROM avaliacao av
       JOIN usuario u1 ON av.id_avaliador = u1.id_usuario
       JOIN usuario u2 ON av.id_avaliado = u2.id_usuario
       WHERE av.id_atendimento = ?
       ORDER BY av.id_avaliacao ASC`,
      [id_atendimento]
    ).map(r => this._formatRow(r));

    if (!viewerId) {
      return rows;
    }

    const vId = parseInt(viewerId, 10);
    return rows
      .filter(r => r.liberada || r.id_avaliador === vId)
      .map(r => ({
        ...r,
        aguardando_liberacao_cega: !r.liberada
      }));
  }

  /**
   * Simula a expiração do prazo de 24h para um atendimento (útil para validação/apresentação RF18)
   */
  static simularExpiracao24h(id_atendimento) {
    db.run(
      "UPDATE atendimento SET concluido_em = datetime('now', '-25 hours') WHERE id_atendimento = ?",
      [id_atendimento]
    );
    db.run(
      "UPDATE avaliacao SET created_at = datetime('now', '-25 hours') WHERE id_atendimento = ?",
      [id_atendimento]
    );
    this.processarLiberacoes(id_atendimento);
    return this.findByAtendimento(id_atendimento);
  }
}

module.exports = AvaliacaoModel;
