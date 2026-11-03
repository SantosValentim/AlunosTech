import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'auth_service.dart';

/// Cliente HTTP autenticado para a API AlunosTech Hub.
/// Emulador Android: 10.0.2.2 = localhost do PC.
class ApiService {
  static const baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:8080',
  );

  final AuthService _auth;

  ApiService(this._auth);

  Map<String, String> get _headers => {
        'Content-Type': 'application/json',
        if (_auth.token != null && _auth.token!.isNotEmpty)
          'Authorization': 'Bearer ${_auth.token}',
      };

  String _erro(http.Response res, String fallback) {
    try {
      final body = jsonDecode(res.body);
      if (body is Map && body['erro'] != null) return body['erro'].toString();
      if (body is Map && body['title'] != null) return body['title'].toString();
    } catch (_) {}
    return '$fallback (HTTP ${res.statusCode})';
  }

  Future<List<dynamic>> getProjetos() async {
    final res = await http
        .get(Uri.parse('$baseUrl/api/projetos'), headers: _headers)
        .timeout(const Duration(seconds: 15));
    if (res.statusCode != 200) {
      throw Exception(_erro(res, 'Erro ao listar projetos'));
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<List<dynamic>> getTarefas(int projetoId) async {
    final res = await http
        .get(
          Uri.parse('$baseUrl/api/projetos/$projetoId/tarefas'),
          headers: _headers,
        )
        .timeout(const Duration(seconds: 15));
    if (res.statusCode != 200) {
      throw Exception(_erro(res, 'Erro ao listar tarefas'));
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<void> concluirTarefa(int id) async {
    final res = await http
        .patch(
          Uri.parse('$baseUrl/api/tarefas/$id/concluir'),
          headers: _headers,
        )
        .timeout(const Duration(seconds: 15));
    if (res.statusCode != 204 && res.statusCode != 200) {
      throw Exception(_erro(res, 'Erro ao concluir tarefa'));
    }
  }

  /// [expectedStatus]: status que o app viu (controle de concorrência).
  /// API retorna 409 se outro cliente já alterou a tarefa.
  Future<void> atualizarStatusTarefa(
    int id,
    String status, {
    String? expectedStatus,
  }) async {
    final params = <String, String>{'status': status};
    if (expectedStatus != null && expectedStatus.isNotEmpty) {
      params['expectedStatus'] = expectedStatus;
    }
    final uri = Uri.parse('$baseUrl/api/tarefas/$id/status').replace(
      queryParameters: params,
    );
    debugPrint('PATCH $uri');
    final res = await http
        .patch(uri, headers: _headers)
        .timeout(const Duration(seconds: 15));
    debugPrint('PATCH status → ${res.statusCode}');
    if (res.statusCode == 409) {
      throw Exception(_erro(res, 'Conflito: atualize a lista'));
    }
    if (res.statusCode != 204 && res.statusCode != 200) {
      throw Exception(_erro(res, 'Erro ao atualizar status'));
    }
  }
}