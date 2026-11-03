-- Functions e Triggers

USE AlunosTechHub;
GO

-- Function: calcula percentual de conclusão de um projeto
CREATE OR ALTER FUNCTION dbo.fn_PercentualConclusaoProjeto (@ProjetoId INT)
RETURNS DECIMAL(5,2)
AS
BEGIN
    DECLARE @Total INT, @Concluidas INT, @Percentual DECIMAL(5,2);

    SELECT @Total = COUNT(*) FROM dbo.Tarefas WHERE ProjetoId = @ProjetoId;
    SELECT @Concluidas = COUNT(*) FROM dbo.Tarefas WHERE ProjetoId = @ProjetoId AND Status = 'Concluida';

    IF @Total = 0
        SET @Percentual = 0;
    ELSE
        SET @Percentual = CAST(@Concluidas AS DECIMAL(5,2)) / @Total * 100;

    RETURN @Percentual;
END
GO

-- Function: retorna descrição da prioridade
CREATE OR ALTER FUNCTION dbo.fn_DescricaoPrioridade (@Prioridade TINYINT)
RETURNS NVARCHAR(20)
AS
BEGIN
    RETURN CASE @Prioridade
        WHEN 1 THEN 'Alta'
        WHEN 2 THEN 'Média'
        WHEN 3 THEN 'Baixa'
        ELSE 'Desconhecida'
    END;
END
GO

-- TRIGGERS DE AUDITORIA

-- Trigger de auditoria para Clientes
CREATE OR ALTER TRIGGER trg_Clientes_Auditoria
ON dbo.Clientes
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    -- INSERT
    INSERT INTO dbo.Auditoria (Acao, Tabela, RegistroId, DadosNovos)
    SELECT 'INSERT', 'Clientes', i.Id,
           (SELECT i.Id, i.Nome, i.CNPJ, i.Email, i.Ativo FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM inserted i
    WHERE NOT EXISTS (SELECT 1 FROM deleted);

    -- UPDATE
    INSERT INTO dbo.Auditoria (Acao, Tabela, RegistroId, DadosAntigos, DadosNovos)
    SELECT 'UPDATE', 'Clientes', i.Id,
           (SELECT d.Id, d.Nome, d.CNPJ, d.Email, d.Ativo FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
           (SELECT i.Id, i.Nome, i.CNPJ, i.Email, i.Ativo FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM inserted i
    INNER JOIN deleted d ON d.Id = i.Id;

    -- DELETE
    INSERT INTO dbo.Auditoria (Acao, Tabela, RegistroId, DadosAntigos)
    SELECT 'DELETE', 'Clientes', d.Id,
           (SELECT d.Id, d.Nome, d.CNPJ, d.Email, d.Ativo FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM deleted d
    WHERE NOT EXISTS (SELECT 1 FROM inserted);
END
GO

-- Trigger de auditoria para Projetos
CREATE OR ALTER TRIGGER trg_Projetos_Auditoria
ON dbo.Projetos
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    INSERT INTO dbo.Auditoria (Acao, Tabela, RegistroId, DadosNovos)
    SELECT 'INSERT', 'Projetos', i.Id,
           (SELECT i.Id, i.Nome, i.ClienteId, i.Status FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM inserted i
    WHERE NOT EXISTS (SELECT 1 FROM deleted);

    INSERT INTO dbo.Auditoria (Acao, Tabela, RegistroId, DadosAntigos, DadosNovos)
    SELECT 'UPDATE', 'Projetos', i.Id,
           (SELECT d.Id, d.Nome, d.Status FOR JSON PATH, WITHOUT_ARRAY_WRAPPER),
           (SELECT i.Id, i.Nome, i.Status FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM inserted i
    INNER JOIN deleted d ON d.Id = i.Id;

    INSERT INTO dbo.Auditoria (Acao, Tabela, RegistroId, DadosAntigos)
    SELECT 'DELETE', 'Projetos', d.Id,
           (SELECT d.Id, d.Nome, d.Status FOR JSON PATH, WITHOUT_ARRAY_WRAPPER)
    FROM deleted d
    WHERE NOT EXISTS (SELECT 1 FROM inserted);
END
GO

PRINT 'Functions e Triggers criados com sucesso.';
GO
