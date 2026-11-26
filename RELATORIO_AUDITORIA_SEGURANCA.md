# RELATÓRIO DE AUDITORIA COMPLETA DE SEGURANÇA

**Projeto:** Portal IFCE Eventos (LDS)  
**Local:** `C:\Users\emnlv\Desktop\Projeto-LDS`  
**Data da Auditoria:** 24/11/2026  
**Auditor:** Engenheiro de Segurança Sênior (Cybersecurity / AppSec / OWASP Top 10)  
**Metodologia:** OWASP Top 10, OWASP ASVS, Prompt de Auditoria (14 vulnerabilidades + análise complementar)  

---

## 1. RESUMO EXECUTIVO

O projeto é um portal de eventos acadêmicos com frontend em HTML/JS puro e backend Node.js + Express + MySQL. Durante a auditoria completa do código-fonte, foram identificadas **12 vulnerabilidades**, das quais **4 Críticas**, **3 Altas**, **3 Médias** e **2 Baixas**. Nenhuma vulnerabilidade foi corrigida (este documento é apenas de análise, não houve alteração no código).

O projeto apresenta boas práticas em algumas áreas (prepared statements, upload com UUID, senhas com bcrypt em worker threads, cookies httpOnly), mas falha gravemente em controle de acesso, autenticação, headers de segurança e proteção contra força bruta.

---

## 2. ARQUITETURA IDENTIFICADA

| Camada | Tecnologia | Detalhes |
|--------|-----------|----------|
| Frontend | HTML5 + JavaScript (vanilla) | Servido como estático pelo Express em `/web/Frontend` |
| Backend | Node.js + Express | `web/backend/server.js`, rotas em `web/backend/controller.js` |
| Banco de Dados | MySQL (mysql2 pool) | Schema em `web/backend/schema.sql`, banco `LDS` |
| Autenticação | express-session (cookie `connect.sid`) | Sessão de 8h, httpOnly, sameSite=lax |
| Upload | Multer | Pasta `web/uploads/`, MIME type filter, UUID rename |
| Criptografia | bcrypt (worker threads) | Hash de senha fora da thread principal |
| Variáveis de Ambiente | dotenv | Arquivo `.env` na raiz (contém credenciais reais) |

**Endpoints principais:**
- `POST /cadastrar-participante` — cadastro de aluno
- `POST /cadastrar-organizador` — cadastro de professor/organizador
- `POST /login` — autenticação unificada (participante ou organizador)
- `POST /logout` — encerramento de sessão
- `GET /perfil` — dados do usuário logado (exige login)
- `POST /alterar-foto` — upload de foto de perfil (exige login)
- `POST /eventos` — criação de evento (exige organizador)
- `POST /atividades` — criação de atividade (exige organizador)
- `GET /eventos` — listagem pública de eventos
- `GET /eventos/:id/atividades` — atividades de um evento (exige login)
- `POST /reset-senha` — redefinição de senha (**SEM autenticação**)

---

## 3. TABELA RESUMO DE VULNERABILIDADES

| # | Vulnerabilidade | OWASP Top 10 | Gravidade | Status | Arquivo(s) Responsável(eis) |
|---|----------------|--------------|-----------|--------|----------------------------|
| 1 | Redefinição de senha sem autenticação | A01:2021 – Broken Access Control | **Crítica** | Existente | `controller.js` (linha 603) |
| 2 | Credenciais sensíveis expostas no `.env` | A07:2021 – Identification and Authentication Failures | **Crítica** | Existente | `.env` (linhas 1-8) |
| 3 | Ausência de rate limiting e bloqueio por força bruta | A07:2021 | **Crítica** | Existente | `server.js`, `controller.js` |
| 4 | Ausência de verificação de propriedade (IDOR em eventos/atividades) | A01:2021 – Broken Access Control | **Alta** | Existente | `controller.js` (linhas 437-538) |
| 5 | Ausência de headers de segurança (CSP, X-Frame-Options, etc.) | A05:2021 – Security Misconfiguration | **Alta** | Existente | `server.js` |
| 6 | Ausência de proteção CSRF | A01:2021 | **Alta** | Existente | `server.js`, `controller.js` |
| 7 | Upload de arquivos sem verificação de magic bytes (assinatura real) | A04:2021 – Insecure Design | **Média** | Existente | `upload.js` |
| 8 | Arquivos de upload servidos diretamente pela pasta pública | A04:2021 | **Média** | Existente | `server.js` (linha 40) |
| 9 | Sessão não invalidada após redefinição de senha | A07:2021 | **Média** | Existente | `controller.js` (linhas 603-668) |
| 10 | Cookie de sessão sem flag `secure` | A07:2021 | **Baixa** | Existente | `server.js` (linha 47) |
| 11 | Ausência de logs de auditoria | A09:2021 – Security Logging and Monitoring Failures | **Baixa** | Existente | `middlewares/erros.js` |
| 12 | Emails de contato expostos no HTML | A01:2021 | **Baixa** | Existente | Vários arquivos HTML |

