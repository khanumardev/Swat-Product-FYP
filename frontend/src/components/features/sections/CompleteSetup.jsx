import React, { useEffect, useState } from 'react';
import { FaShoppingCart, FaPlus, FaStar } from 'react-icons/fa';
import { useCart } from '../../../context/CartContext';
import { useToast } from '../../../context/ToastContext';

const CompleteSetup = ({ selectedProduct, products, onAddToCart }) => {
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const [accessories, setAccessories] = useState([]);

  useEffect(() => {
    if (selectedProduct && selectedProduct.accessories) {
      // Find accessories from products that match the accessory IDs
      const matchedAccessories = products.filter(p => 
        selectedProduct.accessories.includes(p.id)
      );
      setAccessories(matchedAccessories);
    } else {
      // Show popular accessories
      const popularAccessories = products
        .filter(p => p.category === 'accessories' || p.price < 3000)
        .slice(0, 5);
      setAccessories(popularAccessories);
    }
  }, [selectedProduct, products]);

  if (accessories.length === 0) {
    return null;
  }

  return (
    <section id="complete-setup" className="py-12 bg-gradient-to-r from-gray-800/30 to-gray-900/30 rounded-2xl my-8 animate-scale-in">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-2xl font-bold text-orange-400">
              {selectedProduct ? `Complete Your ${selectedProduct.name} Setup` : 'Popular Accessories'}
            </h3>
            <p className="text-gray-400">
              {selectedProduct ? 'Enhance your experience with these accessories' : 'Complete your setup with these essentials'}
            </p>
          </div>
          {selectedProduct && (
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition"
            >
              View All
            </button>
          )}
        </div>
        
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-orange-500 scrollbar-track-gray-700">
          {accessories.map(accessory => (
            <div 
              key={accessory.id} 
              className="flex-shrink-0 w-64 bg-gray-800/50 rounded-xl p-4 hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 border border-gray-700/30 group"
            >
              <div className="relative h-40 overflow-hidden rounded-lg mb-4">
                <img 
                  src={accessory.image} 
                  alt={accessory.name}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </div>
              
              <h4 className="text-lg font-semibold text-white mb-2 line-clamp-1">{accessory.name}</h4>
              <div className="flex items-center gap-1 mb-3">
                {[...Array(5)].map((_, i) => (
                  <FaStar 
                    key={i} 
                    className={`text-sm ${i < Math.floor(accessory.rating || 4) ? 'text-yellow-400' : 'text-gray-600'}`}
                  />
                ))}
                <span className="text-gray-400 text-sm ml-2">({accessory.ratingCount || 0})</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-orange-400 font-bold">Rs. {(accessory.price || 0).toLocaleString()}</span>
                <button 
                  type="button"
                  onClick={async () => {
                    if (onAddToCart) {
                      onAddToCart(accessory);
                      return;
                    }
                    try {
                      await addToCart(accessory.id, 1);
                    } catch (e) {
                      showToast({ type: 'error', message: e?.message || 'Could not add to cart.' });
                    }
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform flex items-center gap-2"
                >
                  <FaPlus />
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
        
        {accessories.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Select a product to see recommended accessories
          </div>
        )}
      </div>
    </section>
  );
};

export default CompleteSetup;