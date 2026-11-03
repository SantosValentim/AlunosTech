import 'package:flutter/foundation.dart';
import '../models/projeto.dart';
import '../models/tarefa.dart';
import 'api_service.dart';
import 'connectivity_service.dart';
import 'local_db.dart';

/// Offline-first: SQLite + fila + sync com a API.
class SyncService extends ChangeNotifier {
  final LocalDb _db;
  final ApiService _api;
  final ConnectivityService _connectivity;

  bool _syncing = false;
  String? _lastError;
  int _pendingCount = 0;
  DateTime? _lastSyncAt;

  bool get isSyncing => _syncing;
  bool get isOnline => _connectivity.isOnline;
  String? get lastError => _lastError;
  int get pendingCount => _pendingCount;
  DateTime? get lastSyncAt => _lastSyncAt;

  SyncService(this._db, this._api, this._connectivity) {
    _connectivity.addListener(_onConnectivityChanged);
    _refreshPendingCount();
    _loadLastSync();
  }

  Future<void> _loadLastSync() async {
    final raw = await _db.getMeta('last_sync_at');
    if (raw != null) {
      _lastSyncAt = DateTime.tryParse(raw);
      notifyListeners();
    }
  }

  Future<void> _refreshPendingCount() async {
    _pendingCount = await _db.countPending();
    notifyListeners();
  }

  void _onConnectivityChanged() {
    notifyListeners();
    if (_connectivity.isOnline) {
      syncAll();
    }
  }

  Future<List<Projeto>> getProjetos({bool forceRemote = false}) async {
    var local = await _db.getProjetos();

    if (_connectivity.isOnline || forceRemote) {
      try {
        final remote = await _api.getProjetos();
        final projetos = remote
            .map((e) => Projeto.fromApi(Map<String, dynamic>.from(e as Map)))
            .toList();
        await _db.replaceProjetos(projetos);
        local = projetos;
        await _markSynced();
      } catch (e) {
        debugPrint('getProjetos remote falhou: $e');
        _lastError = e.toString();
        if (local.isEmpty) rethrow;
      }
    }

    notifyListeners();
    return local;
  }

  Future<List<Tarefa>> getTarefas(
    int projetoId, {
    bool forceRemote = false,
  }) async {
    var local = await _db.getTarefas(projetoId);

    if (_connectivity.isOnline || forceRemote) {
      try {
        await _flushPending();
        final remote = await _api.getTarefas(projetoId);
        final lista = remote
            .map((e) => Tarefa.fromApi(Map<String, dynamic>.from(e as Map)))
            .toList();
        await _db.replaceTarefas(projetoId, lista);
        local = lista;
        await _markSynced();
      } catch (e) {
        debugPrint('getTarefas remote falhou: $e');
        _lastError = e.toString();
        if (local.isEmpty) rethrow;
      }
    }

    await _refreshPendingCount();
    return local;
  }

  Future<void> concluirTarefa(int tarefaId) async {
    await atualizarStatusTarefa(tarefaId, 'Concluida');
  }

  Future<void> atualizarStatusTarefa(
    int tarefaId,
    String status, {
    String? expectedStatus,
  }) async {
    await _db.updateTarefaStatus(tarefaId, status, synced: 0);

    final online = await _connectivity.checkNow();
    if (online) {
      try {
        await _api.atualizarStatusTarefa(
          tarefaId,
          status,
          expectedStatus: expectedStatus,
        );
        await _db.updateTarefaStatus(tarefaId, status, synced: 1);
        await _db.removePendingForEntity('status_tarefa', tarefaId);
        await _db.removePendingForEntity('concluir_tarefa', tarefaId);
        await _markSynced();
        await _refreshPendingCount();
        return;
      } catch (e) {
        debugPrint('atualizarStatus online falhou → fila: $e');
        _lastError = e.toString();
        // Conflito 409: não enfileira — propaga para a UI atualizar
        if (e.toString().contains('alterada') ||
            e.toString().contains('Conflito') ||
            e.toString().contains('Atualize')) {
          rethrow;
        }
      }
    }

    await _db.removePendingForEntity('status_tarefa', tarefaId);
    await _db.removePendingForEntity('concluir_tarefa', tarefaId);
    await _db.enqueueAction('status_tarefa', tarefaId, status);
    await _refreshPendingCount();
  }

  Future<bool> syncAll() async {
    if (_syncing) return false;

    final online = await _connectivity.checkNow();
    if (!online) {
      _lastError = 'Sem conexão com a internet.';
      notifyListeners();
      return false;
    }

    _syncing = true;
    _lastError = null;
    notifyListeners();

    try {
      await _flushPending();
      await getProjetos(forceRemote: true);
      await _markSynced();
      await _refreshPendingCount();
      return _pendingCount == 0;
    } catch (e) {
      debugPrint('syncAll erro: $e');
      _lastError = e.toString();
      return false;
    } finally {
      _syncing = false;
      await _refreshPendingCount();
      notifyListeners();
    }
  }

  Future<void> _flushPending() async {
    final actions = await _db.getPendingActions();
    debugPrint('Fila offline: ${actions.length} item(ns)');

    for (final a in actions) {
      final id = _asInt(a['id']);
      final type = a['action_type']?.toString() ?? '';
      final entityId = _asInt(a['entity_id']);
      final payload = a['payload']?.toString();

      try {
        if (type == 'concluir_tarefa') {
          await _api.atualizarStatusTarefa(entityId, 'Concluida');
          await _db.updateTarefaStatus(entityId, 'Concluida', synced: 1);
        } else if (type == 'status_tarefa') {
          final status =
              (payload == null || payload.isEmpty) ? 'EmAndamento' : payload;
          await _api.atualizarStatusTarefa(entityId, status);
          await _db.updateTarefaStatus(entityId, status, synced: 1);
        }
        await _db.removePendingAction(id);
        debugPrint('Fila OK: $type #$entityId');
      } catch (e) {
        debugPrint('Fila FALHOU: $type #$entityId → $e');
        _lastError = e.toString();
      }
    }
  }

  static int _asInt(dynamic v) {
    if (v is int) return v;
    if (v is num) return v.toInt();
    return int.tryParse(v?.toString() ?? '') ?? 0;
  }

  Future<void> _markSynced() async {
    _lastSyncAt = DateTime.now().toUtc();
    await _db.setMeta('last_sync_at', _lastSyncAt!.toIso8601String());
  }

  Future<void> clearLocalOnLogout() async {
    await _db.clearAll();
    _pendingCount = 0;
    _lastSyncAt = null;
    _lastError = null;
    notifyListeners();
  }

  @override
  void dispose() {
    _connectivity.removeListener(_onConnectivityChanged);
    super.dispose();
  }
}