import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'dart:convert';

// IP para Emulador Android 
const String baseUrl = 'http://localhost:3000';
void main() {
  runApp(const EcoHomeApp());
}

/// Punto de entrada principal de la interfaz gráfica del proyecto Flutter
class EcoHomeApp extends StatelessWidget {
  const EcoHomeApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'EcoHome Mobile',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        primarySwatch: Colors.green,
        useMaterial3: true,
      ),
      // Muestra la pantalla de verificación previa de sesión
      home: const AuthCheckScreen(),
    );
  }
}

// ==========================================
// PANTALLA DE VERIFICACIÓN DE AUTENTICACIÓN
// ==========================================
/// Comprueba si existe un token JWT previo en el almacenamiento local de la app
class AuthCheckScreen extends StatefulWidget {
  const AuthCheckScreen({super.key});

  @override
  State<AuthCheckScreen> createState() => _AuthCheckScreenState();
}

class _AuthCheckScreenState extends State<AuthCheckScreen> {
  @override
  void initState() {
    super.initState();
    _checkToken(); // Ejecuta la validación de credenciales al iniciar
  }

  /// Lee SharedPreferences para redirigir al Login o a la pantalla Principal
  void _checkToken() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('jwt_token');
    if (!mounted) return;

    if (token != null) {
      // Redirige al catálogo si ya hay token guardado
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const MainScreen()),
      );
    } else {
      // Redirige al formulario si no hay sesión iniciada
      Navigator.pushReplacement(
        context,
        MaterialPageRoute(builder: (_) => const LoginScreen()),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(child: CircularProgressIndicator()),
    );
  }
}

// ==========================================
// 1. PANTALLA DE LOGIN Y AUTENTICACIÓN JWT
// ==========================================
/// Formulario de autenticación de usuarios registrados
class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  // Controladores de texto con los valores por defecto del Administrador
  final _emailController = TextEditingController(text: 'admin@ecohome.com');
  final _passwordController = TextEditingController(text: 'password123!');
  bool _isLoading = false;

  /// Envía la petición POST al endpoint /auth/login del backend
  Future<void> _login() async {
    setState(() => _isLoading = true);
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode({
          'email': _emailController.text,
          'password': _passwordController.text,
        }),
      );

      final data = jsonDecode(response.body);

      // Si la respuesta es HTTP 200 OK y success es true, almacena el JWT
      if (response.statusCode == 200 && data['success'] == true) {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setString('jwt_token', data['token']);
        await prefs.setString('user_name', data['name'] ?? 'Usuario');

        if (!mounted) return;
        Navigator.pushReplacement(
          context,
          MaterialPageRoute(builder: (_) => const MainScreen()),
        );
      } else {
        _showError(data['message'] ?? 'Error al iniciar sesión');
      }
    } catch (e) {
      _showError('No se pudo conectar con el servidor Backend');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  /// Muestra una alerta emergente (SnackBar) con mensajes de error
  void _showError(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('EcoHome Store Mobile')),
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.eco, size: 80, color: Colors.green),
            const SizedBox(height: 16),
            TextField(
              controller: _emailController,
              decoration: const InputDecoration(
                labelText: 'Correo Electrónico',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _passwordController,
              obscureText: true,
              decoration: const InputDecoration(
                labelText: 'Contraseña',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 24),
            _isLoading
                ? const CircularProgressIndicator()
                : ElevatedButton(
                    onPressed: _login,
                    style: ElevatedButton.styleFrom(
                      minimumSize: const Size.fromHeight(50),
                    ),
                    child: const Text('Ingresar'),
                  ),
          ],
        ),
      ),
    );
  }
}

// ==========================================
// 2. PANTALLA PRINCIPAL (CONTENEDOR DE TABS)
// ==========================================
/// Contenedor con menú de navegación inferior (Catálogo y Chat Soporte)
class MainScreen extends StatefulWidget {
  const MainScreen({super.key});

  @override
  State<MainScreen> createState() => _MainScreenState();
}

class _MainScreenState extends State<MainScreen> {
  int _currentIndex = 0; // Controla la pestaña activa
  String _userName = '';
  int _userStatsCount = 0;

  @override
  void initState() {
    super.initState();
    _loadUserStats(); // Carga las métricas y trazabilidad del usuario
  }

  /// Consulta al endpoint protegido /users/me/stats usando el token JWT
  Future<void> _loadUserStats() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('jwt_token') ?? '';

    try {
      final response = await http.get(
        Uri.parse('$baseUrl/users/me/stats'),
        headers: {'Authorization': 'Bearer $token'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        setState(() {
          _userName = data['name'] ?? 'Usuario';
          _userStatsCount = data['total_products'] ?? 0;
        });
      }
    } catch (e) {
      debugPrint('Error al cargar métricas: $e');
    }
  }

