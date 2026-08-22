const ProductCard = ({ product }) => {
  return (
    <div className="card h-100 shadow-sm border-0">
      <div className="card-body d-flex flex-column">
        <h5 className="card-title text-dark fw-bold">{product.name}</h5>
        <p className="card-text text-success fs-5 fw-semibold">
          ${Number(product.price).toLocaleString('es-CO')} COP
        </p>
        
        <div className="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">
          <small className="text-muted">
            🛠️ Creado por: <strong>{product.creator_username || 'Anónimo'}</strong>
          </small>
          
          <span className={`badge ${product.is_available ? 'bg-success' : 'bg-secondary'}`}>
            {product.is_available ? 'Disponible' : 'Agotado'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;