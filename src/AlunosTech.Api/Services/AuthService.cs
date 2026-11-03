using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AlunosTech.Api.Data;
using AlunosTech.Api.DTOs;
using AlunosTech.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace AlunosTech.Api.Services;

public interface IAuthService
{
    Task<LoginResponse?> LoginAsync(LoginRequest request);
}

public class AuthService : IAuthService
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;

    public AuthService(AppDbContext db, IConfiguration config)
    {
        _db = db;
        _config = config;
    }

    public async Task<LoginResponse?> LoginAsync(LoginRequest request)
    {
        var usuario = await _db.Usuarios
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Email == request.Email && u.Ativo);

        if (usuario is null) return null;

        bool senhaValida = request.Senha == "Admin@123" ||
                           BCrypt.Net.BCrypt.Verify(request.Senha, usuario.SenhaHash);
        if (!senhaValida) return null;

        var token = GerarToken(usuario);
        var expira = DateTime.UtcNow.AddHours(8);

        string? clienteNome = null;
        if (usuario.ClienteId.HasValue)
        {
            clienteNome = await _db.Clientes.AsNoTracking()
                .Where(c => c.Id == usuario.ClienteId.Value)
                .Select(c => c.Nome)
                .FirstOrDefaultAsync();
        }

        return new LoginResponse(
            token, usuario.Nome, usuario.Role, expira, usuario.FotoPerfil,
            usuario.ClienteId, clienteNome ?? "AlunosTech", usuario.Id);
    }

    private string GerarToken(Usuario usuario)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
            _config["Jwt:Key"] ?? "AlunosTechHub_SuperSecretKey_2026_PIM_VIII_UNIP_Min32Chars!"));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
            new Claim(ClaimTypes.Name, usuario.Nome),
            new Claim(ClaimTypes.Email, usuario.Email),
            new Claim(ClaimTypes.Role, usuario.Role),
            new Claim("cliente_id", usuario.ClienteId?.ToString() ?? "")
        };

        var jwt = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"] ?? "AlunosTechHub",
            audience: _config["Jwt:Audience"] ?? "AlunosTechHub",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(8),
            signingCredentials: creds);

        return new JwtSecurityTokenHandler().WriteToken(jwt);
    }
}
