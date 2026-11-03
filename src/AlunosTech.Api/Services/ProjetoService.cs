using AlunosTech.Api.Data;
using AlunosTech.Api.DTOs;
using AlunosTech.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AlunosTech.Api.Services;

/// Projetos multi-empresa. Visibilidade: Admin da empresa (todos); Gestor (responsável); Colaborador (membro).
public interface IProjetoService
{
    Task<IEnumerable<ProjetoResponse>> ListarAsync(int? usuarioId, string? role, int? tenantClienteId);
    Task<ProjetoResponse?> ObterPorIdAsync(int id, int? usuarioId, string? role, int? tenantClienteId);
    Task<ProjetoResponse> CriarAsync(ProjetoCreateRequest request, int? usuarioId, int? tenantClienteId);
    Task<ProjetoResponse?> AtualizarAsync(int id, ProjetoUpdateRequest request, int? usuarioId, int? tenantClienteId);
    Task<bool> AtualizarStatusAsync(int id, string status, int? usuarioId, string? role, int? tenantClienteId);
    Task AssociarMembrosAsync(int projetoId, int[] membroIds, int? tenantClienteId);
}

public class ProjetoService : IProjetoService
{
    private readonly AppDbContext _db;

    public ProjetoService(AppDbContext db) => _db = db;

    private static IQueryable<Projeto> AplicarFiltros(
        IQueryable<Projeto> q, int? usuarioId, string? role, int? tenantClienteId)
    {
        // Sem tenant (AlunosTech plataforma): não lista projetos de clientes
        if (tenantClienteId is null)
            return q.Where(_ => false);

        q = q.Where(p => p.ClienteId == tenantClienteId.Value);

        if (role == "Colaborador" && usuarioId.HasValue)
            return q.Where(p => p.Membros.Any(m => m.UsuarioId == usuarioId.Value)
                             || p.ResponsavelId == usuarioId.Value);

        if (role == "Gestor" && usuarioId.HasValue)
            // Gestor vê projetos em que é o responsável
            return q.Where(p => p.ResponsavelId == usuarioId.Value);

        // Admin da empresa: todos os projetos da empresa
        return q;
    }

    private static ProjetoResponse Map(Projeto p) => new(
        p.Id,
        p.Nome,
        p.Descricao,
        p.Status,
        p.ClienteId,
        p.Cliente.Nome,
        p.ResponsavelId,
        p.Responsavel != null ? p.Responsavel.Nome : null,
        p.DataInicio,
        p.DataFimPrevista,
        p.Tarefas.Count,
        p.Tarefas.Count(t => t.Status == "Concluida"),
        p.Membros.Select(m => m.UsuarioId).ToArray()
    );

    public async Task<IEnumerable<ProjetoResponse>> ListarAsync(
        int? usuarioId, string? role, int? tenantClienteId)
    {
        var query = _db.Projetos
            .AsNoTracking()
            .Include(p => p.Cliente)
            .Include(p => p.Responsavel)
            .Include(p => p.Tarefas)
            .Include(p => p.Membros)
            .AsQueryable();

        query = AplicarFiltros(query, usuarioId, role, tenantClienteId);
        var list = await query.OrderBy(p => p.Nome).ToListAsync();
        return list.Select(Map);
    }

    public async Task<ProjetoResponse?> ObterPorIdAsync(
        int id, int? usuarioId, string? role, int? tenantClienteId)
    {
        var query = _db.Projetos
            .AsNoTracking()
            .Include(x => x.Cliente)
            .Include(x => x.Responsavel)
            .Include(x => x.Tarefas)
            .Include(x => x.Membros)
            .Where(x => x.Id == id);

        query = AplicarFiltros(query, usuarioId, role, tenantClienteId);
        var p = await query.FirstOrDefaultAsync();
        return p is null ? null : Map(p);
    }

