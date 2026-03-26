import React from 'react';
import ProductCard from './ProductCard';

const FeaturedProducts = ({ onAddToCart, onAddToWishlist, onProductSelectForSetup, products, isAdmin = false }) => {
  const featuredProducts = products;

  return (
    <section className="py-12 bg-gray-800 animate-slide-up" style={{ animationDelay: '1.2s' }}>
      <div className="container mx-auto px-4">
        {/* <h2 className="text-3xl font-bold text-center mb-8 text-orange-400">Featured Products</h2> */}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {featuredProducts.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={() => onAddToCart && onAddToCart(product)}
              onAddToWishlist={() => onAddToWishlist && onAddToWishlist(product)}
              onProductSelectForSetup={onProductSelectForSetup}
              isAdmin={isAdmin}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedProducts;