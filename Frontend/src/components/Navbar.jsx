import { useEffect, useState } from 'react';
import axios from 'axios';

const Navbar = ({ token, user, statsTrigger, onLogout }) => {
  const [statsCount, setStatsCount] = useState(0);

  useEffect(() => {
    const fetchStats = async () => {
      if (!token) return;
      try {
        const response = await axios.get('http://localhost:3000/users/me/stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (response.data.success) {
          setStatsCount(response.data.total_products);
        }
      } catch (error) {
        console.error('Error al obtener estadísticas del usuario:', error);
      }
    };

    fetchStats();
  }, [token, statsTrigger]);

  return (
    <nav className="navbar navbar-dark bg-dark px-4 d-flex justify-content-between align-items-center">
      <span className="navbar-brand fw-bold text-success fs-4">EcoHome Store</span>
      
      <div className="d-flex align-items-center gap-3 text-white">
        {user ? (
          <>
            <span className="badge bg-primary fs-6 py-2 px-3">
              👤 {user.name || 'Usuario'} ({statsCount})
            </span>
            <button className="btn btn-outline-danger btn-sm" onClick={onLogout}>
              Cerrar Sesión
            </button>
          </>
        ) : (
          <span className="badge bg-secondary">Invitado</span>
        )}
      </div>
    </nav>
  );
};

export default Navbar;