**Total:** 12 vulnerabilidades | Críticas: 4 | Altas: 3 | Médias: 3 | Baixas: 2

---

## 4. ANÁLISE DETALHADA POR ITEM DO PROMPT

### ITEM 1 — CONTROLE DE ACESSO E ROTAS ADMINISTRATIVAS

**Status:** Parcialmente implementado, com falhas críticas.

**Evidências no código:**

- `web/backend/auth.js` (linhas 11-27): Existe middleware `exigirOrganizador` que verifica `req.session.usuario.tipo !== 'organizador'`. ✅ Existe no backend.
- `web/backend/auth.js` (linhas 1-9): Existe middleware `exigirLogin`. ✅ Existe no backend.
- `web/Frontend/js/auth-guard.js` (linhas 1-24): Proteção de rota APENAS no frontend (localStorage). Pode ser contornada desabilitando JavaScript ou acessando diretamente a URL. ❌ Proteção apenas no frontend.
- `web/backend/controller.js` (linha 603): Rota `POST /reset-senha` **não possui nenhum middleware de autenticação**. Qualquer usuário (ou não autenticado) pode redefinir a senha de qualquer matrícula apenas informando o número. ❌ **FALHA CRÍTICA.**
- `web/backend/controller.js` (linha 543): `GET /eventos` é público (sem autenticação). Pode ser intencional, mas expõe dados de eventos.
- `web/backend/controller.js` (linha 520): `GET /eventos/:id/atividades` exige login, mas não verifica se o evento pertence ao usuário logado.

**Cenário de exploração:**
Um usuário não autenticado envia `POST /reset-senha` com `matricula=87654321` e `novaSenha=Hackeado123!`. O backend atualiza a senha na tabela `participante` ou `administrador` sem verificar se o solicitante é o titular da conta ou está autenticado.

**Gravidade:** Crítica  
**Solução:** Adicionar middleware `exigirLogin` na rota `/reset-senha` e verificar se o `matricula` da sessão corresponde ao `matricula` informado, ou implementar fluxo de reset por token enviado por email.

---

### ITEM 2 — IDOR (MANIPULAÇÃO DE IDENTIFICADORES)

**Status:** Não implementado. Vulnerável.

**Evidências no código:**

- `web/backend/controller.js` (linhas 437-517): `POST /atividades` recebe `evento_id` do corpo da requisição e o insere diretamente no banco. O middleware `exigirOrganizador` apenas verifica que o usuário é organizador, mas **não verifica se o evento_id pertence a esse organizador**. Qualquer organizador pode criar atividades em eventos de outros organizadores. ❌
- `web/backend/controller.js` (linhas 520-538): `GET /eventos/:id/atividades` lista atividades de qualquer evento_id informado na URL, para qualquer usuário logado. ❌
- `web/backend/controller.js` (linhas 213-291): `POST /alterar-foto` usa a matrícula da sessão (boa prática), então não é vulnerável a IDOR aqui. ✅
- `web/backend/controller.js` (linhas 293-326): `GET /perfil` usa a matrícula e tipo da sessão para consultar a tabela correta. ✅

