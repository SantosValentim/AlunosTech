using AlunosTech.Api.Data;
using AlunosTech.Api.DTOs;
using AlunosTech.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AlunosTech.Api.Services;

public interface ITarefaService
{
    Task<IEnumerable<TarefaResponse>> ListarPorProjetoAsync(int projetoId);
    Task<TarefaResponse> CriarAsync(TarefaCreateRequest request);
    Task<bool> ConcluirAsync(int id);
    Task<bool> AtualizarStatusAsync(int id, string status, string? expectedStatus = null);
    Task<bool> ExcluirAsync(int id, int? usuarioId, string? role);
}

/// Lançada quando o status no servidor difere do que o cliente esperava (outro usuário/dispositivo já alterou a tarefa).
public class ConcorrenciaTarefaException : InvalidOperationException
{
    public string StatusAtual { get; }

    public ConcorrenciaTarefaException(string statusAtual)
        : base($"A tarefa foi alterada por outro usuário (status atual: {statusAtual}). Atualize a lista antes de continuar.")
    {
        StatusAtual = statusAtual;
    }
}

public class TarefaService : ITarefaService
{
    private static readonly HashSet<string> StatusValidos = new(StringComparer.OrdinalIgnoreCase)
    {
        "Pendente", "EmAndamento", "Concluida"
    };

    private readonly AppDbContext _db;

    public TarefaService(AppDbContext db) => _db = db;

    public async Task<IEnumerable<TarefaResponse>> ListarPorProjetoAsync(int projetoId)
    {
        return await _db.Tarefas
            .AsNoTracking()
            .Where(t => t.ProjetoId == projetoId)
            .Include(t => t.Projeto)
            .Include(t => t.Responsavel)
            .Select(t => new TarefaResponse(
                t.Id,
                t.Titulo,
                t.Status,
                t.Prioridade == 1 ? "Alta" : t.Prioridade == 2 ? "Média" : "Baixa",
                t.Projeto.Nome,
                t.Responsavel != null ? t.Responsavel.Nome : null,
                t.DataCriacao
            ))
            .ToListAsync();
    }

    public async Task<TarefaResponse> CriarAsync(TarefaCreateRequest request)
    {
        var projeto = await _db.Projetos.FindAsync(request.ProjetoId);
        if (projeto is null)
            throw new InvalidOperationException("Projeto não encontrado.");
        if (projeto.Status == "Concluido")
            throw new InvalidOperationException("Não é possível criar tarefas em projeto concluído.");

        var tarefa = new Tarefa
        {
            ProjetoId = request.ProjetoId,
            Titulo = request.Titulo,
            Descricao = request.Descricao,
            Prioridade = request.Prioridade,
            ResponsavelId = request.ResponsavelId,
            Status = "Pendente"
        };

        _db.Tarefas.Add(tarefa);
        await _db.SaveChangesAsync();

        var criada = await _db.Tarefas
            .AsNoTracking()
            .Include(t => t.Projeto)
            .Include(t => t.Responsavel)
            .FirstAsync(t => t.Id == tarefa.Id);

        return new TarefaResponse(
            criada.Id, criada.Titulo, criada.Status,
            criada.Prioridade == 1 ? "Alta" : criada.Prioridade == 2 ? "Média" : "Baixa",
            criada.Projeto.Nome,
            criada.Responsavel?.Nome,
            criada.DataCriacao
        );
    }

    public async Task<bool> ConcluirAsync(int id) =>
        await AtualizarStatusAsync(id, "Concluida");

    public async Task<bool> AtualizarStatusAsync(int id, string status, string? expectedStatus = null)
    {
        if (string.IsNullOrWhiteSpace(status) || !StatusValidos.Contains(status))
            throw new InvalidOperationException("Status inválido. Use: Pendente, EmAndamento ou Concluida.");

        var tarefa = await _db.Tarefas.FindAsync(id);
        if (tarefa is null) return false;

        var projeto = await _db.Projetos.FindAsync(tarefa.ProjetoId);
        if (projeto is not null && projeto.Status == "Concluido")
            throw new InvalidOperationException(
                "Projeto concluído: não é possível alterar tarefas. Reabra o status do projeto primeiro.");

        // Concorrência: se o cliente informou o status que viu e já mudou no servidor -> conflito
        if (!string.IsNullOrWhiteSpace(expectedStatus) &&
            !string.Equals(tarefa.Status, expectedStatus, StringComparison.OrdinalIgnoreCase))
        {
            throw new ConcorrenciaTarefaException(tarefa.Status);
        }

        var normalizado = StatusValidos.First(s => s.Equals(status, StringComparison.OrdinalIgnoreCase));
        if (tarefa.Status == normalizado) return true;

        tarefa.Status = normalizado;
        tarefa.DataAtualizacao = DateTime.UtcNow;

        if (normalizado == "Concluida")
            tarefa.DataConclusao = DateTime.UtcNow;
        else
            tarefa.DataConclusao = null;

        // Tarefa em andamento -> projeto em andamento
        if (normalizado == "EmAndamento" && projeto is not null
            && projeto.Status != "Concluido" && projeto.Status != "Cancelado"
            && projeto.Status != "EmAndamento")
        {
            projeto.Status = "EmAndamento";
            projeto.DataAtualizacao = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<bool> ExcluirAsync(int id, int? usuarioId, string? role)
    {
        var tarefa = await _db.Tarefas.FindAsync(id);
        if (tarefa is null) return false;

        var projeto = await _db.Projetos.FindAsync(tarefa.ProjetoId);
        if (projeto is null) return false;

        if (projeto.Status == "Concluido")
            throw new InvalidOperationException("Não é possível excluir tarefas de projeto concluído.");

        var podeExcluir =
            role is "Admin" or "Gestor" ||
            (usuarioId.HasValue && projeto.ResponsavelId == usuarioId.Value);

        if (!podeExcluir)
            throw new InvalidOperationException(
                "Apenas Admin, Gestor ou o responsável do projeto podem excluir tarefas.");

        _db.Tarefas.Remove(tarefa);
        await _db.SaveChangesAsync();
        return true;
    }
}