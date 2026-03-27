import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaHeart, FaShoppingCart, FaTimes } from 'react-icons/fa';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const Wishlist = ({ 
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToCart,
  onNavigateToAbout,
  onLogout
}) => {
  const [wishlist, setWishlist] = useState([]);
  const [notification, setNotification] = useState(null);

  // Load wishlist from storage on mount and listen for changes
  useEffect(() => {
    const loadWishlist = () => {
      const storedWishlist = Storage.getWishlist();
      setWishlist(storedWishlist);
    };
    
    loadWishlist();
    
    // Listen for storage changes from other tabs/windows
    window.addEventListener('storage', loadWishlist);
    
    return () => window.removeEventListener('storage', loadWishlist);
  }, []);

  const removeFromWishlist = (id) => {
    const updatedWishlist = wishlist.filter(item => item.id !== id);
    setWishlist(updatedWishlist);
    Storage.setWishlist(updatedWishlist);
  };

  const moveToCart = (item) => {
    // Get current cart
    const currentCart = Storage.getCart();
    
    // Check if item already in cart
    const existingItem = currentCart.find(cartItem => cartItem.id === item.id);
    
    if (existingItem) {
      // If item already in cart, increment quantity
      const updatedCart = currentCart.map(cartItem =>
        cartItem.id === item.id
          ? { ...cartItem, quantity: cartItem.quantity + 1 }
          : cartItem
      );
      Storage.setCart(updatedCart);
      setNotification(`${item.name} quantity updated in cart!`);
    } else {
      // Add new item to cart with quantity 1
      const updatedCart = [...currentCart, { ...item, quantity: 1 }];
      Storage.setCart(updatedCart);
      setNotification(`${item.name} added to cart!`);
    }
    
    // Remove from wishlist
    const updatedWishlist = wishlist.filter(wishlistItem => wishlistItem.id !== item.id);
    setWishlist(updatedWishlist);
    Storage.setWishlist(updatedWishlist);
    
    // Dispatch events to notify other components
    window.dispatchEvent(new Event('cartUpdated'));
    window.dispatchEvent(new Event('wishlistUpdated'));

    // Auto-dismiss notification after 3 seconds
    setTimeout(() => {
      setNotification(null);
    }, 3000);
  };

// Update the useEffect to also listen for wishlist updates
useEffect(() => {
  const loadWishlist = () => {
    const storedWishlist = Storage.getWishlist();
    setWishlist(storedWishlist);
  };
  
  loadWishlist();
  
  // Listen for storage changes from other tabs/windows
  window.addEventListener('storage', loadWishlist);
  // Listen for custom wishlist update events
  window.addEventListener('wishlistUpdated', loadWishlist);
  
  return () => {
    window.removeEventListener('storage', loadWishlist);
    window.removeEventListener('wishlistUpdated', loadWishlist);
  };
}, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header 
        cartCount={Storage.getCart().reduce((sum, item) => sum + (item.quantity || 1), 0)}
        wishlistCount={wishlist.length}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={onNavigateToHistory}
        onWishlistOpen={() => {}}
        onCartOpen={onNavigateToCart}
        onAboutOpen={onNavigateToAbout}
      />

      {/* Custom Notification */}
      {notification && (
        <div className="fixed top-6 left-1/2 transform -translate-x-1/2 z-[100] w-full max-w-md px-4 animate-slide-down">
          <div className="bg-green-500/90 backdrop-blur-md text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border border-green-400/30">
            <div className="bg-white/20 p-2 rounded-full">
              <FaShoppingCart className="text-white" />
            </div>
            <p className="font-semibold">{notification}</p>
          </div>
        </div>
      )}
      
      <div className="container mx-auto px-4 py-8">
        <RevealSection>
          {/* Back Button */}
          <button
            onClick={onNavigateToHome}
            className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>

          {/* Header */}
          <div className="max-w-6xl mx-auto mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-gradient-to-r from-red-500/20 to-pink-500/20 rounded-xl">
                <FaHeart className="text-red-400 text-2xl" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-red-400 to-pink-400 bg-clip-text text-transparent">
                  My Wishlist
                </h1>
                <p className="text-gray-400">Your saved favorites ({wishlist.length} items)</p>
              </div>
            </div>
          </div>
        </RevealSection>

        {/* Wishlist Items */}
        <div className="max-w-6xl mx-auto">
          {wishlist.length === 0 ? (
            <RevealSection>
              <div className="text-center py-16 bg-gray-800/50 rounded-2xl border border-gray-700/50">
                <div className="text-6xl mb-4">💔</div>
                <h3 className="text-2xl text-gray-300 mb-3">Your wishlist is empty</h3>
                <p className="text-gray-500 mb-6">Start adding items you love!</p>
                <button
                  onClick={onNavigateToHome}
                  className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform"
                >
                  Continue Shopping
                </button>
              </div>
            </RevealSection>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlist.map((item, index) => (
                <RevealSection key={item.id}>
                  <div 
                    className="bg-gray-800/50 backdrop-blur-sm rounded-2xl overflow-hidden border border-gray-700/50 hover:border-red-500/50 transition-all duration-300 hover:scale-[1.02] group"
                  >
                      {/* Image */}
                      <div className="relative h-48 overflow-hidden">
                        <img 
                          src={item.image} 
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <button
                          onClick={() => removeFromWishlist(item.id)}
                          className="absolute top-3 right-3 bg-gray-900/80 hover:bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                        >
                          <FaTimes />
                        </button>
                      </div>                  {/* Details */}
                    <div className="p-5">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-lg font-semibold text-white mb-1">{item.name}</h3>
                          <span className="text-gray-400 text-sm">{item.category}</span>
                        </div>
                        <span className="text-2xl font-bold text-orange-400">
                          Rs. {item.price.toLocaleString()}
                        </span>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-3 mt-4">
                        <button
                          onClick={() => moveToCart(item)}
                          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white hover:scale-105"
                        >
                          <FaShoppingCart />
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  </div>
                </RevealSection>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Wishlist;