const express = require('express');
const bcrypt = require('bcrypt');
const multer = require('multer');
const fs = require('fs');
const router = express.Router();

const db = require('./node_connectionBD');
const { upload } = require('./upload');

// ==========================
// CADASTRO DE PARTICIPANTE
// ==========================
router.post('/cadastrar-participante', async (req, res) => {
    const { nome, email, senha, matricula, data_nascimento } = req.body;

    if (!nome || !email || !senha || !matricula || !data_nascimento) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos" });
    }

    try {
        const hash = await bcrypt.hash(senha, 10);
        const sql = "INSERT INTO participante (nome, email, senha, matricula, data_nascimento) VALUES (?, ?, ?, ?, ?)";
        
        db.query(sql, [nome, email, hash, matricula, data_nascimento], (err, result) => {
            if (err) {
                console.error(err);
                if (err.code === 'ER_DUP_ENTRY') {
                    if (err.sqlMessage && err.sqlMessage.includes('matricula')) {
                        return res.status(409).json({ success: false, message: "Esta matrícula já está registada." });
                    }
                    if (err.sqlMessage && err.sqlMessage.includes('email')) {
                        return res.status(409).json({ success: false, message: "Este email já está registado." });
                    }
                }
                return res.status(500).json({ success: false, message: "Erro na base de dados ao registar." });
            }
            return res.status(201).json({ success: true, message: "Cadastro de participante realizado com sucesso!" });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor" });
    }
});

// ==========================
// CADASTRO DE ORGANIZADOR
// ==========================
router.post('/cadastrar-organizador', async (req, res) => {
    const { nome, email, senha, matricula, data_nascimento } = req.body;

    if (!nome || !email || !senha || !matricula || !data_nascimento) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos" });
    }

    try {
        const hash = await bcrypt.hash(senha, 10);
        const sql = "INSERT INTO administrador (nome, email, senha, matricula, data_nascimento) VALUES (?, ?, ?, ?, ?)";
        
        db.query(sql, [nome, email, hash, matricula, data_nascimento], (err, result) => {
            if (err) {
                console.error(err);
                if (err.code === 'ER_DUP_ENTRY') {
                    if (err.sqlMessage && err.sqlMessage.includes('matricula')) {
                        return res.status(409).json({ success: false, message: "Esta matrícula SIAPE já está registada." });
                    }
                    if (err.sqlMessage && err.sqlMessage.includes('email')) {
                        return res.status(409).json({ success: false, message: "Este email já está registado." });
                    }
                }
                return res.status(500).json({ success: false, message: "Erro na base de dados ao registar." });
            }
            return res.status(201).json({ success: true, message: "Cadastro de organizador realizado com sucesso!" });
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor" });
    }
});

// ==========================
// LOGIN UNIFICADO (Consulta ambas as tabelas)
// ==========================
router.post('/login', async (req, res) => {
    const { matricula, senha } = req.body;

    if (!matricula || !senha) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos" });
    }

    try {
        // Tenta buscar na tabela 'participante'
        const sqlParticipante = "SELECT * FROM participante WHERE matricula = ?";
        
        db.query(sqlParticipante, [matricula], async (err, resultsPart) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ success: false, message: "Erro no banco de dados" });
            }

            if (resultsPart.length > 0) {
                const user = resultsPart[0];
                const senhaValida = await bcrypt.compare(senha, user.senha);
                if (senhaValida) {
                    return res.json({ 
                        success: true, 
                        tipo: 'participante', 
                        redirectTo: "/participante.html" 
                    });
                } else {
                    return res.status(401).json({ success: false, message: "Usuário ou senha incorretos" });
                }
            }

            // Se não encontrou em participante, busca na tabela 'administrador' (organizador)
            const sqlOrganizador = "SELECT * FROM administrador WHERE matricula = ?";
            db.query(sqlOrganizador, [matricula], async (err, resultsOrg) => {
                if (err) {
                    console.error(err);
                    return res.status(500).json({ success: false, message: "Erro no banco de dados" });
                }

                if (resultsOrg.length === 0) {
                    return res.status(401).json({ success: false, message: "Usuário ou senha incorretos" });
                }

                const user = resultsOrg[0];
                const senhaValida = await bcrypt.compare(senha, user.senha);

                if (senhaValida) {
                    return res.json({ success: true, tipo: 'organizador', redirectTo: "/organizador.html" });
                } else {
                    return res.status(401).json({ success: false, message: "Usuário ou senha incorretos" });
                }
            });
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor" });
    }
});

