# Arquitetura da Solução – AlunosTech Hub

## 1. Visão de Alto Nível

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│  Cliente Web /  │────▶│  AlunosTech API  │────▶│  SQL Server     │
│  Mobile / Outros│     │  (ASP.NET Core)  │     │  (AlunosTechHub)│
└─────────────────┘     └──────────────────┘     └─────────────────┘
                               │
                               ▼
                        ┌──────────────────┐
                        │  Azure / Cloud   │
                        │  (Containers)    │
                        └──────────────────┘
```

## 2. Camadas

1. **Apresentação / Consumo** – Qualquer cliente HTTP (Swagger, frontend futuro, mobile)
2. **API (Application)** – Minimal APIs + Services + JWT
3. **Domínio / Dados** – Entities + EF Core + Stored Procedures
4. **Infraestrutura** – Docker, SQL Server, CI/CD, Cloud

## 3. Padrões utilizados

- Clean-ish Architecture (separação Services / Data / Models)
- Repository implícito via EF Core + Services
- Dependency Injection nativa do ASP.NET Core
- JWT Stateless Authentication
- Infrastructure as Code (Docker + pipeline)

## 4. Escalabilidade

- API stateless → horizontal scaling fácil
- SQL Server com índices otimizados
- Pronto para Azure SQL + Container Apps / AKS
- Health checks para orquestradores

## 5. Segurança

- Autenticação JWT
- Autorização por roles
- Auditoria automática via Triggers
- Secrets via environment variables
- Container com usuário não-root
