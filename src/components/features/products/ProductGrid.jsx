import React from 'react';
import ProductCard from './ProductCard';
import { PRODUCT_GRID_CATEGORIES } from '../../../data';

const ProductGrid = ({ 
    products, 
  activeCategory, 
  onCategoryChange, 
  onAddToCart, 
  onAddToWishlist,
  cartItems,
  wishlistItems,
  onRemoveFromCart,
  onRemoveFromWishlist,
  onUpdateCartQuantity,
  onProductSelectForSetup
}) => {
  const categories = PRODUCT_GRID_CATEGORIES;

  return (
    <section id="our-products" className="py-12 animate-slide-up" style={{ animationDelay: '1s' }}>
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <h2 className="text-3xl font-bold text-orange-400">Our Products</h2>
          
          <div className="flex flex-wrap gap-2">
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => onCategoryChange(category.id)}
                className={`px-4 py-2 rounded-lg transition-all ${activeCategory === category.id ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'}`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>
        
        {products.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-400 text-xl">No products found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                onAddToCart={() => onAddToCart(product)}
                onAddToWishlist={() => onAddToWishlist(product)}
                onProductSelectForSetup={onProductSelectForSetup}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductGrid;