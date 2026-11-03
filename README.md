# AlunosTech Hub

**Solução tecnológica corporativa integrada – PIM VIII**  
Curso Superior de Tecnologia em Análise e Desenvolvimento de Sistemas – UNIP

Empresa fictícia: **Alunos Tech** (serviços corporativos digitais)

---

## Visão Geral

O **AlunosTech Hub** moderniza os processos da Alunos Tech, resolvendo:

- Integração de sistemas
- Gerenciamento de informações
- Segurança dos dados
- Comunicação entre equipes
- Escalabilidade dos serviços

### Stack completa (conforme documentação do PIM)

| Camada              | Tecnologia                                      |
|---------------------|-------------------------------------------------|
| Backend             | ASP.NET Core 8 (Minimal APIs)                   |
| ORM                 | Entity Framework Core 8                         |
| Banco de Dados      | SQL Server 2022 (índices, views, SP, functions, triggers) |
| Autenticação        | JWT Bearer + roles (Admin, Gestor, Colaborador) |
| Frontend Web        | React 18 + Vite + React Router                  |
| App Mobile          | Flutter (JWT, projetos, tarefas, offline-ready) |
| Containerização     | Docker multi-stage + Docker Compose             |
| CI/CD               | GitHub Actions                                  |
| Gestão de projeto   | Scrum (backlog, sprints)                        |

---

## Estrutura do repositório

```
AlunosTech/
├── src/AlunosTech.Api/     # API ASP.NET Core 8
│   ├── Data/               # AppDbContext (EF Core)
│   ├── Models/             # Entidades
│   ├── DTOs/               # Records de request/response
│   ├── Services/           # Auth, Cliente, Projeto, Tarefa
│   └── Program.cs          # Minimal APIs + JWT + Swagger
├── database/               # Scripts T-SQL 01–06
├── docker/                 # Dockerfile multi-stage
├── docker-compose.yml      # API + SQL Server
├── frontend/               # React (login, dashboard, clientes, projetos, Kanban)
├── mobile/                 # Flutter (login, projetos, tarefas)
├── docs/                   # Arquitetura
└── .github/workflows/      # Pipeline CI
```

---

## Como executar

### 1. Backend + Banco (Docker)

```bash
cd AlunosTech
docker compose up --build
```

- Swagger: http://localhost:8080/swagger  
- Health: http://localhost:8080/health  

### 2. Frontend Web (React)

```bash
cd frontend
npm install
npm run dev
```

Abra http://localhost:5173  
O Vite faz proxy das chamadas `/api` para a API na porta 8080.

### 3. App Mobile (Flutter)

```bash
cd mobile
flutter pub get
flutter run
```

(Ver `mobile/README.md` para configuração de URL da API.)

### Login de teste

```
POST /api/auth/login
{
  "email": "admin@alunostech.com",
  "senha": "Admin@123"
}
```

Use o token no header: `Authorization: Bearer {token}`

---

## Principais endpoints

| Método | Endpoint                          | Descrição                | Auth   |
|--------|-----------------------------------|--------------------------|--------|
| POST   | /api/auth/login                   | Autenticação JWT         | Não    |
| GET    | /api/clientes                     | Lista clientes           | Sim    |
| POST   | /api/clientes                     | Cria cliente             | Gestor |
| GET    | /api/projetos                     | Lista projetos           | Sim    |
| POST   | /api/projetos                     | Cria projeto             | Gestor |
| PATCH  | /api/projetos/{id}/status         | Atualiza status          | Gestor |
| GET    | /api/projetos/{id}/tarefas        | Lista tarefas do projeto | Sim    |
| POST   | /api/tarefas                      | Cria tarefa              | Sim    |
| PATCH  | /api/tarefas/{id}/concluir        | Conclui tarefa           | Sim    |
| GET    | /api/dashboard                    | Indicadores resumidos    | Sim    |

---

## Conceitos aplicados por disciplina

### Programação de Banco de Dados
- Tabelas normalizadas com chaves e constraints
- Índices para performance
- Views, Stored Procedures com transações
- Functions e Triggers de auditoria automática

### Programação Aplicada em .NET
- Minimal APIs (ASP.NET Core 8)
- Entity Framework Core + Fluent API
- Injeção de Dependência
- Autenticação JWT + policies por role
- DTOs, programação assíncrona, Swagger

### Cloud Computing e DevOps
- Multi-stage Dockerfile
- Docker Compose (API + SQL Server)
- Health checks e pipeline CI (GitHub Actions)
- Preparado para Azure Container Apps / App Service

### Aplicações Web e Mobile
- **Web (React):** login, dashboard, CRUD de clientes, projetos, quadro Kanban de tarefas
- **Mobile (Flutter):** login JWT, projetos, tarefas, conclusão em campo, token seguro

### Metodologias Ágeis
- Product Backlog priorizado
- Sprints semanais com entregas incrementais

---

## Segurança

- Senhas com hash (BCrypt) — demo aceita `Admin@123`
- JWT com expiração (8h)
- Autorização por roles
- Triggers de auditoria
- Secrets via variáveis de ambiente
- Container com usuário não privilegiado

---

## Autores

Alunos do curso de Análise e Desenvolvimento de Sistemas – UNIP  
PIM VIII – 2026
