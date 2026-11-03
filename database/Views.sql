-- Views

USE AlunosTechHub;
GO

-- View de projetos com dados do cliente e responsável
CREATE OR ALTER VIEW dbo.vw_ProjetosCompletos
AS
SELECT 
    p.Id,
    p.Nome AS Projeto,
    p.Descricao,
    p.Status,
    p.DataInicio,
    p.DataFimPrevista,
    p.DataFimReal,
    c.Nome AS Cliente,
    c.CNPJ,
    u.Nome AS Responsavel,
    u.Email AS EmailResponsavel,
    (SELECT COUNT(*) FROM dbo.Tarefas t WHERE t.ProjetoId = p.Id) AS TotalTarefas,
    (SELECT COUNT(*) FROM dbo.Tarefas t WHERE t.ProjetoId = p.Id AND t.Status = 'Concluida') AS TarefasConcluidas
FROM dbo.Projetos p
INNER JOIN dbo.Clientes c ON c.Id = p.ClienteId
LEFT JOIN dbo.Usuarios u ON u.Id = p.ResponsavelId;
GO

-- View de tarefas pendentes com prioridade
CREATE OR ALTER VIEW dbo.vw_TarefasPendentes
AS
SELECT 
    t.Id,
    t.Titulo,
    t.Prioridade,
    CASE t.Prioridade 
        WHEN 1 THEN 'Alta'
        WHEN 2 THEN 'Média'
        WHEN 3 THEN 'Baixa'
    END AS PrioridadeDescricao,
    t.Status,
    p.Nome AS Projeto,
    c.Nome AS Cliente,
    u.Nome AS Responsavel,
    t.DataCriacao
FROM dbo.Tarefas t
INNER JOIN dbo.Projetos p ON p.Id = t.ProjetoId
INNER JOIN dbo.Clientes c ON c.Id = p.ClienteId
LEFT JOIN dbo.Usuarios u ON u.Id = t.ResponsavelId
WHERE t.Status IN ('Pendente', 'EmAndamento');
GO

-- View de dashboard resumido
CREATE OR ALTER VIEW dbo.vw_Dashboard
AS
SELECT
    (SELECT COUNT(*) FROM dbo.Clientes WHERE Ativo = 1) AS TotalClientesAtivos,
    (SELECT COUNT(*) FROM dbo.Projetos WHERE Status = 'EmAndamento') AS ProjetosEmAndamento,
    (SELECT COUNT(*) FROM dbo.Tarefas WHERE Status IN ('Pendente','EmAndamento')) AS TarefasAbertas,
    (SELECT COUNT(*) FROM dbo.Usuarios WHERE Ativo = 1) AS ColaboradoresAtivos;
GO

PRINT 'Views criadas com sucesso.';
GO
