import React from 'react';
import ProductCard from './ProductCard';
import { useCart } from '../../../context/CartContext';

const FeaturedProducts = ({ onAddToCart, onAddToWishlist, onProductSelectForSetup, products, isAdmin = false }) => {
  const { addToCart } = useCart();  // Add this line to use cart context directly

  const handleAddToCart = async (product) => {
    if (onAddToCart) {
      onAddToCart(product);
    } else {
      // Fallback to direct cart context
      try {
        await addToCart(product.id, 1);
      } catch (error) {
        console.error('Error adding to cart:', error);
      }
    }
  };

  const featuredProducts = products;

  return (
    <section className="py-12 bg-gray-800 animate-slide-up" style={{ animationDelay: '1.2s' }}>
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {featuredProducts.map(product => (
            <ProductCard
              key={product.id}
              product={product}
              onAddToCart={() => handleAddToCart(product)}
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