    public async Task<ProjetoResponse> CriarAsync(
        ProjetoCreateRequest request, int? usuarioId, int? tenantClienteId)
    {
        if (tenantClienteId is null)
            throw new InvalidOperationException(
                "Equipe AlunosTech não gerencia projetos de empresas. Use um Admin/Gestor da empresa.");

        if (request.ClienteId != tenantClienteId.Value)
            throw new InvalidOperationException("Só é possível criar projetos da sua empresa.");

        var clienteExiste = await _db.Clientes.AnyAsync(c => c.Id == request.ClienteId && c.Ativo);
        if (!clienteExiste)
            throw new InvalidOperationException("Cliente não encontrado ou inativo.");

        // Responsável: informado ou o próprio usuário logado (gestor)
        int? responsavelId = request.ResponsavelId ?? usuarioId;
        // Responsável pode ser Admin, Gestor ou Colaborador da mesma empresa
        if (responsavelId.HasValue)
        {
            var okResp = await _db.Usuarios.AnyAsync(u =>
                u.Id == responsavelId.Value && u.Ativo && u.ClienteId == tenantClienteId);
            if (!okResp)
                throw new InvalidOperationException("Responsável inválido (precisa ser usuário ativo da empresa).");
        }

        var projeto = new Projeto
        {
            ClienteId = request.ClienteId,
            Nome = request.Nome.Trim(),
            Descricao = request.Descricao,
            DataInicio = request.DataInicio,
            DataFimPrevista = request.DataFimPrevista,
            ResponsavelId = responsavelId,
            Status = "Planejado"
        };

        _db.Projetos.Add(projeto);
        await _db.SaveChangesAsync();

        if (request.MembroIds is { Length: > 0 })
            await AssociarMembrosAsync(projeto.Id, request.MembroIds, tenantClienteId);

        return (await ObterPorIdAsync(projeto.Id, null, "Admin", tenantClienteId))!;
    }

    public async Task<ProjetoResponse?> AtualizarAsync(
        int id, ProjetoUpdateRequest request, int? usuarioId, int? tenantClienteId)
    {
        var projeto = await _db.Projetos
            .Include(p => p.Membros)
            .FirstOrDefaultAsync(p =>
                p.Id == id && tenantClienteId != null && p.ClienteId == tenantClienteId);
        if (projeto is null) return null;

        if (projeto.Status == "Concluido")
            throw new InvalidOperationException("Projeto concluído: reabra o status antes de editar.");

        projeto.Nome = request.Nome.Trim();
        projeto.Descricao = request.Descricao;
        projeto.DataInicio = request.DataInicio;
        projeto.DataFimPrevista = request.DataFimPrevista;
        projeto.DataAtualizacao = DateTime.UtcNow;

        if (request.ResponsavelId.HasValue)
        {
            var okResp = await _db.Usuarios.AnyAsync(u =>
                u.Id == request.ResponsavelId.Value && u.Ativo && u.ClienteId == tenantClienteId);
            if (!okResp)
                throw new InvalidOperationException("Responsável inválido (usuário da mesma empresa).");
            projeto.ResponsavelId = request.ResponsavelId;
        }

        await _db.SaveChangesAsync();

        if (request.MembroIds is not null)
            await AssociarMembrosAsync(projeto.Id, request.MembroIds, tenantClienteId);

        return await ObterPorIdAsync(projeto.Id, null, "Admin", tenantClienteId);
    }

    /// Altera status se: Admin da empresa, Gestor da empresa, ou Responsável do projeto (qualquer cargo).
    public async Task<bool> AtualizarStatusAsync(
        int id, string status, int? usuarioId, string? role, int? tenantClienteId)
    {
        var projeto = await _db.Projetos.FirstOrDefaultAsync(p => p.Id == id);
        if (projeto is null) return false;

        // Isolamento: projeto deve ser da empresa do usuário (quando tem tenant)
        if (tenantClienteId.HasValue && projeto.ClienteId != tenantClienteId.Value)
            return false;

        bool permitido =
            (role == "Admin" && (tenantClienteId == null || projeto.ClienteId == tenantClienteId)) ||
            (role == "Gestor" && tenantClienteId.HasValue && projeto.ClienteId == tenantClienteId) ||
            (usuarioId.HasValue && projeto.ResponsavelId == usuarioId.Value);

        if (!permitido) return false;

        projeto.Status = status;
        projeto.DataAtualizacao = DateTime.UtcNow;
        if (status == "Concluido")
            projeto.DataFimReal = DateTime.UtcNow.Date;
        else
            projeto.DataFimReal = null;

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task AssociarMembrosAsync(int projetoId, int[] membroIds, int? tenantClienteId)
    {
        var projeto = await _db.Projetos
            .Include(p => p.Membros)
            .FirstOrDefaultAsync(p =>
                p.Id == projetoId && tenantClienteId != null && p.ClienteId == tenantClienteId);
        if (projeto is null)
            throw new InvalidOperationException("Projeto não encontrado.");
        if (projeto.Status == "Concluido")
            throw new InvalidOperationException("Projeto concluído: não é possível alterar membros.");

        _db.ProjetoMembros.RemoveRange(projeto.Membros);

        foreach (var uid in membroIds.Distinct())
        {
            var u = await _db.Usuarios.AnyAsync(x =>
                x.Id == uid && x.Ativo && x.Role == "Colaborador" && x.ClienteId == tenantClienteId);
            if (!u) continue;
            _db.ProjetoMembros.Add(new ProjetoMembro { ProjetoId = projetoId, UsuarioId = uid });
        }

        await _db.SaveChangesAsync();
    }
}
