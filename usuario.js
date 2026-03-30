import express from 'express';
import mysql from 'mysql2/promise';

const router = express.Router();

// Conexão com o banco (Coloque sua senha!)
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '2204',
    database: 'streaming_db'
});

// Salvar/Atualizar Usuário (Vindo do Login do Google ou Perfil)
router.post('/usuario', async (req, res) => {
    const { email, nome, foto, cor } = req.body;
    try {
        const [rows] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (rows.length > 0) {
            await pool.query('UPDATE usuarios SET nome=?, foto=?, cor=? WHERE email=?', [nome, foto, cor, email]);
        } else {
            await pool.query('INSERT INTO usuarios (email, nome, foto, cor) VALUES (?, ?, ?, ?)', [email, nome, foto, cor]);
        }
        res.json({ sucesso: true });
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

// Adicionar aos Favoritos
router.post('/favoritos', async (req, res) => {
    const { email, id, title, poster_path } = req.body;
    try {
        await pool.query('INSERT INTO favoritos (email_usuario, tmdb_id, titulo, poster_path) VALUES (?, ?, ?, ?)', 
        [email, id, title, poster_path]);
        res.json({ sucesso: true });
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

// Cadastro
router.post('/registrar', async (req, res) => {
    const { email, senha, nome } = req.body; // Agora pegamos o nome do body
    try {
        const [existe] = await pool.query('SELECT * FROM usuarios WHERE email = ?', [email]);
        if (existe.length > 0) {
            return res.status(400).json({ erro: "Este e-mail já está em uso!" });
        }

        // Insere usando o nome enviado pelo formulário
        await pool.query('INSERT INTO usuarios (email, senha, nome) VALUES (?, ?, ?)', 
            [email, senha, nome]);
            
        res.json({ sucesso: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: "Erro ao salvar no banco de dados" });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { email, senha } = req.body;
    const [rows] = await pool.query('SELECT * FROM usuarios WHERE email = ? AND senha = ?', [email, senha]);
    if (rows.length > 0) {
        res.json({ sucesso: true, usuario: rows[0] });
    } else {
        res.status(401).json({ erro: "Dados inválidos" });
    }
});

// Buscar Favoritos do Usuário
router.get('/favoritos/:email', async (req, res) => {
    const { email } = req.params;
    try {
        const [rows] = await pool.query('SELECT * FROM favoritos WHERE email_usuario = ?', [email]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

// Rota para deletar favorito (CORRIGIDA)
router.delete('/favoritos/:email/:tmdbId', async (req, res) => {
    const { email, tmdbId } = req.params;
    try {
        // Usando email_usuario para bater com o nome da coluna das outras rotas
        const query = "DELETE FROM favoritos WHERE email_usuario = ? AND tmdb_id = ?";
        await pool.query(query, [email, tmdbId]);
        res.json({ sucesso: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: error.message });
    }
});

// Salvar ou Atualizar filme no 'Continue Assistindo'
router.post('/continuar-assistindo', async (req, res) => {
    const { email, id, title, poster_path } = req.body;
    try {
        // Usamos ON DUPLICATE KEY UPDATE para que, se o filme já existir, 
        // ele apenas atualize a data (e mantenha o tempo atual)
        const sql = `
            INSERT INTO continuar_assistindo (email_usuario, tmdb_id, titulo, poster_path, data_assistido, tempo_segundos) 
            VALUES (?, ?, ?, ?, NOW(), 0)
            ON DUPLICATE KEY UPDATE data_assistido = NOW()
        `;
        
        await pool.query(sql, [email, id, title, poster_path]);
        res.json({ sucesso: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ erro: error.message });
    }
});

// Buscar filmes que o usuário começou a ver
router.get('/continuar-assistindo/:email', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM continuar_assistindo WHERE email_usuario = ? ORDER BY data_assistido DESC LIMIT 10', 
            [req.params.email]
        );
        res.json(rows);
    } catch (error) {
        res.status(500).json({ erro: error.message });
    }
});

router.post('/contato', (req, res) => {
    console.log("Novo contato recebido:", req.body);
    res.status(200).json({ sucesso: true }); // Use .json para evitar erros no fetch
});

export default router;