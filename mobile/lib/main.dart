import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'services/auth_service.dart';
import 'services/api_service.dart';
import 'services/local_db.dart';
import 'services/connectivity_service.dart';
import 'services/sync_service.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';

/// AlunosTech Hub Mobile — offline-first

/// Fluxo:
/// - Auth: JWT em SharedPreferences (reabre app autenticado)
/// - Dados: SQLite local; API só para sincronizar
/// - Mutações: grava local + fila se offline; push ao reconectar
void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const AlunosTechApp());
}

class AlunosTechApp extends StatelessWidget {
  const AlunosTechApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthService()),
        ChangeNotifierProvider(create: (_) => ConnectivityService()),
        Provider(create: (_) => LocalDb()),
        ProxyProvider<AuthService, ApiService>(
          update: (_, auth, __) => ApiService(auth),
        ),
        ChangeNotifierProxyProvider3<LocalDb, ApiService, ConnectivityService,
            SyncService>(
          create: (ctx) => SyncService(
            ctx.read<LocalDb>(),
            ctx.read<ApiService>(),
            ctx.read<ConnectivityService>(),
          ),
          update: (_, db, api, conn, previous) =>
              previous ?? SyncService(db, api, conn),
        ),
      ],
      child: MaterialApp(
        title: 'AlunosTech Hub',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xFF3B82F6),
            brightness: Brightness.dark,
          ),
          useMaterial3: true,
        ),
        home: Consumer<AuthService>(
          builder: (context, auth, _) {
            if (auth.isLoading) {
              return const Scaffold(
                body: Center(child: CircularProgressIndicator()),
              );
            }
            return auth.isAuthenticated
                ? const HomeScreen()
                : const LoginScreen();
          },
        ),
      ),
    );
  }
}