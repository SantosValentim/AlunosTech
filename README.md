# AlunosTech Hub

**Solução tecnológica corporativa integrada **  

Empresa fictícia: **Alunos Tech** (serviços corporativos digitais)

---

## Visão geral

O **AlunosTech Hub** moderniza os processos da Alunos Tech, cobrindo:

- Gestão de **clientes (empresas)**, **projetos** e **tarefas** (Kanban)
- **Multi-empresa**: usuários da plataforma AlunosTech e usuários vinculados a clientes
- Papéis **Admin**, **Gestor** e **Colaborador** (permissões distintas)
- Autenticação **JWT**, API REST, web React e app **Flutter offline-first**
- Banco **SQL Server**, **Docker Compose** e pipeline **GitHub Actions**

---

## Stack

| Camada | Tecnologia |
| ----------------- | --------------------------------------------------------- |
| Backend | ASP.NET Core 8 (Minimal APIs) |
| ORM | Entity Framework Core 8 |
| Banco de Dados | SQL Server 2022 (scripts T-SQL + EnsureCreated/seed) |
| Autenticação | JWT Bearer + roles (Admin, Gestor, Colaborador) |
| Frontend Web | React 18 + Vite + React Router |
| App Mobile | Flutter (JWT, SQLite, fila offline, sync) |
| Containerização | Docker multi-stage + Docker Compose |
| CI/CD | GitHub Actions |
| Gestão de projeto | Scrum (backlog, sprints) |

---

## Estrutura do repositório

```
AlunosTech/
├── src/AlunosTech.Api/     # API ASP.NET Core 8
│   ├── Data/               # AppDbContext (EF Core)
│   ├── Models/             # Entidades
│   ├── DTOs/               # Records de request/response
│   ├── Services/           # Auth, Cliente, Projeto, Tarefa, Usuario
│   └── Program.cs          # Minimal APIs + JWT + Swagger + seed
├── database/               # Scripts T-SQL (01–06)
├── docker/                 # Dockerfile multi-stage
├── docker-compose.yml      # SQL Server + API
├── frontend/               # React (login, dashboard, clientes, projetos, usuários, Kanban)
├── mobile/                 # Flutter offline-first (login, projetos, tarefas, sync)
├── docs/                   # Arquitetura / deploy
└── .github/workflows/      # Pipeline CI
```

---

## Como executar

### 1. Backend + banco (Docker)

Na raiz do repositório:

```bash
docker compose up --build -d
```

Serviços:

| Serviço | URL / porta |
| -------- | ----------- |
| API | http://localhost:8080 |
| Swagger | http://localhost:8080/swagger |
| Health | http://localhost:8080/health |
| SQL Server | localhost:1433 |

Usuário SA (apenas ambiente local): `sa` / `AlunosTech@2026!`

> A API cria o banco (se necessário), o schema via EF (`EnsureCreated`) e o usuário **Admin** de seed.

### 2. Frontend web (React)

```bash
cd frontend
npm install
npm run dev
```

Abra **http://localhost:5173**  
O Vite faz proxy de `/api` para a API na porta **8080**.

### 3. App mobile (Flutter)

Emulador Android (API no Docker do PC):

```bash
cd mobile
flutter pub get
flutter run -d emulator-5554 --dart-define=API_URL=http://10.0.2.2:8080
```

- Emulador: `http://10.0.2.2:8080` aponta para o `localhost` do PC  
- Dispositivo físico: use o IP da máquina na rede (`--dart-define=API_URL=http://IP:8080`)  
- `AndroidManifest`: `android:usesCleartextTraffic="true"` (HTTP em desenvolvimento)

Detalhes: ver `mobile/README.md` (se existir).

### Login de teste