// ==========================
// CADASTRO DE EVENTO COM IMAGEM
// ==========================
router.post('/eventos', upload.single('imagem'), (req, res) => {
    const {
        titulo,
        categoria,
        organizador,
        data_evento,
        hora_inicio,
        hora_fim,
        local_eventos,
        numero_vagas,
        descricao
    } = req.body;

    function removerImagem() {
        if (req.file) {
            fs.unlink(req.file.path, (erro) => {
                if (erro) console.error('Erro ao remover imagem:', erro);
            });
        }
    }

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: 'Envie a imagem do evento.'
        });
    }

    const campos = [
        titulo, categoria, organizador, data_evento,
        hora_inicio, hora_fim, local_eventos,
        numero_vagas, descricao
    ];

    const vagas = Number(numero_vagas);

    if (
        campos.some(valor => !String(valor ?? '').trim()) ||
        !Number.isInteger(vagas) ||
        vagas < 1
    ) {
        removerImagem();

        return res.status(400).json({
            success: false,
            message: 'Preencha todos os campos e informe vagas como inteiro positivo.'
        });
    }

    const imagem_evento = `/uploads/${req.file.filename}`;

    const sql = `
        INSERT INTO eventos (
            titulo, imagem_evento, categoria, organizador,
            data_evento, hora_inicio, hora_fim,
            local_eventos, numero_vagas, descricao
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const valores = [
        titulo, imagem_evento, categoria, organizador,
        data_evento, hora_inicio, hora_fim,
        local_eventos, vagas, descricao
    ];

    db.query(sql, valores, (err, result) => {
        if (err) {
            console.error(err);
            removerImagem();

            return res.status(500).json({
                success: false,
                message: 'Erro ao salvar o evento no banco.'
            });
        }

        return res.status(201).json({
            success: true,
            message: 'Evento cadastrado com sucesso!',
            id: result.insertId,
            imagem_evento
        });
    });
});

// ==========================
// CADASTRO DE ATIVIDADE VINCULADA A UM EVENTO
// ==========================
router.post('/atividades', (req, res) => {
    const {
        evento_id,
        titulo,
        categoria,
        organizador,
        data_atividade,
        hora_inicio,
        hora_fim,
        local_atividade,
        numero_vagas,
        descricao
    } = req.body;

    if (!evento_id || !titulo || !categoria || !organizador || !data_atividade || !hora_inicio || !hora_fim || !local_atividade || !numero_vagas || !descricao) {
        return res.status(400).json({ success: false, message: 'Preencha todos os campos da atividade.' });
    }

    const vagas = Number(numero_vagas);
    if (!Number.isInteger(vagas) || vagas < 1) {
        return res.status(400).json({ success: false, message: 'Informe um número de vagas válido.' });
    }

    const sql = `
        INSERT INTO atividades (
            evento_id, titulo, categoria, organizador,
            data_atividade, hora_inicio, hora_fim,
            local_atividade, numero_vagas, descricao
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const valores = [
        evento_id, titulo, categoria, organizador,
        data_atividade, hora_inicio, hora_fim,
        local_atividade, vagas, descricao
    ];

    db.query(sql, valores, (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Erro ao salvar a atividade no banco.' });
        }

        return res.status(201).json({
            success: true,
            message: 'Atividade cadastrada com sucesso!',
            id: result.insertId
        });
    });
});

// Listar atividades de um evento específico
router.get('/eventos/:id/atividades', (req, res) => {
    const eventoId = req.params.id;
    const sql = 'SELECT * FROM atividades WHERE evento_id = ? ORDER BY data_atividade, hora_inicio';

    db.query(sql, [eventoId], (err, rows) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ success: false, message: 'Erro ao buscar atividades.' });
        }
        return res.json({ success: true, atividades: rows });
    });
});

// ==========================
// LISTAGEM DE EVENTOS
// ==========================
router.get('/eventos', (req, res) => {
    const sql = `
        SELECT id, titulo, imagem_evento, categoria, organizador,
               data_evento, hora_inicio, hora_fim,
               local_eventos, numero_vagas, descricao
        FROM eventos
        ORDER BY data_evento DESC, hora_inicio DESC
    `;

    db.query(sql, (err, rows) => {
        if (err) {
            console.error(err);

            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar eventos.'
            });
        }

        return res.json({
            success: true,
            eventos: rows
        });
    });
});

// ==========================
// REDEFINIÇÃO DE SENHA (Sequencial)
// ==========================
router.post('/reset-senha', async (req, res) => {
    const { matricula, novaSenha } = req.body;

    if (!matricula || !novaSenha) {
        return res.status(400).json({ success: false, message: "Preencha todos os campos." });
    }

    try {
        const hash = await bcrypt.hash(novaSenha, 10);

        // 1. Tenta atualizar na tabela 'participante' primeiro
        const sqlParticipante = "UPDATE participante SET senha = ? WHERE matricula = ?";

        db.query(sqlParticipante, [hash, matricula], (err, resultPart) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ success: false, message: "Erro no banco de dados." });
            }

            // Se encontrou e atualizou em participante, encerra com sucesso
            if (resultPart.affectedRows > 0) {
                return res.json({ success: true, message: "Senha redefinida com sucesso!" });
            }

            // 2. Se não encontrou em participante, tenta na tabela 'administrador' (organizador)
            const sqlOrganizador = "UPDATE administrador SET senha = ? WHERE matricula = ?";

            db.query(sqlOrganizador, [hash, matricula], (err, resultOrg) => {
                if (err) {
                    console.error(err);
                    return res.status(500).json({ success: false, message: "Erro no banco de dados." });
                }

                if (resultOrg.affectedRows === 0) {
                    return res.status(404).json({ success: false, message: "Matrícula não encontrada no sistema." });
                }

                return res.json({ success: true, message: "Senha redefinida com sucesso!" });
            });
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({ success: false, message: "Erro interno no servidor." });
    }
});

router.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            message: err.code === 'LIMIT_FILE_SIZE'
                ? 'A imagem deve ter no máximo 5 MB.'
                : 'Erro no upload: ' + err.message
        });
    }

    if (err.code === 'FORMATO_IMAGEM_INVALIDO') {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }

    return next(err);
});

module.exports = router;