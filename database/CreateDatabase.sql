-- AlunosTech Hub – Criação do banco e tabelas (idempotente)
SET NOCOUNT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE master;
GO

IF DB_ID(N'AlunosTechHub') IS NULL
BEGIN
    CREATE DATABASE AlunosTechHub;
    PRINT 'Banco AlunosTechHub criado.';
END
ELSE
    PRINT 'Banco AlunosTechHub já existe.';
GO

USE AlunosTechHub;
GO

SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

-- Usuarios
IF OBJECT_ID(N'dbo.Usuarios', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Usuarios
    (
        Id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Nome            NVARCHAR(150) NOT NULL,
        Email           NVARCHAR(200) NOT NULL,
        SenhaHash       NVARCHAR(255) NOT NULL,
        Role            NVARCHAR(50)  NOT NULL CONSTRAINT DF_Usuarios_Role DEFAULT N'Colaborador',
        Ativo           BIT           NOT NULL CONSTRAINT DF_Usuarios_Ativo DEFAULT 1,
        FotoPerfil      NVARCHAR(MAX) NULL,
        GestorId        INT           NULL,
        ClienteId       INT           NULL,
        DataCriacao     DATETIME2     NOT NULL CONSTRAINT DF_Usuarios_DataCriacao DEFAULT SYSUTCDATETIME(),
        DataAtualizacao DATETIME2     NULL,
        CONSTRAINT UQ_Usuarios_Email UNIQUE (Email)
    );
    PRINT 'Tabela Usuarios criada.';
END
ELSE
BEGIN
    IF COL_LENGTH('dbo.Usuarios', 'FotoPerfil') IS NULL
        ALTER TABLE dbo.Usuarios ADD FotoPerfil NVARCHAR(MAX) NULL;
    IF COL_LENGTH('dbo.Usuarios', 'GestorId') IS NULL
        ALTER TABLE dbo.Usuarios ADD GestorId INT NULL;
    IF COL_LENGTH('dbo.Usuarios', 'ClienteId') IS NULL
        ALTER TABLE dbo.Usuarios ADD ClienteId INT NULL;
    PRINT 'Tabela Usuarios já existia (colunas verificadas).';
END
GO

-- Clientes
IF OBJECT_ID(N'dbo.Clientes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Clientes
    (
        Id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        Nome            NVARCHAR(200) NOT NULL,
        CNPJ            NVARCHAR(14)  NULL,
        Email           NVARCHAR(200) NULL,
        Telefone        NVARCHAR(20)  NULL,
        Endereco        NVARCHAR(300) NULL,
        Ativo           BIT           NOT NULL CONSTRAINT DF_Clientes_Ativo DEFAULT 1,
        DataCriacao     DATETIME2     NOT NULL CONSTRAINT DF_Clientes_DataCriacao DEFAULT SYSUTCDATETIME(),
        DataAtualizacao DATETIME2     NULL
    );
    PRINT 'Tabela Clientes criada.';
END
GO

-- Índice filtrado exige QUOTED_IDENTIFIER ON (batch separado)
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO
IF OBJECT_ID(N'dbo.Clientes', N'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'UX_Clientes_CNPJ' AND object_id = OBJECT_ID(N'dbo.Clientes'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX UX_Clientes_CNPJ
        ON dbo.Clientes(CNPJ)
        WHERE CNPJ IS NOT NULL;
    PRINT 'Índice UX_Clientes_CNPJ criado.';
END
GO

IF OBJECT_ID(N'dbo.Usuarios', N'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_Usuarios_ClienteEmpresa')
BEGIN
    ALTER TABLE dbo.Usuarios
        ADD CONSTRAINT FK_Usuarios_ClienteEmpresa
        FOREIGN KEY (ClienteId) REFERENCES dbo.Clientes(Id);
END
GO

IF OBJECT_ID(N'dbo.Usuarios', N'U') IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = N'FK_Usuarios_Gestor')
BEGIN
    ALTER TABLE dbo.Usuarios
        ADD CONSTRAINT FK_Usuarios_Gestor
        FOREIGN KEY (GestorId) REFERENCES dbo.Usuarios(Id);
END
GO

-- Projetos
IF OBJECT_ID(N'dbo.Projetos', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Projetos
    (
        Id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ClienteId       INT           NOT NULL,
        Nome            NVARCHAR(200) NOT NULL,
        Descricao       NVARCHAR(MAX) NULL,
        Status          NVARCHAR(50)  NOT NULL CONSTRAINT DF_Projetos_Status DEFAULT N'Planejado',
        DataInicio      DATE          NULL,
        DataFimPrevista DATE          NULL,
        DataFimReal     DATE          NULL,
        ResponsavelId   INT           NULL,
        DataCriacao     DATETIME2     NOT NULL CONSTRAINT DF_Projetos_DataCriacao DEFAULT SYSUTCDATETIME(),
        DataAtualizacao DATETIME2     NULL,
        CONSTRAINT FK_Projetos_Clientes FOREIGN KEY (ClienteId) REFERENCES dbo.Clientes(Id),
        CONSTRAINT FK_Projetos_Responsavel FOREIGN KEY (ResponsavelId) REFERENCES dbo.Usuarios(Id)
    );
    PRINT 'Tabela Projetos criada.';
END
GO

-- ProjetoMembros
IF OBJECT_ID(N'dbo.ProjetoMembros', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ProjetoMembros
    (
        ProjetoId INT NOT NULL,
        UsuarioId INT NOT NULL,
        CONSTRAINT PK_ProjetoMembros PRIMARY KEY (ProjetoId, UsuarioId),
        CONSTRAINT FK_ProjetoMembros_Projeto FOREIGN KEY (ProjetoId) REFERENCES dbo.Projetos(Id) ON DELETE CASCADE,
        CONSTRAINT FK_ProjetoMembros_Usuario FOREIGN KEY (UsuarioId) REFERENCES dbo.Usuarios(Id)
    );
    PRINT 'Tabela ProjetoMembros criada.';
END
GO

-- Tarefas
IF OBJECT_ID(N'dbo.Tarefas', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Tarefas
    (
        Id              INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        ProjetoId       INT           NOT NULL,
        Titulo          NVARCHAR(200) NOT NULL,
        Descricao       NVARCHAR(MAX) NULL,
        Status          NVARCHAR(50)  NOT NULL CONSTRAINT DF_Tarefas_Status DEFAULT N'Pendente',
        Prioridade      TINYINT       NOT NULL CONSTRAINT DF_Tarefas_Prioridade DEFAULT 2,
        ResponsavelId   INT           NULL,
        DataCriacao     DATETIME2     NOT NULL CONSTRAINT DF_Tarefas_DataCriacao DEFAULT SYSUTCDATETIME(),
        DataConclusao   DATETIME2     NULL,
        DataAtualizacao DATETIME2     NULL,
        CONSTRAINT FK_Tarefas_Projetos FOREIGN KEY (ProjetoId) REFERENCES dbo.Projetos(Id),
        CONSTRAINT FK_Tarefas_Responsavel FOREIGN KEY (ResponsavelId) REFERENCES dbo.Usuarios(Id)
    );
    PRINT 'Tabela Tarefas criada.';
END
GO

-- Auditoria
IF OBJECT_ID(N'dbo.Auditoria', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Auditoria
    (
        Id            BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
        UsuarioId     INT           NULL,
        Acao          NVARCHAR(50)  NOT NULL,
        Tabela        NVARCHAR(100) NOT NULL,
        RegistroId    INT           NULL,
        DadosAntigos NVARCHAR(MAX) NULL,
        DadosNovos    NVARCHAR(MAX) NULL,
        DataHora      DATETIME2     NOT NULL CONSTRAINT DF_Auditoria_DataHora DEFAULT SYSUTCDATETIME(),
        IpOrigem      NVARCHAR(50)  NULL
    );
    PRINT 'Tabela Auditoria criada.';
END
GO

PRINT 'CreateDatabase concluído.';
GO
