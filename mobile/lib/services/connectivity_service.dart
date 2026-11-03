import 'dart:async';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter/foundation.dart';

/// Monitora conectividade de rede (Wi‑Fi / dados móveis).
/// Offline-first: a UI não bloqueia se a rede cair, o SyncService reage a este stream.
class ConnectivityService extends ChangeNotifier {
  final Connectivity _connectivity = Connectivity();
  StreamSubscription<List<ConnectivityResult>>? _sub;
  bool _online = true;

  bool get isOnline => _online;

  ConnectivityService() {
    _init();
  }

  Future<void> _init() async {
    final result = await _connectivity.checkConnectivity();
    _online = _hasConnection(result);
    notifyListeners();

    _sub = _connectivity.onConnectivityChanged.listen((results) {
      final wasOnline = _online;
      _online = _hasConnection(results);
      if (wasOnline != _online) {
        notifyListeners();
      }
    });
  }

  bool _hasConnection(List<ConnectivityResult> results) {
    if (results.isEmpty) return false;
    return results.any((r) =>
        r == ConnectivityResult.wifi ||
        r == ConnectivityResult.mobile ||
        r == ConnectivityResult.ethernet);
  }

  /// Verificação pontual (útil antes de uma mutação).
  Future<bool> checkNow() async {
    final result = await _connectivity.checkConnectivity();
    _online = _hasConnection(result);
    return _online;
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }
}