**Cenário de exploração:**
Organizador A (matrícula 11111111) envia `POST /atividades` com `evento_id=999` (evento do Organizador B). O evento é criado vinculado ao evento do Organizador B sem qualquer verificação de propriedade.

**Gravidade:** Alta  
**Solução:** Implementar verificações de propriedade em todas as rotas que manipulam recursos (`eventos`, `atividades`). O backend deve consultar o banco para confirmar que o recurso pertence ao usuário autenticado antes de permitir operações.

---

### ITEM 3 — EXPOSIÇÃO DE CHAVES E SEGREDOS

**Status:** Credenciais reais expostas. Vulnerável.

**Evidências no código:**

- `web/.env` (linhas 1-8):
  ```
  DB_HOST=localhost
  DB_USER=root
  DB_PASS=1704
  DB_NAME=LDS
  SESSION_SECRET=troque-este-segredo-em-producao-2026
  ```
  Senha do banco de dados (`1704`) e secret de sessão estão em texto plano no arquivo `.env`. Embora esteja no `.gitignore`, o arquivo existe fisicamente no servidor com credenciais reais. ❌ **Crítica.**
- `web/Frontend/organizador.html` (linha 111): `<p>◎ suporte@portalifce.com</p>` — email exposto.
- `web/Frontend/participante.html` (linha 106): `<p>✉ lfce31@gmail.com</p>` — email exposto.

**Cenário de exploração:**
Um atacante com acesso ao servidor (ou via backup/leitura de arquivo) obtém `DB_PASS=1704` e conecta diretamente ao MySQL como root, tendo controle total sobre o banco de dados.

**Gravidade:** Crítica  
**Solução:** Remover credenciais reais do `.env`, usar variáveis de ambiente do sistema ou um gerenciador de secrets (AWS Secrets Manager, HashiCorp Vault, etc.). Rotacionar a senha do banco e o SESSION_SECRET imediatamente.

---

### ITEM 4 — MANIPULAÇÃO DE PREÇOS E VALORES

**Status:** Não aplicável (N/A).

**Justificativa:** O projeto não possui sistema de pagamentos, preços de produtos, carrinho de compras ou transações financeiras. É um portal de visualização e cadastro de eventos acadêmicos. Não há campos de preço, valor, desconto ou total de compra.

**Gravidade:** N/A  
**Solução:** N/A

---

### ITEM 5 — QUANTIDADES NEGATIVAS E VALIDAÇÃO DE ENTRADAS

**Status:** Parcialmente implementado.

**Evidências no código:**

- `web/backend/controller.js` (linhas 371-385): `numero_vagas` validado como `Number.isInteger(vagas) && vagas < 1` → rejeita não-inteiros e negativos. ✅
- `web/backend/controller.js` (linhas 471-476): Mesmo validação para atividades. ✅
- `web/Frontend/js/criareventos.js` (linha 71): Validação frontend `arquivoImagem.size > LIMITE_IMAGEM_MB * 1024 * 1024`. ✅
- `web/Frontend/criareventos.html` (linha 77): `<input type="number" id="vagas" min="1">` — pode ser contornado no frontend. ⚠️
- Não há validação de estoque (não há sistema de inscrição/reserva de vagas que consuma estoque).
- Não há validação de valores decimais excessivamente grandes em campos numéricos (embora não existam campos financeiros).

**Cenário de exploração:**
Um atacante envia `numero_vagas=-999999` ou `numero_vagas=999999999999` via requisição direta (bypassing o frontend). O backend valida `vagas < 1` (rejeita negativos) mas não define um limite máximo razoável, permitindo valores absurdos.

**Gravidade:** Média  
**Solução:** Adicionar limite máximo para `numero_vagas` (ex: 10.000) no backend. Implementar validação de tipos e ranges para todos os campos numéricos.

---

### ITEM 6 — FALSIFICAÇÃO DE PAGAMENTOS

**Status:** Não aplicável (N/A).

**Justificativa:** Não há sistema de pagamentos, webhooks de pagamento, ou marcação de pedidos como "pago" no projeto.

