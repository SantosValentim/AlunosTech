-- Seed idempotente – dados de demonstração
USE AlunosTechHub;
GO

-- Usuário Admin: criado preferencialmente pelo Program.cs (BCrypt real).
-- Se a API ainda não rodou e a tabela está vazia, cria um placeholder.
-- A API aceita senha Admin@123 por fallback de demonstração.
IF NOT EXISTS (SELECT 1 FROM dbo.Usuarios WHERE Email = N'admin@alunostech.com')
BEGIN
    INSERT INTO dbo.Usuarios (Nome, Email, SenhaHash, Role, Ativo, ClienteId)
    VALUES
    (N'Administrador Sistema', N'admin@alunostech.com',
     N'$2a$11$placeholderSeedOnlyReplaceByApi', N'Admin', 1, NULL);
    PRINT 'Admin placeholder inserido (API fará hash BCrypt no primeiro start se necessário).';
END
ELSE
    PRINT 'Admin já existe – seed de usuário ignorado.';
GO

PRINT 'Seed concluído.';
GO
