# AlunosTech Hub — App Mobile (Flutter)

Aplicativo mobile do **AlunosTech Hub** (PIM VIII — UNIP).

## Funcionalidades

- Login com JWT (mesmo endpoint da API)
- Dashboard com indicadores
- Lista de projetos
- Lista de tarefas por projeto
- Conclusão de tarefas em campo
- Armazenamento seguro do token (SharedPreferences)
- Preparado para cache local (SQLite) e sincronização offline

## Pré-requisitos

- Flutter SDK 3.2+
- API AlunosTech rodando (Docker Compose ou local) na porta 8080

## Como executar

```bash
# No emulador Android, 10.0.2.2 aponta para o localhost do host
cd mobile
flutter pub get
flutter run
```

Para dispositivo físico ou iOS Simulator, ajuste a URL da API:

```bash
flutter run --dart-define=API_URL=http://SEU_IP:8080
```

## Credenciais de demonstração

- E-mail: `admin@alunostech.com`
- Senha: `Admin@123`

## Estrutura

```
lib/
├── main.dart
├── services/
│   ├── auth_service.dart
│   └── api_service.dart
└── screens/
    ├── login_screen.dart
    ├── home_screen.dart
    └── tarefas_screen.dart
```
