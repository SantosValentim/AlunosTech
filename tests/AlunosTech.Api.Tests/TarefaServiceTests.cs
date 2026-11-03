using AlunosTech.Api.Data;
using AlunosTech.Api.Models;
using AlunosTech.Api.Services;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace AlunosTech.Api.Tests;

/// Testes unitários do TarefaService (regras de status e projeto concluído).
/// Usa EF Core InMemory, não depende de SQL Server.
public class TarefaServiceTests
{
    private static async Task<(AppDbContext db, int tarefaAbertaId, int tarefaConcluidoProjetoId, int projetoAbertoId)> SeedAsync(string dbName)
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(dbName)
            .Options;
        var db = new AppDbContext(options);

        db.Clientes.Add(new Cliente { Nome = "Cliente Teste", Ativo = true });
        await db.SaveChangesAsync();

        var clienteId = db.Clientes.Select(c => c.Id).First();

        var projetoAberto = new Projeto
        {
            ClienteId = clienteId,
            Nome = "Projeto Aberto",
            Status = "Planejado"
        };
        var projetoConcluido = new Projeto
        {
            ClienteId = clienteId,
            Nome = "Projeto Concluído",
            Status = "Concluido"
        };
        db.Projetos.AddRange(projetoAberto, projetoConcluido);
        await db.SaveChangesAsync();

        var t1 = new Tarefa
        {
            ProjetoId = projetoAberto.Id,
            Titulo = "Tarefa aberta",
            Status = "Pendente",
            Prioridade = 2
        };
        var t2 = new Tarefa
        {
            ProjetoId = projetoConcluido.Id,
            Titulo = "Tarefa em projeto concluído",
            Status = "Pendente",
            Prioridade = 2
        };
        db.Tarefas.AddRange(t1, t2);
        await db.SaveChangesAsync();

        return (db, t1.Id, t2.Id, projetoAberto.Id);
    }

    [Fact]
    public async Task AtualizarStatus_EmAndamento_TambemAtualizaProjeto()
    {
        var (db, tarefaId, _, projetoId) = await SeedAsync(nameof(AtualizarStatus_EmAndamento_TambemAtualizaProjeto));
        await using (db)
        {
            var service = new TarefaService(db);
            var ok = await service.AtualizarStatusAsync(tarefaId, "EmAndamento");

            Assert.True(ok);
            var tarefa = await db.Tarefas.FindAsync(tarefaId);
            var projeto = await db.Projetos.FindAsync(projetoId);
            Assert.Equal("EmAndamento", tarefa!.Status);
            Assert.Equal("EmAndamento", projeto!.Status);
        }
    }

    [Fact]
    public async Task AtualizarStatus_ProjetoConcluido_LancaExcecao()
    {
        var (db, _, tarefaId, _) = await SeedAsync(nameof(AtualizarStatus_ProjetoConcluido_LancaExcecao));
        await using (db)
        {
            var service = new TarefaService(db);
            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                service.AtualizarStatusAsync(tarefaId, "EmAndamento"));
        }
    }

    [Fact]
    public async Task AtualizarStatus_Invalido_LancaExcecao()
    {
        var (db, tarefaId, _, _) = await SeedAsync(nameof(AtualizarStatus_Invalido_LancaExcecao));
        await using (db)
        {
            var service = new TarefaService(db);
            await Assert.ThrowsAsync<InvalidOperationException>(() =>
                service.AtualizarStatusAsync(tarefaId, "StatusQueNaoExiste"));
        }
    }

    [Fact]
    public async Task Concluir_DefineDataConclusao()
    {
        var (db, tarefaId, _, _) = await SeedAsync(nameof(Concluir_DefineDataConclusao));
        await using (db)
        {
            var service = new TarefaService(db);
            var ok = await service.ConcluirAsync(tarefaId);

            Assert.True(ok);
            var tarefa = await db.Tarefas.FindAsync(tarefaId);
            Assert.Equal("Concluida", tarefa!.Status);
            Assert.NotNull(tarefa.DataConclusao);
        }
    }

    [Fact]
    public async Task AtualizarStatus_TarefaInexistente_RetornaFalse()
    {
        var (db, _, _, _) = await SeedAsync(nameof(AtualizarStatus_TarefaInexistente_RetornaFalse));
        await using (db)
        {
            var service = new TarefaService(db);
            var ok = await service.AtualizarStatusAsync(99999, "EmAndamento");
            Assert.False(ok);
        }
    }
}
