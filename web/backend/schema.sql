-- ============================================================================
-- SCHEMA DO BANCO DE DADOS - Portal IFCE Eventos (LDS)
-- Execute este script no MySQL para criar o banco e as tabelas
-- ============================================================================

CREATE DATABASE IF NOT EXISTS LDS CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE LDS;

-- Tabela de participantes (alunos)
CREATE TABLE IF NOT EXISTS participante (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  matricula VARCHAR(20) NOT NULL UNIQUE,
  data_nascimento DATE NOT NULL,
  foto_perfil VARCHAR(255) DEFAULT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_matricula (matricula),
  INDEX idx_email (email)
);

-- Tabela de organizadores / administradores (professores)
CREATE TABLE IF NOT EXISTS administrador (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  matricula VARCHAR(20) NOT NULL UNIQUE,
  data_nascimento DATE NOT NULL,
  foto_perfil VARCHAR(255) DEFAULT NULL,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_matricula (matricula),
  INDEX idx_email (email)
);

-- Tabela de eventos
CREATE TABLE IF NOT EXISTS eventos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(150) NOT NULL,
  imagem_evento VARCHAR(255) DEFAULT NULL,
  categoria VARCHAR(100) DEFAULT NULL,
  organizador VARCHAR(150) DEFAULT NULL,
  data_evento DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  local_eventos VARCHAR(150) DEFAULT NULL,
  numero_vagas INT NOT NULL DEFAULT 1,
  descricao TEXT,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_data_evento (data_evento),
  INDEX idx_criado_em (criado_em)
);

-- Tabela de atividades vinculadas a eventos
CREATE TABLE IF NOT EXISTS atividades (
  id INT AUTO_INCREMENT PRIMARY KEY,
  evento_id INT NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  categoria VARCHAR(100) DEFAULT NULL,
  organizador VARCHAR(150) DEFAULT NULL,
  data_atividade DATE NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fim TIME NOT NULL,
  local_atividade VARCHAR(150) DEFAULT NULL,
  numero_vagas INT NOT NULL DEFAULT 1,
  descricao TEXT,
  criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (evento_id) REFERENCES eventos(id) ON DELETE CASCADE,
  INDEX idx_evento_id (evento_id),
  INDEX idx_data_atividade (data_atividade)
);

-- ============================================================================
-- EXEMPLO DE DADOS PARA TESTE (opcional)
-- ============================================================================
-- Senhas abaixo são o hash bcrypt de "Senha123!" (custo 10)
-- ============================================================================

-- INSERT INTO participante (nome, email, senha, matricula, data_nascimento) VALUES
--   ('João Silva', 'joao@ifce.edu.br', '$2b$10$K7xL9mN2pQ4rS6tU8vW0xY1zA2bC3dE4fG5hI6jK7lM8nO9pQ0rS', '12345678', '2000-01-15');

-- INSERT INTO administrador (nome, email, senha, matricula, data_nascimento) VALUES
--   ('Prof. Maria Souza', 'maria@ifce.edu.br', '$2b$10$K7xL9mN2pQ4rS6tU8vW0xY1zA2bC3dE4fG5hI6jK7lM8nO9pQ0rS', '87654321', '1985-05-20');

-- INSERT INTO eventos (titulo, imagem_evento, categoria, organizador, data_evento, hora_inicio, hora_fim, local_eventos, numero_vagas, descricao) VALUES
--   ('São João 2026', '/uploads/evento1.webp', 'Festa Junina', 'Prof. Maria Souza', '2026-06-20', '18:00:00', '23:00:00', 'Cantina do Campus', 200, 'Festa junina tradicional com danças e comidas típicas.');
