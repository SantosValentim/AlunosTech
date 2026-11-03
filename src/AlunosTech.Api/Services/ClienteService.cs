using System.Text.RegularExpressions;
using AlunosTech.Api.Data;
using AlunosTech.Api.DTOs;
using AlunosTech.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AlunosTech.Api.Services;

public interface IClienteService
{
    Task<IEnumerable<ClienteResponse>> ListarAsync(bool? ativo = null);
    Task<ClienteResponse?> ObterPorIdAsync(int id);
    Task<ClienteResponse> CriarAsync(ClienteCreateRequest request);
}

public class ClienteService : IClienteService
{
    private readonly AppDbContext _db;

    public ClienteService(AppDbContext db) => _db = db;

    public async Task<IEnumerable<ClienteResponse>> ListarAsync(bool? ativo = null)
    {
        var query = _db.Clientes.AsNoTracking();

        if (ativo.HasValue)
            query = query.Where(c => c.Ativo == ativo.Value);

        return await query
            .OrderBy(c => c.Nome)
            .Select(c => new ClienteResponse(c.Id, c.Nome, c.CNPJ, c.Email, c.Telefone, c.Ativo, c.DataCriacao))
            .ToListAsync();
    }

    public async Task<ClienteResponse?> ObterPorIdAsync(int id)
    {
        var c = await _db.Clientes.AsNoTracking().FirstOrDefaultAsync(x => x.Id == id);
        return c is null ? null : new ClienteResponse(c.Id, c.Nome, c.CNPJ, c.Email, c.Telefone, c.Ativo, c.DataCriacao);
    }

    public async Task<ClienteResponse> CriarAsync(ClienteCreateRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Nome))
            throw new InvalidOperationException("Nome é obrigatório.");

        // Remove máscara do CNPJ (mantém só dígitos) — campo no banco tem no máximo 14 caracteres
        string? cnpj = null;
        if (!string.IsNullOrWhiteSpace(request.CNPJ))
        {
            cnpj = Regex.Replace(request.CNPJ, @"\D", "");
            if (cnpj.Length == 0)
                cnpj = null;
            else if (cnpj.Length > 14)
                throw new InvalidOperationException("CNPJ deve ter no máximo 14 dígitos.");
        }

        if (cnpj is not null)
        {
            var existe = await _db.Clientes.AnyAsync(c => c.CNPJ == cnpj);
            if (existe)
                throw new InvalidOperationException("Já existe um cliente com este CNPJ.");
        }

        var cliente = new Cliente
        {
            Nome = request.Nome.Trim(),
            CNPJ = cnpj,
            Email = string.IsNullOrWhiteSpace(request.Email) ? null : request.Email.Trim(),
            Telefone = string.IsNullOrWhiteSpace(request.Telefone) ? null : request.Telefone.Trim(),
            Endereco = string.IsNullOrWhiteSpace(request.Endereco) ? null : request.Endereco.Trim()
        };

        _db.Clientes.Add(cliente);
        await _db.SaveChangesAsync();

        return new ClienteResponse(
            cliente.Id,
            cliente.Nome,
            cliente.CNPJ,
            cliente.Email,
            cliente.Telefone,
            cliente.Ativo,
            cliente.DataCriacao);
    }
}
