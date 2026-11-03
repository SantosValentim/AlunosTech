/// Modelo local de Tarefa (espelha o TarefaResponse da API).
class Tarefa {
  final int id;
  final int projetoId;
  final String titulo;
  final String status;
  final String prioridadeDescricao;
  final String? projetoNome;
  final String? responsavelNome;
  final String? dataCriacao;
  final int synced;

  Tarefa({
    required this.id,
    required this.projetoId,
    required this.titulo,
    required this.status,
    this.prioridadeDescricao = 'Média',
    this.projetoNome,
    this.responsavelNome,
    this.dataCriacao,
    this.synced = 1,
  });

  factory Tarefa.fromApi(Map<String, dynamic> j, {int? projetoId}) {
    return Tarefa(
      id: j['id'] as int,
      projetoId: projetoId ?? (j['projetoId'] as int? ?? 0),
      titulo: j['titulo']?.toString() ?? '',
      status: j['status']?.toString() ?? 'Pendente',
      prioridadeDescricao: j['prioridadeDescricao']?.toString() ?? 'Média',
      projetoNome: j['projetoNome']?.toString(),
      responsavelNome: j['responsavelNome']?.toString(),
      dataCriacao: j['dataCriacao']?.toString(),
      synced: 1,
    );
  }

  factory Tarefa.fromMap(Map<String, dynamic> m) {
    return Tarefa(
      id: m['id'] as int,
      projetoId: m['projeto_id'] as int,
      titulo: m['titulo'] as String? ?? '',
      status: m['status'] as String? ?? 'Pendente',
      prioridadeDescricao: m['prioridade_descricao'] as String? ?? 'Média',
      projetoNome: m['projeto_nome'] as String?,
      responsavelNome: m['responsavel_nome'] as String?,
      dataCriacao: m['data_criacao'] as String?,
      synced: m['synced'] as int? ?? 1,
    );
  }

  Map<String, dynamic> toMap() => {
        'id': id,
        'projeto_id': projetoId,
        'titulo': titulo,
        'status': status,
        'prioridade_descricao': prioridadeDescricao,
        'projeto_nome': projetoNome,
        'responsavel_nome': responsavelNome,
        'data_criacao': dataCriacao,
        'synced': synced,
      };

  Tarefa copyWith({String? status, int? synced}) => Tarefa(
        id: id,
        projetoId: projetoId,
        titulo: titulo,
        status: status ?? this.status,
        prioridadeDescricao: prioridadeDescricao,
        projetoNome: projetoNome,
        responsavelNome: responsavelNome,
        dataCriacao: dataCriacao,
        synced: synced ?? this.synced,
      );
}