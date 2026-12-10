# Portal IFCE Eventos (PIFE)

Plataforma web para divulgação, inscrição e gestão de eventos do IFCE – Campus Cedro.
O projeto é uma aplicação **Node/Express + MySQL**: o Express serve o frontend e a API no mesmo processo.

---

## Funcionalidades

### Participante
- Cadastro e login com matrícula;
- Visualização e busca de eventos com paginação;
- Inscrição/cancelamento em eventos e atividades;
- Acompanhamento das próprias inscrições;
- Situação temporal dos eventos (“Ainda vai ocorrer”, “Acontecendo agora”, “Já ocorreu”);
- Certificado de participação dinâmico, disponível após o término do evento, com nome do participante, evento, data, duração e organizador;
- Foto de perfil e redefinição de senha.

### Organizador
- Solicitação de criação de eventos (sujeita à aprovação de um administrador);
- Cadastro de atividades vinculadas a eventos;
- Edição/exclusão de eventos e atividades sob sua responsabilidade;
- Validação de presença;
- Relatórios (geral, de eventos e de usuários, com filtro por data e exportação CSV).

### Administrador
- Aprovação ou reprovação (com justificativa) de solicitações de criação de eventos;
- Gestão de eventos, atividades e administradores;
- Promoção de organizadores a administradores;
- Painel com eventos recentes, solicitações pendentes e perfil.

---

## Tecnologias

| Camada | Tecnologia |
| --- | --- |
| Backend | Node.js, Express 5, MySQL (`mysql2`) |
| Autenticação | `express-session` com sessões persistidas no MySQL, senhas com bcrypt em worker threads |
| Uploads | Cloudinary (nuvem) com fallback para `web/uploads/` |
| Frontend | HTML, CSS e JavaScript puro (sem framework) |
| Segurança | Middlewares de permissão por perfil, rate limiting no login, cookies `Secure` em produção |

---

## Estrutura do projeto

```
.
├── web/
│   ├── Frontend/            # páginas, CSS e JS (dashboard, eventos, perfil, modal)
│   │   ├── css/
│   │   ├── js/
│   │   └── assets/
│   ├── backend/             # servidor, controller, autenticação, banco e schema
│   │   ├── controller.js    # rotas da API
│   │   ├── server.js        # inicialização do Express
│   │   ├── schema.sql       # criação do banco e tabelas
│   │   └── migrate.sql      # atualizações de bancos existentes
│   └── uploads/             # imagens quando não se usa Cloudinary
├── novas telas/             # protótipos de interface
├── DEPLOY.md                # guia de hospedagem (Railway, Render, VPS/Docker)
└── .env.example             # modelo de variáveis de ambiente
```

---

## Como executar localmente

**Pré-requisitos:** Node.js 18+ e MySQL 8+.

```bash
git clone https://github.com/VictorEmanoel-SQl/PIFE.git
cd PIFE
npm install
cp .env.example .env          # no Windows: copy .env.example .env
```

1. Edite o `.env` com os dados do seu MySQL e uma `SESSION_SECRET` longa e aleatória.
2. Crie o banco e as tabelas:

```bash
mysql -u root -p < web/backend/schema.sql
```

3. Atualize um banco já existente (colunas `tipo_evento`, `presenca` etc.):

```bash
node web/backend/aplicar-migracao.js
```

> No Railway, faça o deploy do código e rode esse comando no **shell do serviço do app** (não no do MySQL): ele usa a mesma conexão do aplicativo, então funciona com `MYSQL_URL`/`DATABASE_URL`. Alternativamente, abra o MySQL do Railway em **Query** e rode `web/backend/migrate.sql`. A migração é idempotente — pode ser executada quantas vezes for preciso.

4. Inicie o servidor:

```bash
npm start          # ou: npm run dev (recarrega ao alterar arquivos)
```

5. Acesse `http://localhost:3000`.

> O primeiro administrador deve ser inserido manualmente na tabela `administrador` (com `nivel = 'admin'` e senha gerada com bcrypt), ou via fluxo de cadastro/promoção disponível no sistema.

### Imagens de eventos antigos

Se eventos cadastrados antes de uma atualização exibirem apenas a imagem padrão,
rode o diagnóstico (ele verifica se o arquivo indicado no banco existe em `web/uploads`):

