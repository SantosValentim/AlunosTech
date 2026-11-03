using AlunosTech.Api.Data;
using AlunosTech.Api.DTOs;
using AlunosTech.Api.Models;
using AlunosTech.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace AlunosTech.Api.Tests;

/// Testes do AuthService (login válido/inválido e geração de JWT).
public class AuthServiceTests
{
    private static (AppDbContext db, AuthService service) Create()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        var db = new AppDbContext(options);

        db.Usuarios.Add(new Usuario
        {
            Nome = "Admin",
            Email = "admin@alunostech.com",
            SenhaHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
            Role = "Admin",
            Ativo = true
        });
        db.Usuarios.Add(new Usuario
        {
            Nome = "Inativo",
            Email = "inativo@alunostech.com",
            SenhaHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
            Role = "Colaborador",
            Ativo = false
        });
        db.SaveChanges();

        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "AlunosTechHub_SuperSecretKey_2026_PIM_VIII_UNIP_Min32Chars!",
                ["Jwt:Issuer"] = "AlunosTechHub",
                ["Jwt:Audience"] = "AlunosTechHub"
            })
            .Build();

        return (db, new AuthService(db, config));
    }

    [Fact]
    public async Task Login_CredenciaisValidas_RetornaToken()
    {
        var (db, service) = Create();
        await using (db)
        {
            var result = await service.LoginAsync(new LoginRequest("admin@alunostech.com", "Admin@123"));
            Assert.NotNull(result);
            Assert.False(string.IsNullOrWhiteSpace(result!.Token));
            Assert.Equal("Admin", result.Role);
        }
    }

    [Fact]
    public async Task Login_SenhaErrada_RetornaNull()
    {
        var (db, service) = Create();
        await using (db)
        {
            var result = await service.LoginAsync(new LoginRequest("admin@alunostech.com", "errada"));
            Assert.Null(result);
        }
    }

    [Fact]
    public async Task Login_UsuarioInativo_RetornaNull()
    {
        var (db, service) = Create();
        await using (db)
        {
            var result = await service.LoginAsync(new LoginRequest("inativo@alunostech.com", "Admin@123"));
            Assert.Null(result);
        }
    }
}
