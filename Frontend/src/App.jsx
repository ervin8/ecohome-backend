import { useState, useEffect } from 'react';
import axios from 'axios';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [products, setProducts] = useState([]);
  const [statsTrigger, setStatsTrigger] = useState(0);

  // Estados del Formulario Login
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Estados del Formulario Producto
  const [productName, setProductName] = useState('');
  const [productPrice, setProductPrice] = useState('');

  // Función reutilizable para obtener productos del backend
  const fetchProductsList = async () => {
    try {
      const response = await axios.get('http://localhost:3000/products');
      if (response.data && response.data.success) {
        setProducts(response.data.data);
      }
    } catch (error) {
      console.error('Error al cargar productos:', error);
    }
  };

  // Carga inicial del catálogo al abrir la app
  useEffect(() => {
    let isMounted = true;
    
    axios.get('http://localhost:3000/products')
      .then((response) => {
        if (isMounted && response.data && response.data.success) {
          setProducts(response.data.data);
        }
      })
      .catch((error) => console.error('Error inicial:', error));

    return () => {
      isMounted = false;
    };
  }, []);

  // Manejo de Inicio de Sesión
  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:3000/auth/login', {
        email: loginEmail,
        password: loginPassword
      });

      if (response.data && response.data.success) {
        const { token, role, name, id } = response.data;
        const userData = { id, name, role, email: loginEmail };

        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));

        setToken(token);
        setUser(userData);
        setLoginEmail('');
        setLoginPassword('');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error al iniciar sesión');
    }
  };

  // Manejo de Cierre de Sesión
  const handleLogout = () => {
    localStorage.clear();
    setToken('');
    setUser(null);
  };

  // Crear Producto y actualizar el contador en el Navbar al instante
  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(
        'http://localhost:3000/products',
        { name: productName, price: Number(productPrice), is_available: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data && response.data.success) {
        setProductName('');
        setProductPrice('');
        await fetchProductsList(); // Recarga el catálogo
        setStatsTrigger(prev => prev + 1); // Incrementa el contador (N)
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Error al crear producto');
    }
  };

  return (
    <div className="bg-light min-vh-100">
      <Navbar 
        token={token} 
        user={user} 
        statsTrigger={statsTrigger} 
        onLogout={handleLogout} 
      />

      <div className="container py-4">
        {!token ? (
          <div className="row justify-content-center my-4">
            <div className="col-md-5">
              <div className="card shadow-sm p-4 border-0">
                <h4 className="card-title text-center mb-3 fw-bold">Iniciar Sesión</h4>
                <form onSubmit={handleLogin}>
                  <div className="mb-3">
                    <label className="form-label">Correo Electrónico</label>
                    <input 
                      type="email" 
                      className="form-control" 
                      value={loginEmail} 
                      onChange={(e) => setLoginEmail(e.target.value)} 
                      required 
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Contraseña</label>
                    <input 
                      type="password" 
                      className="form-control" 
                      value={loginPassword} 
                      onChange={(e) => setLoginPassword(e.target.value)} 
                      required 
                    />
                  </div>
                  <button type="submit" className="btn btn-primary w-100 fw-semibold">
                    Ingresar
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : (
          user?.role === 'admin' && (
            <div className="card p-4 mb-4 shadow-sm border-0">
              <h4 className="fw-bold text-dark mb-3">➕ Registrar Nuevo Producto</h4>
              <form onSubmit={handleCreateProduct} className="row g-3">
                <div className="col-md-5">
                  <input 
                    type="text" 
                    className="form-control" 
                    placeholder="Nombre del producto (ej. Panel Solar 200W)" 
                    value={productName} 
                    onChange={(e) => setProductName(e.target.value)} 
                    required 
                  />
                </div>
                <div className="col-md-4">
                  <input 
                    type="number" 
                    className="form-control" 
                    placeholder="Precio en COP" 
                    value={productPrice} 
                    onChange={(e) => setProductPrice(e.target.value)} 
                    required 
                  />
                </div>
                <div className="col-md-3">
                  <button type="submit" className="btn btn-success w-100 fw-semibold">
                    Guardar Producto
                  </button>
                </div>
              </form>
            </div>
          )
        )}

        <h3 className="fw-bold mb-3 text-secondary">Catálogo Disponible</h3>
        <div className="row row-cols-1 row-cols-md-3 g-4">
          {products.map(prod => (
            <div className="col" key={prod.id}>
              <ProductCard product={prod} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;