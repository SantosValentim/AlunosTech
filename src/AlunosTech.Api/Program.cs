using System.Text;
using AlunosTech.Api.Data;
using AlunosTech.Api.DTOs;
using AlunosTech.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sql => sql.EnableRetryOnFailure(10, TimeSpan.FromSeconds(10), null)));

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IClienteService, ClienteService>();
builder.Services.AddScoped<IProjetoService, ProjetoService>();
builder.Services.AddScoped<ITarefaService, TarefaService>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();

var jwtKey = builder.Configuration["Jwt:Key"] ?? "AlunosTechHub_SuperSecretKey_2026_PIM_VIII_UNIP_Min32Chars!";
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"] ?? "AlunosTechHub",
            ValidAudience = builder.Configuration["Jwt:Audience"] ?? "AlunosTechHub",
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("Admin", policy => policy.RequireRole("Admin"));
    options.AddPolicy("Gestor", policy => policy.RequireRole("Admin", "Gestor"));
});

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo { Title = "AlunosTech Hub API", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "Bearer {token}",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod());
});

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "AlunosTech Hub v1"));
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/health", () => Results.Ok(new { status = "Healthy", timestamp = DateTime.UtcNow }));

// Auth
app.MapPost("/api/auth/login", async (LoginRequest request, IAuthService auth) =>
{
    var result = await auth.LoginAsync(request);
    return result is null ? Results.Unauthorized() : Results.Ok(result);
}).WithTags("Auth").AllowAnonymous();