**Gravidade:** N/A  
**Solução:** N/A

---

### ITEM 7 — ABUSO DE CUPONS E DESCONTOS

**Status:** Não aplicável (N/A).

**Justificativa:** Não há sistema de cupons, descontos ou códigos promocionais no projeto.

**Gravidade:** N/A  
**Solução:** N/A

---

### ITEM 8 — ESCALA DE PRIVILÉGIOS NO CADASTRO

**Status:** Implementado corretamente no backend, mas sem controle de quem pode criar organizadores.

**Evidências no código:**

- `web/backend/controller.js` (linhas 40-99): `POST /cadastrar-participante` insere apenas campos específicos na tabela `participante`. Não aceita campos de role, isAdmin, permissions. ✅
- `web/backend/controller.js` (linhas 104-163): `POST /cadastrar-organizador` insere na tabela `administrador`. Não aceita campos de privilégio. ✅
- Não há mass assignment — apenas campos explicitamente listados são inseridos. ✅
- ❌ **Falta:** Qualquer usuário (autenticado ou não) pode acessar `/cadastrar-organizador` e criar uma conta de organizador. Não há verificação de que apenas organizadores existentes podem criar novos organizadores.

**Cenário de exploração:**
Um atacante acessa diretamente `cadastroOrg.html` (ou envia requisição para `/cadastrar-organizador`) e cria uma conta de organizador com privilégios de criação de eventos, sem qualquer autorização prévia.

**Gravidade:** Alta  
**Solução:** Restringir a criação de contas de organizador a usuários já autenticados com privilégios administrativos, ou implementar um fluxo de aprovação.

---

### ITEM 9 — AUTENTICAÇÃO E CÓDIGOS DE VERIFICAÇÃO

**Status:** Múltiplas falhas críticas.

**Evidências no código:**

- `web/backend/controller.js` (linhas 168-199): `POST /login` — **não há rate limiting**. Um atacante pode tentar milhares de combinações de matrícula/senha sem bloqueio. ❌
- `web/backend/controller.js` (linhas 168-199): Não há bloqueio de conta após N tentativas falhadas. ❌
- `web/backend/controller.js` (linhas 603-668): `POST /reset-senha` — não exige autenticação, não exige token, não expira, não há uso único. ❌ **Crítica.**
- `web/backend/server.js` (linhas 42-53): Sessão com `maxAge: 8 horas`, `httpOnly: true`, `sameSite: "lax"`. Mas **sem flag `secure`**. ❌
- `web/backend/controller.js` (linhas 201-211): `POST /logout` destrói a sessão. ✅
- `web/backend/services/autenticacao.js` (linhas 110-115): `gerarHash` valida senha mínima de 8 caracteres. ✅
- Não há OTP, 2FA, ou códigos de verificação. ❌
- Não há invalidação de sessão após alteração de senha. ❌

**Cenário de exploração:**
1. Ataque de força bruta: script automatizado tenta milhares de senhas para uma matrícula específica sem qualquer bloqueio.
2. Reset de senha: atacante redefine a senha de qualquer usuário via `/reset-senha` e assume a conta.

**Gravidade:** Crítica (rate limiting ausente) + Crítica (reset sem auth)  
**Solução:** Implementar rate limiting (ex: express-rate-limit) no login, bloqueio temporário de conta após 5 tentativas falhadas, exigir autenticação ou token de reset por email para `/reset-senha`, adicionar flag `secure` ao cookie em produção.

---

### ITEM 10 — PROMPT INJECTION E MANIPULAÇÃO DE IA

**Status:** Não aplicável (N/A).

**Justificativa:** O projeto não possui funcionalidades de inteligência artificial, LLMs, ou processamento de linguagem natural.

**Gravidade:** N/A  
**Solução:** N/A

---

### ITEM 11 — XSS (CROSS-SITE SCRIPTING)

**Status:** Baixo risco devido ao uso de `textContent`, mas falta CSP.

**Evidências no código:**

