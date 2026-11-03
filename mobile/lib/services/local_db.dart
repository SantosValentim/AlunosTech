import 'package:path/path.dart';
import 'package:sqflite/sqflite.dart';
import '../models/projeto.dart';
import '../models/tarefa.dart';

/// Banco SQLite local (cache offline-first + fila de ações pendentes).
/// Schema v2 alinhado aos models Projeto/Tarefa (toMap/fromMap).
class LocalDb {
  static const _dbName = 'alunostech_offline.db';
  static const _dbVersion = 2;

  Database? _db;

  Future<Database> get database async {
    if (_db != null) return _db!;
    _db = await _open();
    return _db!;
  }

  Future<Database> _open() async {
    final path = join(await getDatabasesPath(), _dbName);
    return openDatabase(
      path,
      version: _dbVersion,
      onCreate: (db, version) async {
        await _createSchema(db);
      },
      onUpgrade: (db, oldVersion, newVersion) async {
        if (oldVersion < 2) {
          await db.execute('DROP TABLE IF EXISTS projetos');
          await db.execute('DROP TABLE IF EXISTS tarefas');
          await db.execute('''
            CREATE TABLE IF NOT EXISTS pending_actions (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              action_type TEXT NOT NULL,
              entity_id INTEGER NOT NULL,
              payload TEXT,
              created_at TEXT NOT NULL
            )
          ''');
          await db.execute('''
            CREATE TABLE IF NOT EXISTS meta (
              key TEXT PRIMARY KEY,
              value TEXT
            )
          ''');
          await _createProjetosTarefas(db);
        }
      },
    );
  }

  Future<void> _createSchema(Database db) async {
    await _createProjetosTarefas(db);
    await db.execute('''
      CREATE TABLE pending_actions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        action_type TEXT NOT NULL,
        entity_id INTEGER NOT NULL,
        payload TEXT,
        created_at TEXT NOT NULL
      )
    ''');
    await db.execute('''
      CREATE TABLE meta (
        key TEXT PRIMARY KEY,
        value TEXT
      )
    ''');
  }

  Future<void> _createProjetosTarefas(Database db) async {
    await db.execute('''
      CREATE TABLE projetos (
        id INTEGER PRIMARY KEY,
        nome TEXT NOT NULL,
        descricao TEXT,
        status TEXT,
        cliente_nome TEXT,
        responsavel_nome TEXT,
        data_inicio TEXT,
        data_fim_prevista TEXT,
        total_tarefas INTEGER DEFAULT 0,
        tarefas_concluidas INTEGER DEFAULT 0,
        synced INTEGER DEFAULT 1
      )
    ''');
    await db.execute('''
      CREATE TABLE tarefas (
        id INTEGER PRIMARY KEY,
        projeto_id INTEGER NOT NULL,
        titulo TEXT NOT NULL,
        status TEXT NOT NULL,
        prioridade_descricao TEXT,
        projeto_nome TEXT,
        responsavel_nome TEXT,
        data_criacao TEXT,
        synced INTEGER DEFAULT 1
      )
    ''');
  }

  Future<void> replaceProjetos(List<Projeto> lista) async {
    final db = await database;
    final batch = db.batch();
    batch.delete('projetos');
    for (final p in lista) {
      batch.insert(
        'projetos',
        p.toMap(),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    }
    await batch.commit(noResult: true);
  }

  Future<List<Projeto>> getProjetos() async {
    final db = await database;
    final rows = await db.query('projetos', orderBy: 'nome');
    return rows.map(Projeto.fromMap).toList();
  }

  Future<void> replaceTarefas(int projetoId, List<Tarefa> lista) async {
    final db = await database;
    final batch = db.batch();
    batch.delete('tarefas', where: 'projeto_id = ?', whereArgs: [projetoId]);
    for (final t in lista) {
      batch.insert(
        'tarefas',
        t.toMap(),
        conflictAlgorithm: ConflictAlgorithm.replace,
      );
    }
    await batch.commit(noResult: true);
  }

  Future<List<Tarefa>> getTarefas(int projetoId) async {
    final db = await database;
    final rows = await db.query(
      'tarefas',
      where: 'projeto_id = ?',
      whereArgs: [projetoId],
      orderBy: 'id',
    );
    return rows.map(Tarefa.fromMap).toList();
  }

  Future<void> updateTarefaStatus(
    int id,
    String status, {
    int synced = 0,
  }) async {
    final db = await database;
    await db.update(
      'tarefas',
      {'status': status, 'synced': synced},
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  Future<void> enqueueAction(
    String type,
    int entityId, [
    String? payload,
  ]) async {
    final db = await database;
    await db.insert('pending_actions', {
      'action_type': type,
      'entity_id': entityId,
      'payload': payload,
      'created_at': DateTime.now().toUtc().toIso8601String(),
    });
  }

  Future<List<Map<String, dynamic>>> getPendingActions() async {
    final db = await database;
    return db.query('pending_actions', orderBy: 'id ASC');
  }

  Future<void> removePendingAction(int id) async {
    final db = await database;
    await db.delete('pending_actions', where: 'id = ?', whereArgs: [id]);
  }

  Future<void> removePendingForEntity(String type, int entityId) async {
    final db = await database;
    await db.delete(
      'pending_actions',
      where: 'action_type = ? AND entity_id = ?',
      whereArgs: [type, entityId],
    );
  }

  Future<int> countPending() async {
    final db = await database;
    final r = await db.rawQuery('SELECT COUNT(*) AS c FROM pending_actions');
    return (r.first['c'] as int?) ?? 0;
  }

  Future<void> setMeta(String key, String value) async {
    final db = await database;
    await db.insert(
      'meta',
      {'key': key, 'value': value},
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  Future<String?> getMeta(String key) async {
    final db = await database;
    final rows = await db.query('meta', where: 'key = ?', whereArgs: [key]);
    if (rows.isEmpty) return null;
    return rows.first['value'] as String?;
  }

  Future<void> clearAll() async {
    final db = await database;
    await db.delete('projetos');
    await db.delete('tarefas');
    await db.delete('pending_actions');
    await db.delete('meta');
  }
}