app.MapPost("/api/auth/alterar-senha", async (AlterarSenhaRequest request, HttpContext http, IUsuarioService service) =>
{
    var (userId, _, _) = GetUserInfo(http);
    if (userId is null) return Results.Unauthorized();
    try
    {
        var ok = await service.AlterarSenhaAsync(userId.Value, request);
        return ok ? Results.NoContent() : Results.NotFound();
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Auth").RequireAuthorization();

// Clientes (Admin CRUD, Gestor pode LISTAR para criar projeto)
app.MapGet("/api/clientes", async (bool? ativo, IClienteService service) =>
{
    return Results.Ok(await service.ListarAsync(ativo));
}).WithTags("Clientes").RequireAuthorization("Gestor");

app.MapGet("/api/clientes/{id:int}", async (int id, IClienteService service) =>
{
    var c = await service.ObterPorIdAsync(id);
    return c is null ? Results.NotFound() : Results.Ok(c);
}).WithTags("Clientes").RequireAuthorization("Gestor");

app.MapPost("/api/clientes", async (ClienteCreateRequest request, IClienteService service) =>
{
    try
    {
        var c = await service.CriarAsync(request);
        return Results.Created($"/api/clientes/{c.Id}", c);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Clientes").RequireAuthorization("Admin");

// Projetos (filtrados por empresa no service)
app.MapGet("/api/projetos", async (IProjetoService service, HttpContext http) =>
{
    var (userId, role, clienteId) = GetUserInfo(http);
    return Results.Ok(await service.ListarAsync(userId, role, clienteId));
}).WithTags("Projetos").RequireAuthorization();

app.MapGet("/api/projetos/{id:int}", async (int id, IProjetoService service, HttpContext http) =>
{
    var (userId, role, clienteId) = GetUserInfo(http);
    var p = await service.ObterPorIdAsync(id, userId, role, clienteId);
    return p is null ? Results.NotFound() : Results.Ok(p);
}).WithTags("Projetos").RequireAuthorization();

app.MapPost("/api/projetos", async (ProjetoCreateRequest request, IProjetoService service, HttpContext http) =>
{
    try
    {
        var (userId, _, clienteId) = GetUserInfo(http);
        var p = await service.CriarAsync(request, userId, clienteId);
        return Results.Created($"/api/projetos/{p.Id}", p);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Projetos").RequireAuthorization("Gestor");

app.MapPut("/api/projetos/{id:int}", async (int id, ProjetoUpdateRequest request, IProjetoService service, HttpContext http) =>
{
    try
    {
        var (userId, _, clienteId) = GetUserInfo(http);
        var p = await service.AtualizarAsync(id, request, userId, clienteId);
        return p is null ? Results.NotFound() : Results.Ok(p);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Projetos").RequireAuthorization("Gestor");

app.MapPatch("/api/projetos/{id:int}/status", async (int id, string status, IProjetoService service, HttpContext http) =>
{
    var (userId, role, clienteId) = GetUserInfo(http);
    var ok = await service.AtualizarStatusAsync(id, status, userId, role, clienteId);
    return ok ? Results.NoContent() : Results.NotFound();
}).WithTags("Projetos").RequireAuthorization();

// Equipe da empresa (selects de responsável / membros)
app.MapGet("/api/equipe", async (int? clienteId, AppDbContext db, HttpContext http) =>
{
    var (_, role, tenantId) = GetUserInfo(http);
    // Prioridade: tenant do token; Admin plataforma usa ?clienteId=
    int? filtro = tenantId ?? clienteId;
    if (filtro is null)
        return Results.Ok(Array.Empty<object>());

    if (tenantId.HasValue && clienteId.HasValue && tenantId != clienteId)
        return Results.Forbid();

    var list = await db.Usuarios.AsNoTracking()
        .Where(u => u.Ativo && u.ClienteId == filtro)
        .OrderBy(u => u.Nome)
        .Select(u => new { u.Id, u.Nome, u.Role, u.Email })
        .ToListAsync();
    return Results.Ok(list);
}).WithTags("Usuarios").RequireAuthorization("Gestor");

// Tarefas
app.MapGet("/api/projetos/{projetoId:int}/tarefas", async (int projetoId, ITarefaService service) =>
{
    return Results.Ok(await service.ListarPorProjetoAsync(projetoId));
}).WithTags("Tarefas").RequireAuthorization();

app.MapPost("/api/tarefas", async (TarefaCreateRequest request, ITarefaService service) =>
{
    try
    {
        var t = await service.CriarAsync(request);
        return Results.Created($"/api/tarefas/{t.Id}", t);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Tarefas").RequireAuthorization();

app.MapPatch("/api/tarefas/{id:int}/concluir", async (int id, ITarefaService service) =>
{
    var ok = await service.ConcluirAsync(id);
    return ok ? Results.NoContent() : Results.NotFound();
}).WithTags("Tarefas").RequireAuthorization();

// status + expectedStatus (opcional) para detectar alteração concorrente
app.MapPatch("/api/tarefas/{id:int}/status", async (int id, string status, string? expectedStatus, ITarefaService service) =>
{
    try
    {
        var ok = await service.AtualizarStatusAsync(id, status, expectedStatus);
        return ok ? Results.NoContent() : Results.NotFound();
    }
    catch (AlunosTech.Api.Services.ConcorrenciaTarefaException ex)
    {
        // 409 Conflict — cliente deve atualizar a lista
        return Results.Conflict(new { erro = ex.Message, statusAtual = ex.StatusAtual, codigo = "CONFLITO_STATUS" });
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Tarefas").RequireAuthorization();

// Usuarios (Admin)
app.MapGet("/api/usuarios", async (IUsuarioService service, HttpContext http) =>
{
    var (_, _, clienteId) = GetUserInfo(http);
    return Results.Ok(await service.ListarAsync(clienteId));
}).WithTags("Usuarios").RequireAuthorization("Admin");

app.MapGet("/api/usuarios/{id:int}", async (int id, IUsuarioService service, HttpContext http) =>
{
    var (_, _, clienteId) = GetUserInfo(http);
    var u = await service.ObterPorIdAsync(id, clienteId);
    return u is null ? Results.NotFound() : Results.Ok(u);
}).WithTags("Usuarios").RequireAuthorization("Admin");

app.MapPost("/api/usuarios", async (UsuarioCreateRequest request, IUsuarioService service, HttpContext http) =>
{
    try
    {
        var (_, role, clienteId) = GetUserInfo(http);
        var u = await service.CriarAsync(request, clienteId, role);
        return Results.Created($"/api/usuarios/{u.Id}", u);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Usuarios").RequireAuthorization("Admin");

app.MapPut("/api/usuarios/{id:int}", async (int id, UsuarioUpdateRequest request, IUsuarioService service, HttpContext http) =>
{
    try
    {
        var (_, role, clienteId) = GetUserInfo(http);
        var u = await service.AtualizarAsync(id, request, clienteId, role);
        return u is null ? Results.NotFound() : Results.Ok(u);
    }
    catch (InvalidOperationException ex)
    {
        return Results.BadRequest(new { erro = ex.Message });
    }
}).WithTags("Usuarios").RequireAuthorization("Admin");

app.MapDelete("/api/usuarios/{id:int}", async (int id, IUsuarioService service, HttpContext http) =>
{
    var (_, _, clienteId) = GetUserInfo(http);
    var ok = await service.ExcluirAsync(id, clienteId);
    return ok ? Results.NoContent() : Results.NotFound();
}).WithTags("Usuarios").RequireAuthorization("Admin");

// Dashboard
app.MapGet("/api/dashboard", async (AppDbContext db, HttpContext http) =>
{
    var (_, role, clienteId) = GetUserInfo(http);
    // Isolamento: AlunosTech (null) não conta dados de empresas clientes
    if (clienteId is null && role == "Admin")
    {
        return Results.Ok(new DashboardResponse(
            await db.Clientes.CountAsync(c => c.Ativo),
            0, 0,
            await db.Usuarios.CountAsync(u => u.Ativo && u.ClienteId == null)));
    }

    var projetosQ = db.Projetos.AsQueryable();
    var usuariosQ = db.Usuarios.AsQueryable();
    if (clienteId.HasValue)
    {
        projetosQ = projetosQ.Where(p => p.ClienteId == clienteId);
        usuariosQ = usuariosQ.Where(u => u.ClienteId == clienteId);
    }

    return Results.Ok(new DashboardResponse(
        clienteId.HasValue ? 0 : await db.Clientes.CountAsync(c => c.Ativo),
        await projetosQ.CountAsync(p => p.Status == "EmAndamento"),
        await db.Tarefas.CountAsync(t =>
            (t.Status == "Pendente" || t.Status == "EmAndamento") &&
            (clienteId == null || t.Projeto.ClienteId == clienteId)),
        await usuariosQ.CountAsync(u => u.Ativo)));
}).WithTags("Dashboard").RequireAuthorization();

// Schema + seed
{
    var connectionString = app.Configuration.GetConnectionString("DefaultConnection")
        ?? "Server=sqlserver,1433;Database=AlunosTechHub;User Id=sa;Password=AlunosTech@2026!;TrustServerCertificate=True;MultipleActiveResultSets=true";

    try
    {
        var csb = new Microsoft.Data.SqlClient.SqlConnectionStringBuilder(connectionString);
        var databaseName = csb.InitialCatalog;
        csb.InitialCatalog = "master";

        for (var attempt = 1; attempt <= 15; attempt++)
        {
            try
            {
                using var conn = new Microsoft.Data.SqlClient.SqlConnection(csb.ConnectionString);
                conn.Open();
                using var cmd = conn.CreateCommand();
                cmd.CommandText = $@"
IF DB_ID(N'{databaseName}') IS NULL
BEGIN
    CREATE DATABASE [{databaseName}];
END";
                cmd.ExecuteNonQuery();
                Console.WriteLine($"Database '{databaseName}' OK (tentativa {attempt}).");
                break;
            }
            catch (Exception ex) when (attempt < 15)
            {
                Console.WriteLine($"Aguardando SQL Server... ({attempt}/15): {ex.Message}");
                Thread.Sleep(3000);
            }
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Falha ao criar database: {ex.Message}");
    }

    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    try
    {
        db.Database.EnsureCreated();
        // Garante Admin com hash BCrypt válido (mesmo se o SQL seed inseriu placeholder)
        var admin = db.Usuarios.FirstOrDefault(u => u.Email == "admin@alunostech.com");
        if (admin is null)
        {
            db.Usuarios.Add(new AlunosTech.Api.Models.Usuario
            {
                Nome = "Administrador Sistema",
                Email = "admin@alunostech.com",
                SenhaHash = BCrypt.Net.BCrypt.HashPassword("Admin@123"),
                Role = "Admin",
                Ativo = true,
                ClienteId = null
            });
            db.SaveChanges();
            Console.WriteLine("Usuário Admin de seed criado.");
        }
        else
        {
            // Atualiza hash se o seed SQL deixou placeholder inválido
            var precisaHash = false;
            try { precisaHash = !BCrypt.Net.BCrypt.Verify("Admin@123", admin.SenhaHash); }
            catch { precisaHash = true; }
            if (precisaHash)
            {
                admin.SenhaHash = BCrypt.Net.BCrypt.HashPassword("Admin@123");
                admin.Ativo = true;
                admin.Role = "Admin";
                db.SaveChanges();
                Console.WriteLine("Hash do Admin atualizado para Admin@123.");
            }
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Aviso ao inicializar schema/seed: {ex.Message}");
    }
}

app.Run();

static (int? userId, string? role, int? clienteId) GetUserInfo(HttpContext http)
{
    var idClaim = http.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
    var role = http.User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;
    var clienteClaim = http.User.FindFirst("cliente_id")?.Value;
    int? userId = int.TryParse(idClaim, out var id) ? id : null;
    int? clienteId = int.TryParse(clienteClaim, out var cid) ? cid : null;
    return (userId, role, clienteId);
}
