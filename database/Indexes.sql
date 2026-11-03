-- Índices para otimização (idempotente)
-- Índices filtrados exigem QUOTED_IDENTIFIER ON
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE AlunosTechHub;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Usuarios_Email' AND object_id = OBJECT_ID(N'dbo.Usuarios'))
    CREATE NONCLUSTERED INDEX IX_Usuarios_Email ON dbo.Usuarios(Email);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Usuarios_Role_Ativo' AND object_id = OBJECT_ID(N'dbo.Usuarios'))
    CREATE NONCLUSTERED INDEX IX_Usuarios_Role_Ativo ON dbo.Usuarios(Role, Ativo);
GO

SET QUOTED_IDENTIFIER ON;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Usuarios_ClienteId' AND object_id = OBJECT_ID(N'dbo.Usuarios'))
    CREATE NONCLUSTERED INDEX IX_Usuarios_ClienteId ON dbo.Usuarios(ClienteId) WHERE ClienteId IS NOT NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Projetos_ClienteId' AND object_id = OBJECT_ID(N'dbo.Projetos'))
    CREATE NONCLUSTERED INDEX IX_Projetos_ClienteId ON dbo.Projetos(ClienteId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Projetos_Status' AND object_id = OBJECT_ID(N'dbo.Projetos'))
    CREATE NONCLUSTERED INDEX IX_Projetos_Status ON dbo.Projetos(Status);
GO

SET QUOTED_IDENTIFIER ON;
GO
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Projetos_ResponsavelId' AND object_id = OBJECT_ID(N'dbo.Projetos'))
    CREATE NONCLUSTERED INDEX IX_Projetos_ResponsavelId ON dbo.Projetos(ResponsavelId) WHERE ResponsavelId IS NOT NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Tarefas_ProjetoId' AND object_id = OBJECT_ID(N'dbo.Tarefas'))
    CREATE NONCLUSTERED INDEX IX_Tarefas_ProjetoId ON dbo.Tarefas(ProjetoId);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Tarefas_Status' AND object_id = OBJECT_ID(N'dbo.Tarefas'))
    CREATE NONCLUSTERED INDEX IX_Tarefas_Status ON dbo.Tarefas(Status);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Auditoria_Tabela_Data' AND object_id = OBJECT_ID(N'dbo.Auditoria'))
    CREATE NONCLUSTERED INDEX IX_Auditoria_Tabela_Data ON dbo.Auditoria(Tabela, DataHora DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Clientes_CNPJ' AND object_id = OBJECT_ID(N'dbo.Clientes'))
BEGIN
    SET QUOTED_IDENTIFIER ON;
    CREATE UNIQUE NONCLUSTERED INDEX UX_Clientes_CNPJ ON dbo.Clientes(CNPJ) WHERE CNPJ IS NOT NULL;
END
GO

PRINT 'Índices verificados/criados.';
GO
