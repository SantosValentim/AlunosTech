import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

/// Serviço de autenticação JWT. Token e perfil ficam no SharedPreferences (sobrevivem a reinícios).
/// Offline: se já houver sessão salva, o app abre normalmente e usa o cache SQLite.
class AuthService extends ChangeNotifier {
  static const _baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://10.0.2.2:8080',
  );

  String? _token;
  String? _nome;
  String? _role;
  int? _userId;
  bool _loading = true;

  String? get token => _token;
  String? get nome => _nome;
  String? get role => _role;
  int? get userId => _userId;
  bool get isAuthenticated => _token != null && _token!.isNotEmpty;
  bool get isLoading => _loading;

  AuthService() {
    _loadSession();
  }

  Future<void> _loadSession() async {
    final prefs = await SharedPreferences.getInstance();
    _token = prefs.getString('token');
    _nome = prefs.getString('nome');
    _role = prefs.getString('role');
    _userId = prefs.getInt('userId');
    _loading = false;
    notifyListeners();
  }

  Future<bool> login(String email, String senha) async {
    try {
      final res = await http
          .post(
            Uri.parse('$_baseUrl/api/auth/login'),
            headers: {'Content-Type': 'application/json'},
            body: jsonEncode({'email': email, 'senha': senha}),
          )
          .timeout(const Duration(seconds: 15));

      if (res.statusCode != 200) return false;

      final data = jsonDecode(res.body) as Map<String, dynamic>;
      _token = data['token'] as String;
      _nome = data['nome'] as String?;
      _role = data['role'] as String?;
      _userId = (data['id'] as num?)?.toInt();

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('token', _token!);
      if (_nome != null) await prefs.setString('nome', _nome!);
      if (_role != null) await prefs.setString('role', _role!);
      if (_userId != null) await prefs.setInt('userId', _userId!);

      notifyListeners();
      return true;
    } catch (_) {
      // Sem rede no login: não há como autenticar pela primeira vez offline
      return false;
    }
  }

  Future<void> logout() async {
    _token = null;
    _nome = null;
    _role = null;
    _userId = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    notifyListeners();
  }
}