import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/tarefa.dart';
import '../services/connectivity_service.dart';
import '../services/sync_service.dart';

/// Tarefas do projeto — offline-first + polling a cada 4s (quase tempo real).
class TarefasScreen extends StatefulWidget {
  final int projetoId;
  final String projetoNome;
  final String projetoStatus;

  const TarefasScreen({
    super.key,
    required this.projetoId,
    required this.projetoNome,
    this.projetoStatus = 'Planejado',
  });

  @override
  State<TarefasScreen> createState() => _TarefasScreenState();
}

class _TarefasScreenState extends State<TarefasScreen> {
  List<Tarefa> _tarefas = [];
  bool _loading = true;
  String? _erro;
  Timer? _pollTimer;

  bool get _projetoConcluido =>
      widget.projetoStatus == 'Concluido' ||
      widget.projetoStatus == 'Concluído';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _load(forceRemote: true);
    });
    // Quase tempo real: a cada 4s, se online, puxa da API
    _pollTimer = Timer.periodic(const Duration(seconds: 4), (_) {
      final online = context.read<ConnectivityService>().isOnline;
      if (online && mounted) {
        _load(forceRemote: true);
      }
    });
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _load({bool forceRemote = false}) async {
    // Evita flicker constante no polling: só mostra loading no 1º load
    if (_tarefas.isEmpty) {
      setState(() {
        _loading = true;
        _erro = null;
      });
    }
    try {
      final sync = context.read<SyncService>();
      final lista = await sync.getTarefas(
        widget.projetoId,
        forceRemote: forceRemote,
      );
      if (!mounted) return;
      setState(() {
        _tarefas = lista;
        _loading = false;
        _erro = null;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _erro = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _setStatus(Tarefa t, String status) async {
    if (_projetoConcluido) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Projeto concluído: não é possível alterar tarefas.'),
        ),
      );
      return;
    }

    final sync = context.read<SyncService>();
    final statusAnterior = t.status;

    setState(() {
      _tarefas = _tarefas
          .map(
            (x) => x.id == t.id ? x.copyWith(status: status, synced: 0) : x,
          )
          .toList();
    });

    try {
      await sync.atualizarStatusTarefa(
        t.id,
        status,
        expectedStatus: statusAnterior,
      );
    } catch (e) {
      if (!mounted) return;
      final msg = e.toString();
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            msg.contains('alterada') ||
                    msg.contains('Conflito') ||
                    msg.contains('Atualize')
                ? 'Outro usuário alterou tarefas. Atualizando a lista…'
                : msg,
          ),
        ),
      );
      await _load(forceRemote: true);
    }
  }

  Color _chipColor(String status) {
    switch (status) {
      case 'EmAndamento':
        return Colors.amber;
      case 'Concluida':
        return Colors.green;
      default:
        return Colors.blueGrey;
    }
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'EmAndamento':
        return 'Em andamento';
      case 'Concluida':
        return 'Concluída';
      case 'Pendente':
        return 'Pendente';
      default:
        return status;
    }
  }

  void _abrirMenuStatus(Tarefa t) {
    if (_projetoConcluido) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Projeto concluído: tarefas bloqueadas.')),
      );
      return;
    }

    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                title: Text('Tarefa: ${t.titulo}'),
                subtitle: Text('Status atual: ${_statusLabel(t.status)}'),
              ),
              const Divider(height: 1),
              if (t.status != 'Pendente')
                ListTile(
                  leading: const Icon(Icons.undo),
                  title: const Text('Marcar como Pendente'),
                  onTap: () {
                    Navigator.pop(ctx);
                    _setStatus(t, 'Pendente');
                  },
                ),
              if (t.status != 'EmAndamento')
                ListTile(
                  leading: const Icon(Icons.play_arrow),
                  title: const Text('Marcar Em andamento'),
                  onTap: () {
                    Navigator.pop(ctx);
                    _setStatus(t, 'EmAndamento');
                  },
                ),
              if (t.status != 'Concluida')
                ListTile(
                  leading: const Icon(Icons.check_circle_outline),
                  title: const Text('Concluir'),
                  onTap: () {
                    Navigator.pop(ctx);
                    _setStatus(t, 'Concluida');
                  },
                ),
              ListTile(
                leading: const Icon(Icons.close),
                title: const Text('Cancelar'),
                onTap: () => Navigator.pop(ctx),
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final online = context.watch<ConnectivityService>().isOnline;
    final sync = context.watch<SyncService>();

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.projetoNome),
        actions: [
          IconButton(
            tooltip: 'Atualizar da API',
            icon: const Icon(Icons.refresh),
            onPressed: _loading ? null : () => _load(forceRemote: true),
          ),
        ],
      ),
      body: Column(
        children: [
          Material(
            color: online ? Colors.green.shade800 : Colors.orange.shade900,
            child: SizedBox(
              width: double.infinity,
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                child: Row(
                  children: [
                    Icon(
                      online ? Icons.cloud_done : Icons.cloud_off,
                      size: 16,
                      color: Colors.white,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        online
                            ? (sync.pendingCount > 0
                                ? 'Online · ${sync.pendingCount} pendente(s) na fila'
                                : 'Online')
                            : 'Offline · alterações ficam na fila local',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                        ),
                      ),
                    ),
                    if (online && sync.pendingCount > 0)
                      TextButton(
                        onPressed: sync.isSyncing
                            ? null
                            : () async {
                                final ok = await sync.syncAll();
                                if (!context.mounted) return;
                                await _load(forceRemote: true);
                                if (!context.mounted) return;
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(
                                      ok
                                          ? 'Sincronizado com sucesso'
                                          : (sync.lastError ??
                                              'Falha ao sincronizar'),
                                    ),
                                  ),
                                );
                              },
                        child: Text(
                          sync.isSyncing ? 'Sincronizando…' : 'Sincronizar',
                          style: const TextStyle(color: Colors.white),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
          if (_projetoConcluido)
            Container(
              width: double.infinity,
              color: Colors.red.shade900,
              padding: const EdgeInsets.all(8),
              child: const Text(
                'Projeto concluído — status das tarefas bloqueado.',
                style: TextStyle(color: Colors.white, fontSize: 12),
                textAlign: TextAlign.center,
              ),
            ),
          Expanded(
            child: _loading && _tarefas.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : _erro != null && _tarefas.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(_erro!, textAlign: TextAlign.center),
                              const SizedBox(height: 12),
                              FilledButton(
                                onPressed: () => _load(forceRemote: true),
                                child: const Text('Tentar de novo'),
                              ),
                            ],
                          ),
                        ),
                      )
                    : _tarefas.isEmpty
                        ? const Center(
                            child: Text('Nenhuma tarefa neste projeto.'),
                          )
                        : RefreshIndicator(
                            onRefresh: () => _load(forceRemote: true),
                            child: ListView.separated(
                              physics: const AlwaysScrollableScrollPhysics(),
                              padding: const EdgeInsets.all(12),
                              itemCount: _tarefas.length,
                              separatorBuilder: (_, __) =>
                                  const SizedBox(height: 8),
                              itemBuilder: (context, i) {
                                final t = _tarefas[i];
                                return Card(
                                  child: ListTile(
                                    leading: Icon(
                                      t.status == 'Concluida'
                                          ? Icons.check_circle
                                          : t.status == 'EmAndamento'
                                              ? Icons.timelapse
                                              : Icons.radio_button_unchecked,
                                      color: _chipColor(t.status),
                                    ),
                                    title: Text(t.titulo),
                                    subtitle: Text(
                                      '${_statusLabel(t.status)}'
                                      '${t.prioridadeDescricao.isNotEmpty ? ' · ${t.prioridadeDescricao}' : ''}'
                                      '${t.synced == 0 ? ' · (local)' : ''}',
                                    ),
                                    trailing: IconButton(
                                      icon: const Icon(Icons.more_vert),
                                      onPressed: () => _abrirMenuStatus(t),
                                    ),
                                    onTap: () => _abrirMenuStatus(t),
                                  ),
                                );
                              },
                            ),
                          ),
          ),
        ],
      ),
    );
  }
}