- `web/Frontend/js/participante.js` (linhas 66, 87): `titulo.textContent = ev.titulo || ""` e `p.appendChild(document.createTextNode(valor ?? ""))` — uso seguro de `textContent` e `createTextNode`, não `innerHTML`. ✅
- `web/Frontend/js/organizador.js`: Mesma abordagem segura. ✅
- ❌ **Não há Content Security Policy (CSP)** configurada no servidor.
- ❌ **Não há sanitização explícita** de entrada — depende exclusivamente do `textContent` no frontend.
- `web/backend/upload.js` (linhas 16-21): Valida MIME type, mas arquivos servidos diretamente via `/uploads` podem incluir SVG com JavaScript embutido se o filtro de MIME for bypassado.

**Cenário de exploração:**
Se um atacante conseguir fazer upload de um arquivo `.svg` contendo JavaScript (bypassing o filtro de MIME type), e um usuário visualizar esse arquivo diretamente pelo navegador via `/uploads/arquivo.svg`, o JavaScript será executado no contexto do site.

**Gravidade:** Baixa (devido ao textContent) / Média (via upload de SVG)  
**Solução:** Implementar CSP headers, verificar assinatura real dos arquivos (magic bytes), servir arquivos de upload com `Content-Disposition: attachment` ou de um domínio separado.

---

### ITEM 12 — UPLOAD MALICIOSO DE ARQUIVOS

**Status:** Parcialmente implementado, com falhas.

**Evidências no código:**

- `web/backend/upload.js` (linhas 16-21): Lista de extensões permitidas baseada em MIME type (image/jpeg, image/png, image/webp, image/gif). ✅
- `web/backend/upload.js` (linhas 23-29): Arquivos renomeados com `crypto.randomUUID()` + extensão — protege contra path traversal. ✅
- `web/backend/upload.js` (linha 33): Limite de tamanho configurável (padrão 2 MB). ✅
- ❌ **Não há verificação de magic bytes** (assinatura real do arquivo). O código confia no `file.mimetype` enviado pelo cliente, que pode ser falsificado. Um arquivo malicioso com extensão `.jpg` mas conteúdo de script poderia passar se o MIME for manipulado.
- `web/backend/server.js` (linha 40): `app.use("/uploads", express.static(caminhoUploads))` — arquivos são servidos diretamente da pasta pública. ❌
- ❌ **Não há armazenamento fora da pasta pública.** Os arquivos ficam em `web/uploads/` e são acessíveis via URL pública.

**Cenário de exploração:**
Um atacante faz upload de um arquivo `.html` ou `.svg` com XSS, forçando o MIME type para `image/jpeg` na requisição multipart. O arquivo é aceito e servido via `/uploads/arquivo.jpg`. Quando um usuário acessa essa URL, o script é executado.

**Gravidade:** Média  
**Solução:** Verificar magic bytes (assinatura real) dos arquivos, armazenar uploads fora da pasta pública, servir com `Content-Disposition: attachment`, implementar antivírus ou scanner de conteúdo.

---

### ITEM 13 — EXPOSIÇÃO DE CÓDIGO E ARQUIVOS DO PROJETO

**Status:** Arquivos sensíveis expostos.

**Evidências no código:**

- `web/.env` (linhas 1-8): Contém `DB_PASS=1704` e `SESSION_SECRET`. Embora no `.gitignore`, existe fisicamente. ❌
- `web/backend/schema.sql` (linhas 80-84): Contém hashes de senha de exemplo comentados (mesmo comentados, expõem hashes bcrypt). ❌
- `web/backend/middlewares/erros.js` (linhas 59-62): Logs de erro no console com `console[nivel]`, que podem incluir detalhes internos em ambiente de produção. ⚠️
- `.gitignore` (linhas 1-58): Ignora `.env`, `node_modules/`, `web/uploads/`, logs, build. ✅ Boa prática.
- Não há backups, dumps SQL, ou arquivos de configuração de servidor visíveis na estrutura pública.

**Cenário de exploração:**
Um atacante que obtenha acesso ao sistema de arquivos do servidor lê o `.env` e obtém credenciais do banco de dados e secret de sessão.

