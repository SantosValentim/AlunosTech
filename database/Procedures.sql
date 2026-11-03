-- Stored Procedures

USE AlunosTechHub;
GO

-- USUÁRIOS
CREATE OR ALTER PROCEDURE dbo.usp_Usuario_Inserir
    @Nome NVARCHAR(150),
    @Email NVARCHAR(200),
    @SenhaHash NVARCHAR(255),
    @Role NVARCHAR(50) = 'Colaborador',
    @Id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF EXISTS (SELECT 1 FROM dbo.Usuarios WHERE Email = @Email)
            THROW 50001, 'E-mail já cadastrado.', 1;

        INSERT INTO dbo.Usuarios (Nome, Email, SenhaHash, Role)
        VALUES (@Nome, @Email, @SenhaHash, @Role);

        SET @Id = SCOPE_IDENTITY();

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.usp_Usuario_ObterPorEmail
    @Email NVARCHAR(200)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, Nome, Email, SenhaHash, Role, Ativo, DataCriacao
    FROM dbo.Usuarios
    WHERE Email = @Email AND Ativo = 1;
END
GO

-- CLIENTES
CREATE OR ALTER PROCEDURE dbo.usp_Cliente_Inserir
    @Nome NVARCHAR(200),
    @CNPJ CHAR(14) = NULL,
    @Email NVARCHAR(200) = NULL,
    @Telefone NVARCHAR(20) = NULL,
    @Endereco NVARCHAR(300) = NULL,
    @Id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        INSERT INTO dbo.Clientes (Nome, CNPJ, Email, Telefone, Endereco)
        VALUES (@Nome, @CNPJ, @Email, @Telefone, @Endereco);

        SET @Id = SCOPE_IDENTITY();

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.usp_Cliente_Listar
    @Ativo BIT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT Id, Nome, CNPJ, Email, Telefone, Endereco, Ativo, DataCriacao
    FROM dbo.Clientes
    WHERE (@Ativo IS NULL OR Ativo = @Ativo)
    ORDER BY Nome;
END
GO

-- PROJETOS
CREATE OR ALTER PROCEDURE dbo.usp_Projeto_Inserir
    @ClienteId INT,
    @Nome NVARCHAR(200),
    @Descricao NVARCHAR(MAX) = NULL,
    @DataInicio DATE = NULL,
    @DataFimPrevista DATE = NULL,
    @ResponsavelId INT = NULL,
    @Id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.Clientes WHERE Id = @ClienteId AND Ativo = 1)
            THROW 50002, 'Cliente não encontrado ou inativo.', 1;

        INSERT INTO dbo.Projetos (ClienteId, Nome, Descricao, DataInicio, DataFimPrevista, ResponsavelId)
        VALUES (@ClienteId, @Nome, @Descricao, @DataInicio, @DataFimPrevista, @ResponsavelId);

        SET @Id = SCOPE_IDENTITY();

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.usp_Projeto_AtualizarStatus
    @Id INT,
    @Status NVARCHAR(50)
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        UPDATE dbo.Projetos
        SET Status = @Status,
            DataAtualizacao = SYSUTCDATETIME(),
            DataFimReal = CASE WHEN @Status = 'Concluido' THEN CAST(SYSUTCDATETIME() AS DATE) ELSE DataFimReal END
        WHERE Id = @Id;

        IF @@ROWCOUNT = 0
            THROW 50003, 'Projeto não encontrado.', 1;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

-- TAREFAS
CREATE OR ALTER PROCEDURE dbo.usp_Tarefa_Inserir
    @ProjetoId INT,
    @Titulo NVARCHAR(200),
    @Descricao NVARCHAR(MAX) = NULL,
    @Prioridade TINYINT = 2,
    @ResponsavelId INT = NULL,
    @Id INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        IF NOT EXISTS (SELECT 1 FROM dbo.Projetos WHERE Id = @ProjetoId)
            THROW 50004, 'Projeto não encontrado.', 1;

        INSERT INTO dbo.Tarefas (ProjetoId, Titulo, Descricao, Prioridade, ResponsavelId)
        VALUES (@ProjetoId, @Titulo, @Descricao, @Prioridade, @ResponsavelId);

        SET @Id = SCOPE_IDENTITY();

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

CREATE OR ALTER PROCEDURE dbo.usp_Tarefa_Concluir
    @Id INT
AS
BEGIN
    SET NOCOUNT ON;
    BEGIN TRY
        BEGIN TRANSACTION;

        UPDATE dbo.Tarefas
        SET Status = 'Concluida',
            DataConclusao = SYSUTCDATETIME(),
            DataAtualizacao = SYSUTCDATETIME()
        WHERE Id = @Id AND Status <> 'Concluida';

        IF @@ROWCOUNT = 0
            THROW 50005, 'Tarefa não encontrada ou já concluída.', 1;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END
GO

PRINT 'Stored Procedures criadas com sucesso.';
GO
