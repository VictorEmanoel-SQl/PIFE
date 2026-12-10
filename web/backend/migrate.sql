-- ============================================================================
-- MIGRAÇÃO IDEMPOTENTE - atualiza um banco existente para o schema atual
-- Execute uma vez: mysql -u root -p LDS < web/backend/migrate.sql
-- ============================================================================

USE LDS;

-- ---------- helpers via PREPARE (MySQL não aceita IF EXISTS em ADD COLUMN) ----------
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE administrador ADD COLUMN adm TINYINT(1) NOT NULL DEFAULT 0 AFTER nivel',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'administrador' AND COLUMN_NAME = 'adm'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE administrador SET adm = 1 WHERE nivel = 'admin';
UPDATE administrador SET adm = 0 WHERE nivel <> 'admin' OR nivel IS NULL;

-- Fotos podem conter URLs longas do Cloudinary
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE participante MODIFY COLUMN foto_perfil VARCHAR(500) DEFAULT NULL',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'participante' AND COLUMN_NAME = 'foto_perfil'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE administrador MODIFY COLUMN foto_perfil VARCHAR(500) DEFAULT NULL',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'administrador' AND COLUMN_NAME = 'foto_perfil'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------- eventos ----------
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE eventos ADD COLUMN com_atividades TINYINT(1) NOT NULL DEFAULT 0 AFTER descricao',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'eventos' AND COLUMN_NAME = 'com_atividades'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE eventos ADD COLUMN criado_por_matricula VARCHAR(20) NULL AFTER com_atividades',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'eventos' AND COLUMN_NAME = 'criado_por_matricula'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE eventos ADD COLUMN criado_por_nome VARCHAR(150) NULL AFTER criado_por_matricula',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'eventos' AND COLUMN_NAME = 'criado_por_nome'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE eventos ADD COLUMN criado_em TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP AFTER criado_por_nome',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'eventos' AND COLUMN_NAME = 'criado_em'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) > 0,
    'ALTER TABLE eventos CHANGE COLUMN categoria palestrante VARCHAR(100) DEFAULT NULL',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'eventos' AND COLUMN_NAME = 'categoria'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) > 0,
    'ALTER TABLE eventos DROP COLUMN descricao',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'eventos' AND COLUMN_NAME = 'descricao'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

ALTER TABLE eventos MODIFY COLUMN imagem_evento VARCHAR(500) DEFAULT NULL;

-- ---------- atividades ----------
SET @sql = (
  SELECT IF(COUNT(*) > 0,
    'ALTER TABLE atividades CHANGE COLUMN categoria palestrante VARCHAR(100) DEFAULT NULL',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'atividades' AND COLUMN_NAME = 'categoria'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) > 0,
    'ALTER TABLE atividades DROP COLUMN descricao',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'atividades' AND COLUMN_NAME = 'descricao'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------- solicitacoes_evento ----------
SET @sql = (
  SELECT IF(COUNT(*) > 0,
    'ALTER TABLE solicitacoes_evento CHANGE COLUMN categoria palestrante VARCHAR(100) DEFAULT NULL',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'solicitacoes_evento' AND COLUMN_NAME = 'categoria'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) > 0,
    'ALTER TABLE solicitacoes_evento DROP COLUMN descricao',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'solicitacoes_evento' AND COLUMN_NAME = 'descricao'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE solicitacoes_evento ADD COLUMN com_atividades TINYINT(1) NOT NULL DEFAULT 0 AFTER numero_vagas',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'solicitacoes_evento' AND COLUMN_NAME = 'com_atividades'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

ALTER TABLE solicitacoes_evento MODIFY COLUMN imagem_evento VARCHAR(500) DEFAULT NULL;

-- ---------- tipo de evento (Minicurso, Palestra ou Reunião) ----------
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE eventos ADD COLUMN tipo_evento ENUM(''Minicurso'', ''Palestra'', ''Reunião'') DEFAULT NULL AFTER palestrante',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'eventos' AND COLUMN_NAME = 'tipo_evento'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE solicitacoes_evento ADD COLUMN tipo_evento ENUM(''Minicurso'', ''Palestra'', ''Reunião'') DEFAULT NULL AFTER palestrante',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'solicitacoes_evento' AND COLUMN_NAME = 'tipo_evento'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE atividades ADD COLUMN tipo_evento ENUM(''Minicurso'', ''Palestra'', ''Reunião'') DEFAULT NULL AFTER palestrante',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'atividades' AND COLUMN_NAME = 'tipo_evento'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;


-- ---------- inscrições de administradores ----------
SET @fk_inscricao = (
  SELECT CONSTRAINT_NAME FROM information_schema.KEY_COLUMN_USAGE
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'inscricao'
    AND COLUMN_NAME = 'participante_matricula'
    AND REFERENCED_TABLE_NAME = 'participante'
  LIMIT 1
);
SET @sql = IF(@fk_inscricao IS NULL,
  'SELECT 1',
  CONCAT('ALTER TABLE inscricao DROP FOREIGN KEY `', @fk_inscricao, '`')
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------- presença das inscrições ----------
SET @sql = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE inscricao ADD COLUMN presenca ENUM(''pendente'', ''presente'', ''ausente'') NOT NULL DEFAULT ''pendente'' AFTER status',
    'SELECT 1')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'LDS' AND TABLE_NAME = 'inscricao' AND COLUMN_NAME = 'presenca'
);
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- ---------- sessões persistentes ----------
CREATE TABLE IF NOT EXISTS sessoes (
  sid VARCHAR(255) NOT NULL PRIMARY KEY,
  sessao JSON NOT NULL,
  expirado_em INT NOT NULL,
  INDEX idx_sessoes_expirado (expirado_em)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SELECT 'Migração concluída!' AS resultado;