**Gravidade:** Crítica (credenciais no .env)  
**Solução:** Remover credenciais do `.env` e usar variáveis de ambiente do sistema operacional ou secret manager. Remover ou comentar hashes de exemplo no `schema.sql`.

---

### ITEM 14 — ACESSO DIRETO AO BANCO DE DADOS E INJEÇÃO SQL

**Status:** Implementado corretamente (prepared statements).

**Evidências no código:**

- `web/backend/controller.js`: Todas as consultas usam parâmetros `?` (prepared statements do mysql2). ✅
  - Linha 52: `"INSERT INTO participante (...) VALUES (?, ?, ?, ?, ?)"`
  - Linha 36: `SELECT ... WHERE matricula = ? LIMIT 1`
  - Linha 390: `INSERT INTO eventos (...) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
- `web/backend/utils/consultas.js` (linha 18): `clausulaBusca` escapa caracteres especiais de LIKE (`\\%_`) e usa parâmetros `?`. ✅
- `web/backend/node_connectionBD.js` (linhas 5-13): Pool de conexões MySQL com credenciais do `.env`. ✅
- Não há concatenação de strings em SQL (exceto nomes de tabela em template literal na linha 299 do controller, mas vêm de whitelist controlada: `tipo === 'organizador' ? 'administrador' : 'participante'`). ✅

**Cenário de exploração:**
Não foi possível identificar SQL Injection devido ao uso consistente de prepared statements.

**Gravidade:** Não identificada  
**Solução:** Manter o uso de prepared statements. Validar nomes de tabela/coluna contra whitelist (já feito para `tipo`).

---

### ITEM 15 — ANÁLISE COMPLEMENTAR

| Item | Status | Evidência | Gravidade |
|------|--------|-----------|-----------|
| CSRF | ❌ Ausente | Nenhum token CSRF em formulários ou headers. Cookies de sessão são enviados automaticamente. | Alta |
| CORS | ⚠️ Não configurado | Express não configura CORS. Como o frontend é servido pelo mesmo backend, não é crítico, mas falta header `Access-Control-Allow-Origin` explícito. | Baixa |
| Autorização em APIs | ❌ Faltando | `/reset-senha` sem auth; `/eventos/:id/atividades` sem verificação de propriedade. | Alta |
| Gerenciamento de sessão | ⚠️ Parcial | Cookie httpOnly, sameSite=lax, maxAge 8h. Sem flag `secure`. Sem invalidação após mudança de senha. | Média |
| Headers de segurança | ❌ Ausentes | Sem CSP, X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security, Referrer-Policy. | Alta |
| Dependências vulneráveis | ⚠️ Não verificado | `npm audit` não executado. `express@^5.3.0`, `mysql2@^3.24.6`, `bcrypt@^6.0.0` — versões recentes, mas não auditadas. | Baixa |
| Stack traces | ✅ Não expostos | O tratador de erros não envia stack traces para o cliente. Logs no servidor podem conter detalhes. | Baixa |
| Logs de auditoria | ❌ Ausentes | Apenas `console.error` para erros. Não há log de quem acessou/modificou o quê. | Baixa |
| Configuração produção | ⚠️ Insegura | `SESSION_SECRET` com valor óbvio no `.env`. `DB_PASS` fraco (`1704`). Sem HTTPS forçado. | Média |

---

## 5. METODOLOGIA DE EXECUÇÃO UTILIZADA

Conforme exigido pelo prompt, a auditoria seguiu os seguintes passos:

1. ✅ **Análise de toda a arquitetura** — frontend, backend, banco de dados identificados.
2. ✅ **Identificação de mecanismos de autenticação/autorização** — express-session, middlewares `exigirLogin` e `exigirOrganizador`, auth-guard no frontend.
3. ✅ **Exame de rotas e endpoints** — todos os 10+ endpoints mapeados e analisados.
4. ✅ **Análise de modelos e permissões do banco** — schema.sql examinado, tabelas `participante`, `administrador`, `eventos`, `atividades`.
5. ✅ **Identificação de pontos de entrada de dados externos** — formulários de cadastro, login, upload, reset de senha, criação de eventos/atividades.
6. ✅ **Elaboração de lista de vulnerabilidades potenciais** — 12 vulnerabilidades identificadas.
7. ⚠� **Testes controlados** — Não executados (o banco de dados MySQL não está rodando localmente e não há ambiente de teste configurado). Os testes foram baseados em análise estática do código-fonte.

---

## 6. RELATÓRIO FINAL

### 6.1 Quantidade de Vulnerabilidades Identificadas

**12 vulnerabilidades** no total.

### 6.2 Classificação de Gravidade

| Gravidade | Quantidade |
|-----------|------------|
| Crítica | 4 |
| Alta | 3 |
| Média | 3 |
| Baixa | 2 |

### 6.3 Vulnerabilidades Corrigidas

**0** — Nenhuma vulnerabilidade foi corrigida (este documento é apenas de análise, conforme solicitado: "n precisa alterar nada do projeto, apenas o analise").

### 6.4 Vulnerabilidades Ainda Existentes

**12** — Todas as vulnerabilidades identificadas ainda estão presentes no código.

### 6.5 Arquivos Modificados

**Nenhum** — Nenhum arquivo foi alterado.

### 6.6 Melhorias Implementadas

**Nenhuma** — Este é um relatório de análise, não de implementação.

### 6.7 Testes Executados e Resultados

Não foram executados testes dinâmicos (ambiente de banco de dados não disponível localmente). A auditoria foi baseada em **análise estática de código-fonte (SAST)** de todos os arquivos do projeto.

### 6.8 Recomendações Adicionais

1. Implementar **rate limiting** (express-rate-limit) em `/login` e `/reset-senha`.
2. Implementar **bloqueio de conta temporário** após 5 tentativas de login falhadas.
3. Adicionar middleware de autenticação em `/reset-senha` e verificar propriedade da matrícula.
4. Implementar **verificação de propriedade** em `/eventos`, `/atividades`, e rotas relacionadas.
5. Adicionar **headers de segurança**: CSP, X-Frame-Options, X-Content-Type-Options, Strict-Transport-Security, Referrer-Policy.
6. Implementar **proteção CSRF** (sincronizer token pattern ou SameSite=strict).
7. Adicionar flag `secure` ao cookie de sessão em produção (HTTPS).
8. Verificar **magic bytes** em uploads de arquivos, não confiar apenas no MIME type.
9. Armazenar uploads **fora da pasta pública** e servir com `Content-Disposition: attachment`.
10. Remover credenciais do `.env` e usar **variáveis de ambiente do sistema** ou secret manager.
11. Rotacionar imediatamente `DB_PASS` e `SESSION_SECRET`.
12. Implementar **logs de auditoria** para ações críticas (login, reset de senha, criação de eventos).
13. Executar `npm audit` e manter dependências atualizadas.
14. Implementar **limite máximo** para `numero_vagas` (ex: 10.000).

### 6.9 Riscos que Exigem Atenção Antes da Publicação

Os seguintes riscos **bloqueiam a publicação em produção** até serem corrigidos:

1. **Redefinição de senha sem autenticação** — permite sequestro de qualquer conta.
2. **Credenciais expostas no `.env`** — permite acesso direto ao banco de dados como root.
3. **Ausência de rate limiting** — permite força bruta ilimitada em contas de usuário.
4. **Ausência de verificação de propriedade** — permite acesso a dados de outros usuários/organizadores.

---

## 7. ASSINATURA DO AUDITOR

Este relatório foi produzido com base em análise estática do código-fonte do projeto Portal IFCE Eventos (LDS), localizado em `C:\Users\emnlv\Desktop\Projeto-LDS`. Nenhum arquivo do projeto foi modificado durante esta auditoria.

**Conclusão:** O projeto apresenta uma base técnica sólida em algumas áreas (prepared statements, upload seguro com UUID, senhas com bcrypt), mas possui falhas críticas de controle de acesso e autenticação que devem ser corrigidas antes de qualquer disponibilização pública.
