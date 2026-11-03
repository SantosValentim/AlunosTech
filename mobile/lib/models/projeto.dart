/// Modelo local de Projeto (espelha o ProjetoResponse da API).
class Projeto {
  final int id;
  final String nome;
  final String? descricao;
  final String status;
  final String? clienteNome;
  final String? responsavelNome;
  final String? dataInicio;
  final String? dataFimPrevista;
  final int totalTarefas;
  final int tarefasConcluidas;
  final int synced; // 1 = sincronizado com o servidor

  Projeto({
    required this.id,
    required this.nome,
    this.descricao,
    required this.status,
    this.clienteNome,
    this.responsavelNome,
    this.dataInicio,
    this.dataFimPrevista,
    this.totalTarefas = 0,
    this.tarefasConcluidas = 0,
    this.synced = 1,
  });

  factory Projeto.fromApi(Map<String, dynamic> j) {
    return Projeto(
      id: j['id'] as int,
      nome: j['nome']?.toString() ?? '',
      descricao: j['descricao']?.toString(),
      status: j['status']?.toString() ?? 'Planejado',
      clienteNome: j['clienteNome']?.toString(),
      responsavelNome: j['responsavelNome']?.toString(),
      dataInicio: j['dataInicio']?.toString(),
      dataFimPrevista: j['dataFimPrevista']?.toString(),
      totalTarefas: (j['totalTarefas'] as num?)?.toInt() ?? 0,
      tarefasConcluidas: (j['tarefasConcluidas'] as num?)?.toInt() ?? 0,
      synced: 1,
    );
  }

  factory Projeto.fromMap(Map<String, dynamic> m) {
    return Projeto(
      id: m['id'] as int,
      nome: m['nome'] as String? ?? '',
      descricao: m['descricao'] as String?,
      status: m['status'] as String? ?? 'Planejado',
      clienteNome: m['cliente_nome'] as String?,
      responsavelNome: m['responsavel_nome'] as String?,
      dataInicio: m['data_inicio'] as String?,
      dataFimPrevista: m['data_fim_prevista'] as String?,
      totalTarefas: m['total_tarefas'] as int? ?? 0,
      tarefasConcluidas: m['tarefas_concluidas'] as int? ?? 0,
      synced: m['synced'] as int? ?? 1,
    );
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'nome': nome,
        'descricao': descricao,
        'status': status,
        'cliente_nome': clienteNome,
        'responsavel_nome': responsavelNome,
        'data_inicio': dataInicio,
        'data_fim_prevista': dataFimPrevista,
        'total_tarefas': totalTarefas,
        'tarefas_concluidas': tarefasConcluidas,
        'synced': synced,
      };
}