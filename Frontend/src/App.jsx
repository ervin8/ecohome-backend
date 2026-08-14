// 1. IMPORTACIONES
import { useState, useEffect, useRef } from 'react'; // Hooks de React (useRef para conexiones Socket.IO)
import { io } from 'socket.io-client'; // Cliente WebSockets de Socket.IO
import './App.css';

// URL del Servidor Backend en Express
const BACKEND_URL = 'http://localhost:3000';

function App() {
  // ==========================================
  // ESTADOS Y REFERENCIAS
  // ==========================================

  // Estados para el Formulario de Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState('');

  // Persistencia de Token JWT y Datos de Usuario en localStorage
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  // Referencia mutable para el Socket (evita re-renders innecesarios en React)
  const socketRef = useRef(null);

  // Estados para el Chat
  const [messages, setMessages] = useState([]);     // Lista de mensajes en pantalla
  const [newMessage, setNewMessage] = useState(''); // Texto del mensaje a enviar

  // ==========================================
  // 1. LÓGICA DE AUTENTICACIÓN (LOGIN Y LOGOUT)
  // ==========================================

  const handleLogin = async (e) => {
    e.preventDefault(); // Evita recargar la página
    setErrorLogin('');

    try {
      const response = await fetch(`${BACKEND_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (data.success) {
        // Guarda credenciales y token JWT
        localStorage.setItem('token', data.token);
        const userData = { name: data.name, role: data.role, id: data.id };
        localStorage.setItem('user', JSON.stringify(userData));

        setToken(data.token);
        setUser(userData);
      } else {
        setErrorLogin(data.message || 'Error en credenciales');
      }
    } catch (error) {
      console.error(error);
      setErrorLogin('Error al conectar con el servidor');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
  };

  // ==========================================
  // 2. CONEXIÓN WEBSOCKET (SOCKET.IO)
  // ==========================================

  useEffect(() => {
    if (!token) return;

    // Conectar enviando el Token JWT
    socketRef.current = io(BACKEND_URL, {
      auth: { token },
    });

    // Cargar historial de los últimos 10 mensajes desde la BD
    socketRef.current.on('initial-messages', (initialMsgs) => {
      setMessages(initialMsgs);
    });

    // Escuchar nuevos mensajes en tiempo real
    socketRef.current.on('new-message', (incomingMsg) => {
      setMessages((prevMsgs) => [...prevMsgs, incomingMsg]);
    });

    // Manejo de errores de conexión
    socketRef.current.on('connect_error', (error) => {
      console.error('Error de conexión Socket:', error.message);
    });

    // Limpieza al desmontar vista o cerrar sesión
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [token]);

  // ==========================================
  // 3. ENVÍO DE MENSAJES VÍA WEBSOCKET
  // ==========================================

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !socketRef.current) return;

    // Emitir mensaje al backend
    socketRef.current.emit('new-message', { text: newMessage });
    setNewMessage('');
  };

  // ==========================================
  // 4. INTERFAZ GRÁFICA (JSX)
  // ==========================================

  // OPCIÓN A: Si NO hay sesión iniciada -> Formulario de Login
  if (!token) {
    return (
      <div style={{ maxWidth: '420px', margin: '50px auto', padding: '20px', border: '1px solid #ccc', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <h2>EcoHome Store - Chat Interno</h2>
        <h3>Iniciar Sesión</h3>

        {errorLogin && <p style={{ color: 'red', fontWeight: 'bold' }}>{errorLogin}</p>}

        <form onSubmit={handleLogin}>
          {/* BOTONES DE ACCESO RÁPIDO PARA PRUEBAS */}
          <div style={{ marginBottom: '15px', display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@ecohome.com');  // <-- Reemplaza por un correo real de tu PostgreSQL
                setPassword('123456');           // <-- Reemplaza por la clave real
              }}
              style={{ flex: 1, padding: '8px', fontSize: '0.85em', backgroundColor: '#e9ecef', border: '1px solid #ced4da', cursor: 'pointer', borderRadius: '4px', fontWeight: 'bold' }}
            >
              ⚡ Pruebas: Usuario 1
            </button>

            <button
              type="button"
              onClick={() => {
                setEmail('cliente@ecohome.com'); // <-- Reemplaza por otro correo real de tu PostgreSQL
                setPassword('123456');           // <-- Reemplaza por la clave real
              }}
              style={{ flex: 1, padding: '8px', fontSize: '0.85em', backgroundColor: '#e9ecef', border: '1px solid #ced4da', cursor: 'pointer', borderRadius: '4px', fontWeight: 'bold' }}
            >
              ⚡ Pruebas: Usuario 2
            </button>
          </div>

          <div style={{ marginBottom: '10px' }}>
            <label>Correo Electrónico:</label>
            <br />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="ejemplo@ecohome.com"
              style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Contraseña:</label>
            <br />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              style={{ width: '100%', padding: '8px', marginTop: '5px', boxSizing: 'border-box' }}
            />
          </div>

          <button
            type="submit"
            style={{ width: '100%', padding: '10px', backgroundColor: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '1em', fontWeight: 'bold' }}
          >
            Ingresar
          </button>
        </form>
      </div>
    );
  }

  // OPCIÓN B: Si SÍ hay sesión iniciada -> Chat en Tiempo Real
  return (
    <div style={{ maxWidth: '600px', margin: '30px auto', padding: '20px', border: '1px solid #ccc', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
      {/* Encabezado */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '10px' }}>
        <div>
          <h2 style={{ margin: 0 }}>EcoHome Store - Chat Interno</h2>
          <small>Usuario: <strong>{user?.name}</strong> ({user?.role})</small>
        </div>
        <button
          onClick={handleLogout}
          style={{ backgroundColor: '#dc3545', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
        >
          Cerrar Sesión
        </button>
      </div>

      {/* Historial de Mensajes */}
      <div style={{ height: '350px', overflowY: 'auto', border: '1px solid #ddd', padding: '10px', margin: '20px 0', borderRadius: '4px', backgroundColor: '#f9f9f9' }}>
        {messages.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#888' }}>No hay mensajes en el historial.</p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              style={{
                marginBottom: '12px',
                padding: '8px 12px',
                borderRadius: '6px',
                backgroundColor: msg.username === user?.name ? '#e2f0d9' : '#ffffff',
                border: '1px solid #e0e0e0',
                maxWidth: '80%',
                marginLeft: msg.username === user?.name ? 'auto' : '0',
              }}
            >
              <div style={{ fontSize: '0.8em', color: '#555', marginBottom: '2px' }}>
                <strong>{msg.username}</strong> - <small>{new Date(msg.created_at).toLocaleTimeString()}</small>
              </div>
              <div style={{ color: '#000' }}>{msg.text}</div>
            </div>
          ))
        )}
      </div>

      {/* Caja para escribir y enviar */}
      <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '10px' }}>
        <input
          type="text"
          placeholder="Escribe un mensaje..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          style={{ flex: 1, padding: '10px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
        <button
          type="submit"
          style={{ padding: '10px 20px', backgroundColor: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
        >
          Enviar
        </button>
      </form>
    </div>
  );
}

export default App;