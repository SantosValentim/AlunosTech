namespace AlunosTech.Api.Models;

/// Usuario.ClienteId null = equipe AlunosTech (plataforma). Preenchido = pertence à empresa cliente (isolamento multi-tenant).
public class Usuario
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string SenhaHash { get; set; } = string.Empty;
    public string Role { get; set; } = "Colaborador";
    public bool Ativo { get; set; } = true;
    public string? FotoPerfil { get; set; }
    public int? GestorId { get; set; }
    public int? ClienteId { get; set; }
    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;
    public DateTime? DataAtualizacao { get; set; }

    public Usuario? Gestor { get; set; }
    public ICollection<Usuario> Colaboradores { get; set; } = new List<Usuario>();
    public Cliente? ClienteEmpresa { get; set; }
    public ICollection<Projeto> ProjetosResponsavel { get; set; } = new List<Projeto>();
    public ICollection<Tarefa> TarefasResponsavel { get; set; } = new List<Tarefa>();
    public ICollection<ProjetoMembro> ProjetosComoMembro { get; set; } = new List<ProjetoMembro>();
}

public class Cliente
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string? CNPJ { get; set; }
    public string? Email { get; set; }
    public string? Telefone { get; set; }
    public string? Endereco { get; set; }
    public bool Ativo { get; set; } = true;
    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;
    public DateTime? DataAtualizacao { get; set; }
    public ICollection<Projeto> Projetos { get; set; } = new List<Projeto>();
}

public class Projeto
{
    public int Id { get; set; }
    public int ClienteId { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public string Status { get; set; } = "Planejado";
    public DateTime? DataInicio { get; set; }
    public DateTime? DataFimPrevista { get; set; }
    public DateTime? DataFimReal { get; set; }
    public int? ResponsavelId { get; set; }
    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;
    public DateTime? DataAtualizacao { get; set; }

    public Cliente Cliente { get; set; } = null!;
    public Usuario? Responsavel { get; set; }
    public ICollection<Tarefa> Tarefas { get; set; } = new List<Tarefa>();
    public ICollection<ProjetoMembro> Membros { get; set; } = new List<ProjetoMembro>();
}

/// Colaborador associado ao projeto (visibilidade).
public class ProjetoMembro
{
    public int ProjetoId { get; set; }
    public int UsuarioId { get; set; }
    public Projeto Projeto { get; set; } = null!;
    public Usuario Usuario { get; set; } = null!;
}

public class Tarefa
{
    public int Id { get; set; }
    public int ProjetoId { get; set; }
    public string Titulo { get; set; } = string.Empty;
    public string? Descricao { get; set; }
    public string Status { get; set; } = "Pendente";
    public byte Prioridade { get; set; } = 2;
    public int? ResponsavelId { get; set; }
    public DateTime DataCriacao { get; set; } = DateTime.UtcNow;
    public DateTime? DataConclusao { get; set; }
    public DateTime? DataAtualizacao { get; set; }
    public Projeto Projeto { get; set; } = null!;
    public Usuario? Responsavel { get; set; }
}

public class Auditoria
{
    public long Id { get; set; }
    public int? UsuarioId { get; set; }
    public string Acao { get; set; } = string.Empty;
    public string Tabela { get; set; } = string.Empty;
    public int? RegistroId { get; set; }
    public string? DadosAntigos { get; set; }
    public string? DadosNovos { get; set; }
    public DateTime DataHora { get; set; } = DateTime.UtcNow;
    public string? IpOrigem { get; set; }
}