  /// Cierra la sesión activa borrando el almacenamiento local
  Future<void> _logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    if (!mounted) return;
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(builder: (_) => const LoginScreen()),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        // Despliega el formato especificado: Nombre (N) en la barra principal
        title: Text('$_userName ($_userStatsCount)'),
        backgroundColor: Colors.green,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: _logout,
          )
        ],
      ),
      // Alterna entre la pestaña de Catálogo y la de Chat
      body: _currentIndex == 0 ? const CatalogTab() : const ChatTab(),
      bottomNavigationBar: BottomNavigationBar(
        currentIndex: _currentIndex,
        onTap: (index) => setState(() => _currentIndex = index),
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.shopping_bag),
            label: 'Catálogo',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.chat),
            label: 'Chat Soporte',
          ),
        ],
      ),
    );
  }
}

// ==========================================
// TAB 1: PESTAÑA DEL CATÁLOGO DE PRODUCTOS
// ==========================================
/// Consulta y renderiza el listado público de productos consumidos del backend
class CatalogTab extends StatefulWidget {
  const CatalogTab({super.key});

  @override
  State<CatalogTab> createState() => _CatalogTabState();
}

class _CatalogTabState extends State<CatalogTab> {
  List<dynamic> _products = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _fetchProducts(); // Realiza el GET al iniciar la pestaña
  }

  /// Obtiene los productos desde el endpoint /products
  Future<void> _fetchProducts() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/products'));
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        setState(() {
          _products = data['data'] ?? [];
          _isLoading = false;
        });
      }
    } catch (e) {
      setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) return const Center(child: CircularProgressIndicator());

    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: _products.length,
      itemBuilder: (context, index) {
        final item = _products[index];
        return Card(
          elevation: 2,
          margin: const EdgeInsets.symmetric(vertical: 8),
          child: ListTile(
            leading: const Icon(Icons.solar_power, color: Colors.green, size: 36),
            title: Text(
              item['name'] ?? '',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            // Muestra el creador del producto registrado en PostgreSQL
            subtitle: Text('🛠️ Creado por: ${item['creator_username'] ?? 'Anónimo'}'),
            trailing: Text(
              '\$${item['price']} COP',
              style: const TextStyle(color: Colors.green, fontWeight: FontWeight.bold),
            ),
          ),
        );
      },
    );
  }
}

// ==========================================
// TAB 2: PESTAÑA DEL CHAT EN TIEMPO REAL
// ==========================================
/// Establece la conexión bidireccional Socket.IO autenticada mediante JWT
class ChatTab extends StatefulWidget {
  const ChatTab({super.key});

  @override
  State<ChatTab> createState() => _ChatTabState();
}

class _ChatTabState extends State<ChatTab> {
  late IO.Socket _socket;
  final List<Map<String, dynamic>> _messages = [];
  final _messageController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _initSocket(); // Inicializa el cliente WebSocket al abrir el Tab
  }

  /// Conecta con el servidor Socket.IO enviando el JWT en las cabeceras de autenticación
  void _initSocket() async {
    final prefs = await SharedPreferences.getInstance();
    final token = prefs.getString('jwt_token') ?? '';

    // Configuración del cliente Socket.IO
    _socket = IO.io(
      baseUrl,
      IO.OptionBuilder()
        .setTransports(['websocket']) // Fuerza el transporte mediante WebSockets
        .disableAutoConnect()
        .setAuth({'token': token})     // Pasa el JWT para la validación del servidor
        .build(),
    );

    _socket.connect(); // Inicia la conexión con el servidor Node.js

    // Recibe el historial inicial emitido por el backend
    _socket.on('initial-messages', (data) {
      if (mounted) {
        setState(() {
          _messages.clear();
          for (var msg in data) {
            _messages.add(Map<String, dynamic>.from(msg));
          }
        });
      }
    });

    // Escucha en tiempo real los nuevos mensajes emitidos a la sala
    _socket.on('new-message', (data) {
      if (mounted) {
        setState(() {
          _messages.add(Map<String, dynamic>.from(data));
        });
      }
    });
  }

  /// Emite un nuevo mensaje de texto mediante el evento 'new-message'
  void _sendMessage() {
    if (_messageController.text.trim().isEmpty) return;
    _socket.emit('new-message', {'text': _messageController.text.trim()});
    _messageController.clear();
  }

  @override
  void dispose() {
    _socket.disconnect(); // Desconecta el WebSocket al salir para liberar memoria
    _socket.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        // Lista de mensajes en pantalla
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: _messages.length,
            itemBuilder: (context, index) {
              final msg = _messages[index];
              return Align(
                alignment: Alignment.centerLeft,
                child: Container(
                  margin: const EdgeInsets.symmetric(vertical: 4),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    color: Colors.green.shade100,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        msg['username'] ?? 'Usuario',
                        style: const TextStyle(
                          fontWeight: FontWeight.bold,
                          fontSize: 12,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(msg['text'] ?? ''),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
        // Campo de entrada de texto y botón de envío
        Padding(
          padding: const EdgeInsets.all(8.0),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _messageController,
                  decoration: const InputDecoration(
                    hintText: 'Escribe un mensaje...',
                    border: OutlineInputBorder(),
                  ),
                ),
              ),
              IconButton(
                icon: const Icon(Icons.send, color: Colors.green),
                onPressed: _sendMessage,
              )
            ],
          ),
        )
      ],
    );
  }
}