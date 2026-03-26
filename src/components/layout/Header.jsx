import React from 'react';
import { FaUser, FaHistory, FaHeart, FaShoppingCart, FaSignOutAlt } from 'react-icons/fa';

const Header = ({ 
  cartCount, 
  wishlistCount,
  onLogout,
  onProfileOpen,
  onHistoryOpen,
  onWishlistOpen,
  onCartOpen,
  onAboutOpen,
  isAdmin = false
}) => {
  // Prevent event bubbling and ensure functions are called
  const handleNavigation = (navigateFunction) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (navigateFunction) {
      navigateFunction();
    }
  };

  return (
    <header className="sticky top-0 z-50 backdrop-blur-sm">
      {/* Top Bar - Hide if Admin */}
      {!isAdmin && (
        <div className="bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 text-white py-3 animate-gradient-x">
          <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-3">
            <div className="text-sm font-medium tracking-wide animate-pulse-slow">
              🎉 Welcome to Swat Products! Exclusive deals await you!
            </div>
            
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <button 
                onClick={handleNavigation(onProfileOpen)}
                className="flex items-center gap-2 hover:text-orange-200 transition-all duration-300 hover:scale-105 group"
              >
                <div className="relative">
                  <FaUser className="group-hover:rotate-12 transition-transform duration-300" />
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full animate-ping opacity-75"></div>
                </div>
                <span>Profile</span>
              </button>
              
              <button 
                onClick={handleNavigation(onHistoryOpen)}
                className="flex items-center gap-2 hover:text-orange-200 transition-all duration-300 hover:scale-105 group"
              >
                <FaHistory className="group-hover:rotate-180 transition-transform duration-700" />
                <span>History</span>
              </button>
              
              <button 
                onClick={handleNavigation(onWishlistOpen)}
                className="flex items-center gap-2 hover:text-orange-200 transition-all duration-300 hover:scale-105 group relative"
              >
                <FaHeart className="group-hover:scale-125 transition-transform duration-300" />
                <span>Wishlist</span>
                {wishlistCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-bounce">
                    {wishlistCount}
                  </span>
                )}
              </button>
              
              <button 
                onClick={handleNavigation(onCartOpen)}
                className="flex items-center gap-2 hover:text-orange-200 transition-all duration-300 hover:scale-105 group relative"
              >
                <FaShoppingCart className="group-hover:rotate-6 transition-transform duration-300" />
                <span>Cart</span>
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-white text-orange-500 text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center animate-pulse">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Header */}
      <div className="bg-gray-800/95 py-5 shadow-2xl border-b border-gray-700/50">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            {/* Logo with animation */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full blur-xl opacity-30 animate-pulse"></div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent relative animate-gradient bg-300%">
                  Swat Products
                </h1>
              </div>
            </div>
            
            {/* Navigation - Hide if Admin */}
            {!isAdmin && (
              <nav className="hidden md:block">
                <ul className="flex gap-8">
                  <li>
                    <a 
                      href="#dashboard" 
                      className="text-gray-300 hover:text-orange-400 transition-all duration-300 font-medium group relative"
                    >
                      Dashboard
                      <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-orange-500 to-pink-500 group-hover:w-full transition-all duration-300"></span>
                    </a>
                  </li>
                  <li>
                    <button 
                      onClick={handleNavigation(onAboutOpen)}
                      className="text-gray-300 hover:text-orange-400 transition-all duration-300 font-medium group relative"
                    >
                      About Us
                      <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-orange-500 to-pink-500 group-hover:w-full transition-all duration-300"></span>
                    </button>
                  </li>
                  <li>
                    <a 
                      href="#our-products" 
                      className="text-gray-300 hover:text-orange-400 transition-all duration-300 font-medium group relative"
                    >
                      Products
                      <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-orange-500 to-pink-500 group-hover:w-full transition-all duration-300"></span>
                    </a>
                  </li>
                </ul>
              </nav>
            )}
            
            {/* Logout Button */}
            <button 
              onClick={handleNavigation(onLogout)}
              className="group relative overflow-hidden bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white px-6 py-2.5 rounded-lg transition-all duration-300 shadow-lg hover:shadow-2xl hover:scale-105"
            >
              <span className="relative z-10 flex items-center gap-2">
                <FaSignOutAlt className="group-hover:rotate-180 transition-transform duration-500" />
                Log Out
              </span>
              <div className="absolute inset-0 bg-white/10 translate-x-full group-hover:translate-x-0 transition-transform duration-500"></div>
            </button>
          </div>
          
          {/* Mobile Navigation - Hide if Admin */}
          {!isAdmin && (
            <nav className="md:hidden mt-4">
              <ul className="flex justify-center gap-6">
                <li>
                  <a href="#dashboard" className="text-gray-300 hover:text-orange-400 transition">Dashboard</a>
                </li>
                <li>
                  <button onClick={handleNavigation(onAboutOpen)} className="text-gray-300 hover:text-orange-400 transition">About Us</button>
                </li>
                <li>
                  <a href="#our-products" className="text-gray-300 hover:text-orange-400 transition">Products</a>
                </li>
              </ul>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;