| Campo | Valor |
| ----- | ----- |
| E-mail | `admin@alunostech.com` |
| Senha | `Admin@123` |

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@alunostech.com",
  "senha": "Admin@123"
}
```

Use o token: `Authorization: Bearer {token}`

---

## Offline-first (mobile)

O app mobile segue o padrão **offline-first**:

1. **Primeiro login** exige rede (valida na API e grava JWT no aparelho).
2. **Reabertura do app** usa a sessão salva (**funciona offline**).
3. **Projetos/tarefas** ficam em **SQLite**; online a API atualiza o cache.
4. **Mudanças de status offline** vão para uma **fila** e são enviadas ao reconectar.

Para demonstrar: login online → usar o app → **não sair da conta** → desligar a rede → fechar e abrir o app → continuar na lista de projetos/tarefas.

---

## Principais endpoints

| Método | Endpoint | Descrição | Auth |
| ------ | -------------------------- | ------------------------ | ------ |
| POST | `/api/auth/login` | Autenticação JWT | Não |
| POST | `/api/auth/alterar-senha` | Altera senha do usuário logado | Sim |
| GET | `/api/dashboard` | Indicadores resumidos | Sim |
| GET/POST | `/api/clientes` | Lista / cria clientes | Sim (regras por role) |
| GET/POST | `/api/projetos` | Lista / cria projetos | Sim |
| PUT | `/api/projetos/{id}` | Atualiza projeto (membros, responsável) | Sim |
| PATCH | `/api/projetos/{id}/status` | Atualiza status do projeto | Sim |
| GET | `/api/projetos/{id}/tarefas` | Lista tarefas do projeto | Sim |
| POST | `/api/tarefas` | Cria tarefa | Sim |
| PATCH | `/api/tarefas/{id}/status` | Status (Pendente / EmAndamento / Concluida) + controle de conflito | Sim |
| PATCH | `/api/tarefas/{id}/concluir` | Conclui tarefa | Sim |
| DELETE | `/api/tarefas/{id}` | Exclui tarefa (Admin/Gestor/responsável) | Sim |
| GET/POST/PUT/DELETE | `/api/usuarios` | Gestão de contas (Admin) | Admin |

Swagger: **http://localhost:8080/swagger**

---

## Regras de negócio (resumo)

- **Admin (AlunosTech):** clientes, usuários, visão ampla da plataforma.
- **Gestor:** projetos e tarefas; associa colaboradores aos projetos.
- **Colaborador:** vê projetos em que é responsável ou membro; altera status de tarefas.
- Projeto **Concluído:** bloqueia criação/alteração de tarefas até reabrir o status.
- Tarefa em **Em andamento** pode colocar o projeto em andamento; conclusão do projeto é explícita (gestor/responsável).
- Atualização de status de tarefa pode enviar `expectedStatus` para detectar alteração feita por outro cliente (HTTP 409).

---

## Conceitos por disciplina

### Programação de Banco de Dados

- Tabelas com chaves e constraints  
- Scripts T-SQL (índices, views, procedures, functions, triggers) em `database/`  
- Seed controlado (Admin) na subida da API  

### Programação Aplicada em .NET

- Minimal APIs (ASP.NET Core 8)  
- EF Core + Fluent API  
- Injeção de dependência  
- JWT + autorização por role  
- DTOs e programação assíncrona  
- Swagger  

### Cloud Computing e DevOps

- Dockerfile multi-stage  
- Docker Compose (API + SQL Server)  
- Health checks  
- Pipeline CI (GitHub Actions)  
- Preparado para deploy em nuvem (ex.: Azure)  

### Aplicações Web e Mobile

- **Web (React):** login, dashboard, clientes, projetos, usuários, Kanban  
- **Mobile (Flutter):** login JWT, projetos, tarefas, cache SQLite, fila offline, sync  

### Metodologias Ágeis

- Product Backlog priorizado  
- Sprints com entregas incrementais  

---

## Segurança

- Senhas com **BCrypt** (ambiente de demo também aceita `Admin@123` nos usuários de seed)  
- JWT com expiração (8h)  
- Autorização por roles  
- Connection string e chave JWT via variáveis de ambiente no Compose  
- Container da API com configuração de produção  

**Não versionar** senhas reais de produção nem arquivos `.env` com segredos.

---

## CI/CD

Workflow em `.github/workflows/` (build/test da API; extensível para push de imagem e deploy).

---

## Autores

Alunos do curso de Análise e Desenvolvimento de Sistemas – UNIP  
PIM VIII – 2026  

Autor do relatório acadêmico (conforme materiais do projeto): Oliver Valentim Carvalho Santos – RA 2632071
