import { useState, useEffect } from 'react';
import io from 'socket.io-client';

const API_URL = 'http://localhost:3000';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')) || null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const [products, setProducts] = useState([]);
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');
  const [userStats, setUserStats] = useState(0);

  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  // Carga inicial del catálogo de productos
  useEffect(() => {
    const loadProducts = async () => {
      try {
        const res = await fetch(`${API_URL}/products`);
        const data = await res.json();
        if (data.success) setProducts(data.data);
      } catch (err) {
        console.error('Error al cargar productos:', err);
      }
    };

    loadProducts();
  }, []);

  // Inicialización de WebSockets y Estadísticas de Usuario
  useEffect(() => {
    if (!token) return;

    const loadUserStats = async () => {
      try {
        const res = await fetch(`${API_URL}/users/me/stats`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) setUserStats(data.total_products);
      } catch (err) {
        console.error('Error al cargar métricas:', err);
      }
    };

    loadUserStats();

    const newSocket = io(API_URL, {
      auth: { token }
    });

    // Actualiza el estado dentro del evento 'connect' asíncrono
    newSocket.on('connect', () => {
      setSocket(newSocket);
    });

    newSocket.on('initial-messages', (initialMsgs) => {
      setMessages(initialMsgs);
    });

    newSocket.on('new-message', (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      newSocket.close();
      setSocket(null);
    };
  }, [token]);

  const refreshProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/products`);
      const data = await res.json();
      if (data.success) setProducts(data.data);
    } catch (err) {
      console.error('Error al recargar productos:', err);
    }
  };

  const refreshUserStats = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/users/me/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) setUserStats(data.total_products);
    } catch (err) {
      console.error('Error al recargar métricas:', err);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        setToken(data.token);
        setUser({ name: data.name, email: data.email });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({ name: data.name, email: data.email }));
      } else {
        alert(data.message || 'Error en login');
      }
    } catch (err) {
      console.error('Error en inicio de sesión:', err);
      alert('Error de conexión con el servidor');
    }
  };

  const handleLogout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    if (socket) socket.close();
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    if (!productName || !productPrice) return;

    try {
      const res = await fetch(`${API_URL}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ name: productName, price: parseFloat(productPrice) })
      });
      const data = await res.json();
      if (data.success) {
        setProductName('');
        setProductPrice('');
        refreshProducts();
        refreshUserStats();
      }
    } catch (err) {
      console.error('Error al crear el producto:', err);
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (socket && newMessage.trim()) {
      socket.emit('new-message', { text: newMessage });
      setNewMessage('');
    }
  };

  if (!token) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center', color: '#fff', backgroundColor: '#1a1a1a', minHeight: '100vh' }}>
        <h2>EcoHome Store - Iniciar Sesión</h2>
        <form onSubmit={handleLogin} style={{ display: 'inline-block', textAlign: 'left', marginTop: '1rem' }}>
          <div>
            <label>Correo electrónico:</label><br/>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: '250px', padding: '0.5rem', margin: '0.5rem 0' }} />
          </div>
          <div>
            <label>Contraseña:</label><br/>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ width: '250px', padding: '0.5rem', margin: '0.5rem 0' }} />
          </div>
          <button type="submit" style={{ padding: '0.5rem 1.5rem', cursor: 'pointer', marginTop: '1rem' }}>Ingresar</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', color: '#fff', backgroundColor: '#121212', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #333', paddingBottom: '1rem' }}>
        <h1>EcoHome Store</h1>
        <div>
          <span style={{ fontSize: '1.2rem', marginRight: '1rem' }}>👤 <strong>{user?.name} ({userStats})</strong></span>
          <button onClick={handleLogout} style={{ padding: '0.5rem 1rem', cursor: 'pointer' }}>Cerrar Sesión</button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginTop: '2rem' }}>
        <div>
          <h3>Agregar Nuevo Producto</h3>
          <form onSubmit={handleCreateProduct} style={{ background: '#1e1e1e', padding: '1rem', borderRadius: '8px', marginBottom: '2rem' }}>
            <div style={{ marginBottom: '0.5rem' }}>
              <input type="text" placeholder="Nombre del producto" value={productName} onChange={(e) => setProductName(e.target.value)} required style={{ width: '90%', padding: '0.5rem' }} />
            </div>
            <div style={{ marginBottom: '0.5rem' }}>
              <input type="number" step="0.01" placeholder="Precio" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} required style={{ width: '90%', padding: '0.5rem' }} />
            </div>
            <button type="submit" style={{ padding: '0.5rem 1rem', background: '#28a745', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Crear Producto</button>
          </form>

          <h3>Catálogo Disponible</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {products.map((p) => (
              <div key={p.id} style={{ background: '#1e1e1e', padding: '1rem', borderRadius: '8px', borderLeft: '4px solid #007bff' }}>
                <h4 style={{ margin: '0 0 0.5rem 0' }}>{p.name}</h4>
                <p style={{ margin: '0 0 0.5rem 0' }}>Precio: ${p.price}</p>
                <small style={{ color: '#aaa' }}>🛠️ Creado por: {p.creator_username || 'Admin'}</small>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h3>Chat de Soporte en Tiempo Real</h3>
          <div style={{ background: '#1e1e1e', borderRadius: '8px', padding: '1rem', height: '400px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '0.5rem' }}>
              {messages.map((m, idx) => (
                <div key={m.id || idx} style={{ background: '#2a2a2a', padding: '0.5rem 0.8rem', borderRadius: '6px' }}>
                  <strong>{m.username}: </strong>
                  <span>{m.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <input type="text" placeholder="Escribe un mensaje..." value={newMessage} onChange={(e) => setNewMessage(e.target.value)} style={{ flex: 1, padding: '0.5rem' }} />
              <button type="submit" style={{ padding: '0.5rem 1rem', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Enviar</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
