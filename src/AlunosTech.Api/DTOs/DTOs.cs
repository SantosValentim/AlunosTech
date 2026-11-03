namespace AlunosTech.Api.DTOs;

public record LoginRequest(string Email, string Senha);
public record LoginResponse(
    string Token, string Nome, string Role, DateTime ExpiraEm,
    string? FotoPerfil = null, int? ClienteId = null, string? ClienteNome = null, int Id = 0);
public record AlterarSenhaRequest(string SenhaAtual, string NovaSenha);

public record UsuarioCreateRequest(
    string Nome, string Email, string Senha,
    string Role = "Colaborador", string? FotoPerfil = null,
    int? GestorId = null, int? ClienteId = null);
public record UsuarioUpdateRequest(
    string Nome, string Email, string Role, bool Ativo,
    string? NovaSenha = null, string? FotoPerfil = null,
    int? GestorId = null, int? ClienteId = null);
public record UsuarioResponse(
    int Id, string Nome, string Email, string Role, bool Ativo,
    string? FotoPerfil, DateTime DataCriacao,
    int? GestorId, string? GestorNome,
    int? ClienteId, string? ClienteNome);

public record ClienteCreateRequest(string Nome, string? CNPJ, string? Email, string? Telefone, string? Endereco);
public record ClienteResponse(int Id, string Nome, string? CNPJ, string? Email, string? Telefone, bool Ativo, DateTime DataCriacao);

public record ProjetoCreateRequest(
    int ClienteId, string Nome, string? Descricao,
    DateTime? DataInicio, DateTime? DataFimPrevista,
    int? ResponsavelId, int[]? MembroIds = null);
public record ProjetoUpdateRequest(
    string Nome, string? Descricao,
    DateTime? DataInicio, DateTime? DataFimPrevista,
    int? ResponsavelId, int[]? MembroIds = null);
public record ProjetoResponse(
    int Id, string Nome, string? Descricao, string Status,
    int ClienteId, string ClienteNome,
    int? ResponsavelId, string? ResponsavelNome,
    DateTime? DataInicio, DateTime? DataFimPrevista,
    int TotalTarefas, int TarefasConcluidas, int[]? MembroIds);

public record TarefaCreateRequest(int ProjetoId, string Titulo, string? Descricao, byte Prioridade = 2, int? ResponsavelId = null);
public record TarefaResponse(int Id, string Titulo, string Status, string PrioridadeDescricao, string ProjetoNome, string? ResponsavelNome, DateTime DataCriacao);

public record DashboardResponse(int TotalClientesAtivos, int ProjetosEmAndamento, int TarefasAbertas, int ColaboradoresAtivos);
