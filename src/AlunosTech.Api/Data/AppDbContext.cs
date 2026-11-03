using AlunosTech.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace AlunosTech.Api.Data;

/// Tabelas com triggers precisam de UseSqlOutputClause(false) / HasTrigger.
/// Sem isso o SaveChanges falha: "cannot have any enabled triggers if the statement contains an OUTPUT clause".
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Cliente> Clientes => Set<Cliente>();
    public DbSet<Projeto> Projetos => Set<Projeto>();
    public DbSet<Tarefa> Tarefas => Set<Tarefa>();
    public DbSet<Auditoria> Auditorias => Set<Auditoria>();
    public DbSet<ProjetoMembro> ProjetoMembros => Set<ProjetoMembro>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Usuario>(e =>
        {
            e.ToTable("Usuarios", tb => tb.UseSqlOutputClause(false));
            e.HasKey(x => x.Id);
            e.Property(x => x.Nome).HasMaxLength(150).IsRequired();
            e.Property(x => x.Email).HasMaxLength(200).IsRequired();
            e.HasIndex(x => x.Email).IsUnique();
            e.Property(x => x.SenhaHash).HasMaxLength(255).IsRequired();
            e.Property(x => x.Role).HasMaxLength(50).HasDefaultValue("Colaborador");
            e.HasOne(x => x.Gestor).WithMany(x => x.Colaboradores)
                .HasForeignKey(x => x.GestorId).OnDelete(DeleteBehavior.NoAction);
            e.HasOne(x => x.ClienteEmpresa).WithMany()
                .HasForeignKey(x => x.ClienteId).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<Cliente>(e =>
        {
            // Trigger: trg_Clientes_Auditoria
            e.ToTable("Clientes", tb =>
            {
                tb.HasTrigger("trg_Clientes_Auditoria");
                tb.UseSqlOutputClause(false);
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Nome).HasMaxLength(200).IsRequired();
            e.Property(x => x.CNPJ).HasMaxLength(14);
            e.HasIndex(x => x.CNPJ).IsUnique().HasFilter("[CNPJ] IS NOT NULL");
        });

        modelBuilder.Entity<Projeto>(e =>
        {
            // Trigger: trg_Projetos_Auditoria
            e.ToTable("Projetos", tb =>
            {
                tb.HasTrigger("trg_Projetos_Auditoria");
                tb.UseSqlOutputClause(false);
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.Nome).HasMaxLength(200).IsRequired();
            e.Property(x => x.Status).HasMaxLength(50).HasDefaultValue("Planejado");
            e.HasOne(x => x.Cliente).WithMany(c => c.Projetos).HasForeignKey(x => x.ClienteId);
            e.HasOne(x => x.Responsavel).WithMany(u => u.ProjetosResponsavel)
                .HasForeignKey(x => x.ResponsavelId).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<ProjetoMembro>(e =>
        {
            e.ToTable("ProjetoMembros", tb => tb.UseSqlOutputClause(false));
            e.HasKey(x => new { x.ProjetoId, x.UsuarioId });
            e.HasOne(x => x.Projeto).WithMany(p => p.Membros).HasForeignKey(x => x.ProjetoId);
            e.HasOne(x => x.Usuario).WithMany(u => u.ProjetosComoMembro).HasForeignKey(x => x.UsuarioId);
        });

        modelBuilder.Entity<Tarefa>(e =>
        {
            e.ToTable("Tarefas", tb => tb.UseSqlOutputClause(false));
            e.HasKey(x => x.Id);
            e.Property(x => x.Titulo).HasMaxLength(200).IsRequired();
            e.Property(x => x.Status).HasMaxLength(50).HasDefaultValue("Pendente");
            e.HasOne(x => x.Projeto).WithMany(p => p.Tarefas).HasForeignKey(x => x.ProjetoId);
            e.HasOne(x => x.Responsavel).WithMany(u => u.TarefasResponsavel)
                .HasForeignKey(x => x.ResponsavelId).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<Auditoria>(e =>
        {
            e.ToTable("Auditoria");
            e.HasKey(x => x.Id);
            e.Property(x => x.Acao).HasMaxLength(50).IsRequired();
            e.Property(x => x.Tabela).HasMaxLength(100).IsRequired();
        });
    }
}