```bash
node web/backend/reparar-imagens.js        # só diagnostica
node web/backend/reparar-imagens.js --fix  # normaliza os caminhos no banco
```

Eventos cujo arquivo não existe mais precisam ter a imagem reenviada na edição
ou ter o Cloudinary configurado. Em hospedagens como Railway/Render sem volume
persistente, os uploads locais são perdidos a cada deploy — configure
`CLOUDINARY_URL` (ou as três variáveis `CLOUDINARY_*`) antes de publicar.
Para parar os erros 404 das imagens antigas:

```bash
node web/backend/reparar-imagens.js --limpar
```

Isso remove do banco apenas os caminhos cujo arquivo não existe mais; a tela
passa a mostrar a imagem padrão sem tentar carregar a URL quebrada.

---

## Variáveis de ambiente

| Variável | Descrição |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` | Conexão com o MySQL (padrão: `localhost:3306`, banco `LDS`) |
| `PORT` | Porta do servidor (padrão: `3000`) |
| `SESSION_SECRET` | Chave de assinatura da sessão — trocar em produção |
| `NODE_ENV` | `production` ou `development` |
| `CLOUDINARY_URL` (ou `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`) | Upload de imagens na nuvem; sem elas, usa `web/uploads/` |
| `UPLOAD_MAX_MB` | Tamanho máximo de imagem (padrão: 2 MB) |
| `CACHE_TTL_MS`, `CACHE_MAX` | Cache de consultas |
| `LOGIN_TIMEOUT_MS`, `BCRYPT_WORKERS` | Timeout e paralelismo do login |

**Nunca commite o `.env`** — ele já está no `.gitignore`.

---

## Principais rotas da API

| Método | Rota | Descrição | Acesso |
| --- | --- | --- | --- |
| `GET` | `/sessao` | Dados da sessão atual | público |
| `POST` | `/cadastrar-participante`, `/cadastrar-organizador` | Cadastro | público |
| `POST` | `/login`, `/logout` | Autenticação | público / autenticado |
| `GET` | `/perfil` | Dados e foto do perfil | autenticado |
| `POST` | `/alterar-foto` | Atualizar foto de perfil | autenticado |
| `GET` | `/eventos`, `/eventos/:id` | Listar/buscar e detalhar eventos | autenticado / público na listagem |
| `POST`, `PUT`, `DELETE` | `/eventos` | Criar, editar e excluir eventos | organizador/admin |
| `GET`, `POST`, `DELETE` | `/atividades` | Atividades dos eventos | autenticado / organizador |
| `GET` | `/solicitacoes-evento` | Solicitações pendentes | admin |
| `POST` | `/solicitacoes-evento/:id/aprovar`, `.../rejeitar` | Aprovar/reprovar solicitação | admin |
| `POST`, `DELETE` | `/inscricoes` | Inscrever/cancelar em evento ou atividade | participante |
| `GET` | `/inscricoes/me` | Minhas inscrições | participante |
| `GET` | `/eventos/:id/inscricoes` | Inscritos no evento (validação de presença) | organizador/admin |
| `POST` | `/reset-senha` | Redefinição de senha | público |
| `GET`, `POST` | `/administradores` | Listar/adicionar administradores | admin |
| `PATCH` | `/administradores/:id/promover` | Promover a administrador | admin |

---

## Deploy

O guia completo (Railway, Render, VPS com Docker, Nginx/HTTPS e checklist de produção)
está em [DEPLOY.md](DEPLOY.md).

Resumo: configure as variáveis de ambiente, execute `web/backend/schema.sql` no banco,
use `npm install` como build e `npm start` como comando de inicialização. Em produção,
utilize HTTPS — o cookie de sessão é marcado como `Secure` quando `NODE_ENV=production`.

---

## Segurança

- Senhas armazenadas com hash bcrypt;
- Sessões no banco de dados (sobrevivent a reinícios e funcionam em múltiplas instâncias);
- Controle de acesso por perfil (`participante`, `organizador`, `admin`) no backend e no frontend;
- Limite de tamanho de upload e validação de tipo de imagem;
- `.env` e imagens enviadas por usuários fora do controle de versão.

---

## Desenvolvedores

Alisson · Ana Clara · João Vitor · Victor Emanoel

Projeto desenvolvido para o IFCE – Campus Cedro.
