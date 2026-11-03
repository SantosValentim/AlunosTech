import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../models/projeto.dart';
import '../services/auth_service.dart';
import '../services/sync_service.dart';
import 'tarefas_screen.dart';

/// Lista de projetos (cache SQLite + sync). Banner indica offline e quantas ações pendentes há na fila.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Projeto> _projetos = [];
  bool _loading = true;
  String? _erro;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  Future<void> _load({bool forceRemote = false}) async {
    setState(() {
      _loading = true;
      _erro = null;
    });
    try {
      final sync = context.read<SyncService>();
      final lista = await sync.getProjetos(forceRemote: forceRemote);
      if (!mounted) return;
      setState(() {
        _projetos = lista;
        _loading = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _erro = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _logout() async {
    final sync = context.read<SyncService>();
    final auth = context.read<AuthService>();
    await sync.clearLocalOnLogout();
    await auth.logout();
  }

  Color _statusColor(String status) {
    switch (status) {
      case 'EmAndamento':
        return Colors.amber;
      case 'Concluido':
        return Colors.green;
      case 'Cancelado':
        return Colors.redAccent;
      default:
        return Colors.blueGrey;
    }
  }

  String _statusLabel(String status) {
    switch (status) {
      case 'EmAndamento':
        return 'Em Andamento';
      case 'Concluido':
        return 'Concluído';
      case 'Cancelado':
        return 'Cancelado';
      default:
        return 'Planejado';
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthService>();
    final sync = context.watch<SyncService>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Projetos'),
        actions: [
          if (sync.isSyncing)
            const Padding(
              padding: EdgeInsets.all(14),
              child: SizedBox(
                width: 20,
                height: 20,
                child: CircularProgressIndicator(strokeWidth: 2),
              ),
            )
          else
            IconButton(
              tooltip: 'Sincronizar',
              icon: const Icon(Icons.sync),
              onPressed: () async {
                await sync.syncAll();
                await _load(forceRemote: true);
              },
            ),
          IconButton(
            tooltip: 'Sair',
            icon: const Icon(Icons.logout),
            onPressed: _logout,
          ),
        ],
      ),
      body: Column(
        children: [
          Material(
            color: sync.isOnline
                ? const Color(0xFF14532D)
                : const Color(0xFF7F1D1D),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              child: Row(
                children: [
                  Icon(
                    sync.isOnline ? Icons.cloud_done : Icons.cloud_off,
                    size: 18,
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      sync.isOnline
                          ? (sync.pendingCount > 0
                              ? 'Online · ${sync.pendingCount} pendente(s) na fila'
                              : 'Online · dados sincronizados')
                          : (sync.pendingCount > 0
                              ? 'Offline · ${sync.pendingCount} ação(ões) serão enviadas depois'
                              : 'Offline · exibindo cache local'),
                      style: const TextStyle(fontSize: 13),
                    ),
                  ),
                  Text(
                    auth.nome ?? '',
                    style: const TextStyle(fontSize: 12, color: Colors.white70),
                  ),
                ],
              ),
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _erro != null && _projetos.isEmpty
                    ? Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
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
                    : RefreshIndicator(
                        onRefresh: () => _load(forceRemote: true),
                        child: _projetos.isEmpty
                            ? ListView(
                                children: const [
                                  SizedBox(height: 120),
                                  Center(
                                    child: Text(
                                      'Nenhum projeto no cache.\nConecte-se para sincronizar.',
                                      textAlign: TextAlign.center,
                                    ),
                                  ),
                                ],
                              )
                            : ListView.builder(
                                padding: const EdgeInsets.all(12),
                                itemCount: _projetos.length,
                                itemBuilder: (context, i) {
                                  final p = _projetos[i];
                                  return Card(
                                    child: ListTile(
                                      title: Text(p.nome),
                                      subtitle: Text(
                                        [
                                          if (p.clienteNome != null)
                                            p.clienteNome!,
                                          _statusLabel(p.status),
                                          if (p.totalTarefas > 0)
                                            '${p.tarefasConcluidas}/${p.totalTarefas} tarefas',
                                        ].join(' · '),
                                      ),
                                      leading: CircleAvatar(
                                        backgroundColor:
                                            _statusColor(p.status).withValues(
                                          alpha: 0.25,
                                        ),
                                        child: Icon(
                                          Icons.folder_outlined,
                                          color: _statusColor(p.status),
                                        ),
                                      ),
                                      trailing: const Icon(Icons.chevron_right),
                                      onTap: () {
                                        Navigator.of(context).push(
                                          MaterialPageRoute(
                                            builder: (_) => TarefasScreen(
                                              projetoId: p.id,
                                              projetoNome: p.nome,
                                              projetoStatus: p.status,
                                            ),
                                          ),
                                        );
                                      },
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