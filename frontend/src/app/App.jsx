import React, { useState, useEffect } from 'react';
import Login from '../pages/Login';
import Signup from '../pages/Signup';
import Home from '../pages/Home';
import Profile from '../pages/Profile';
import History from '../pages/History';
import Wishlist from '../pages/Wishlist';
import Cart from '../pages/Cart';
import ProductDetails from '../pages/ProductDetails';
import Admin from '../pages/Admin';
import AdminLogin from '../pages/AdminLogin';
import AboutUs from '../pages/AboutUs';
import { Storage } from '../utils/storage';
import { ProductProvider } from '../context/ProductContext';

const App = () => {
  const [currentPage, setCurrentPage] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [previousProduct, setPreviousProduct] = useState(null);
  const [cart, setCart] = useState(Storage.getCart());
  const [wishlist, setWishlist] = useState(Storage.getWishlist());

  useEffect(() => {
    // Check authentication on load
    const authStatus = Storage.isAuthenticated();
    const adminStatus = Storage.isAdmin();
    setIsAuthenticated(authStatus);
    setIsAdmin(adminStatus);
    
    // Route based on authentication status
    if (adminStatus) {
      setCurrentPage('admin');
    } else if (authStatus) {
      setCurrentPage('home');
    } else {
      if (window.location.pathname === '/admin') {
        setCurrentPage('adminLogin');
      } else {
        setCurrentPage('login');
      }
    }
    
    setIsLoading(false);
  }, []);

  // Sync URL path
  useEffect(() => {
    if (!isLoading && currentPage !== 'adminLogin' && window.location.pathname === '/admin') {
      window.history.replaceState(null, '', '/');
    }
  }, [currentPage, isLoading]);

  // Navigation functions
  const navigateToHome = (scrollToProducts = false) => {
    setCurrentPage('home');
    // Only scroll if explicitly passed true (avoids event objects triggering it)
    if (scrollToProducts === true) {
      setTimeout(() => {
        const element = document.getElementById('our-products');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {
      // Scroll to top of home page
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const navigateToLogin = () => {
    setCurrentPage('login');
    setIsAuthenticated(false);
    setIsAdmin(false);
  };
  const navigateToSignup = () => setCurrentPage('signup');
  const navigateToProfile = () => setCurrentPage('profile');
  const navigateToHistory = () => setCurrentPage('history');
  const navigateToWishlist = () => setCurrentPage('wishlist');
  const navigateToCart = () => setCurrentPage('cart');
  const navigateToAdmin = () => setCurrentPage('admin');
  const navigateToAbout = () => setCurrentPage('about');

  const navigateToProductDetails = (product) => {
    if (currentPage === 'productDetails') {
      setPreviousProduct(selectedProduct);
    } else {
      setPreviousProduct(null);
    }
    setSelectedProduct(product);
    setCurrentPage('productDetails');
  };

  const navigateBackFromDetails = () => {
    if (previousProduct) {
      setSelectedProduct(previousProduct);
      setPreviousProduct(null);
      // Stay on same page context
    } else {
      navigateToHome(true);
    }
  };

  const handleLogin = (isAdminLogin = false) => {
    if (isAdminLogin) {
      Storage.setAdmin(true);
      Storage.setAuthenticated(true);
      setIsAdmin(true);
      setIsAuthenticated(true);
      setCurrentPage('admin');
    } else {
      Storage.setAuthenticated(true);
      setIsAuthenticated(true);
      navigateToHome();
    }
  };

  const handleSignup = () => {
    Storage.setAuthenticated(true);
    setIsAuthenticated(true);
    navigateToHome();
  };

  const handleLogout = () => {
    Storage.clearAllAuth();
    setIsAuthenticated(false);
    setIsAdmin(false);
    navigateToLogin();
  };

// Cart management
const addToCart = (product) => {
  setCart(prevCart => {
    const existingItem = prevCart.find(item => item.id === product.id);
    let updatedCart;
    if (existingItem) {
      updatedCart = prevCart.map(item => 
        item.id === product.id 
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      updatedCart = [...prevCart, { ...product, quantity: 1 }];
    }
    Storage.setCart(updatedCart);
    // Dispatch custom event
    window.dispatchEvent(new Event('cartUpdated'));
    return updatedCart;
  });
};

const removeFromCart = (productId) => {
  setCart(prevCart => {
    const updatedCart = prevCart.filter(item => item.id !== productId);
    Storage.setCart(updatedCart);
    // Dispatch custom event
    window.dispatchEvent(new Event('cartUpdated'));
    return updatedCart;
  });
};

// Add this new function to sync cart with localStorage
const syncCart = () => {
  const storedCart = Storage.getCart();
  setCart(storedCart);
};

// Add this useEffect to listen for cart updates
useEffect(() => {
  const handleCartUpdate = () => {
    syncCart();
  };
  
  window.addEventListener('cartUpdated', handleCartUpdate);
  window.addEventListener('storage', handleCartUpdate);
  
  return () => {
    window.removeEventListener('cartUpdated', handleCartUpdate);
    window.removeEventListener('storage', handleCartUpdate);
  };
}, []);

  // Wishlist management
  // Wishlist management
const addToWishlist = (product) => {
  setWishlist(prev => {
    if (!prev.some(item => item.id === product.id)) {
      const updatedWishlist = [...prev, product];
      Storage.setWishlist(updatedWishlist);
      window.dispatchEvent(new Event('wishlistUpdated'));
      return updatedWishlist;
    }
    return prev;
  });
};

const removeFromWishlist = (productId) => {
  setWishlist(prev => {
    const updatedWishlist = prev.filter(item => item.id !== productId);
    Storage.setWishlist(updatedWishlist);
    window.dispatchEvent(new Event('wishlistUpdated'));
    return updatedWishlist;
  });
};

// Add sync function for wishlist
const syncWishlist = () => {
  const storedWishlist = Storage.getWishlist();
  setWishlist(storedWishlist);
};

// Update the useEffect to handle both cart and wishlist updates
useEffect(() => {
  const handleStorageUpdate = () => {
    syncCart();
    syncWishlist();
  };
  
  window.addEventListener('cartUpdated', handleStorageUpdate);
  window.addEventListener('wishlistUpdated', handleStorageUpdate);
  window.addEventListener('storage', handleStorageUpdate);
  
  return () => {
    window.removeEventListener('cartUpdated', handleStorageUpdate);
    window.removeEventListener('wishlistUpdated', handleStorageUpdate);
    window.removeEventListener('storage', handleStorageUpdate);
  };
}, []);

  // Move product from wishlist to cart
  const moveFromWishlistToCart = (product) => {
    addToCart(product);
    removeFromWishlist(product.id);
  };

  // Save cart and wishlist to localStorage on changes
  useEffect(() => {
    Storage.setCart(cart);
  }, [cart]);

  useEffect(() => {
    Storage.setWishlist(wishlist);
  }, [wishlist]);

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // If not authenticated, only show login/signup
  if (!isAuthenticated) {
    if (currentPage === 'signup') {
      return <Signup 
        onNavigateToLogin={navigateToLogin} 
        onSignupSuccess={handleSignup}
      />;
    }
    
    if (currentPage === 'adminLogin') {
      return <AdminLogin 
        onLoginSuccess={handleLogin}
        onBackToLogin={navigateToLogin}
      />;
    }

    return <Login 
      onNavigateToSignup={navigateToSignup} 
      onLoginSuccess={handleLogin}
    />;
  }

  // Render authenticated pages
  switch (currentPage) {
    case 'profile':
      return (
        <Profile 
          onNavigateToHome={navigateToHome}
          onNavigateToHistory={navigateToHistory}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToCart={navigateToCart}
          onNavigateToAbout={navigateToAbout}
          onLogout={handleLogout}
        />
      );
    case 'history':
      return (
        <History 
          onNavigateToHome={navigateToHome}
          onNavigateToProfile={navigateToProfile}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToCart={navigateToCart}
          onNavigateToAbout={navigateToAbout}
          onLogout={handleLogout}
        />
      );
    case 'wishlist':
      return (
        <Wishlist 
          onNavigateToHome={navigateToHome}
          onNavigateToProfile={navigateToProfile}
          onNavigateToHistory={navigateToHistory}
          onNavigateToCart={navigateToCart}
          onNavigateToAbout={navigateToAbout}
          onLogout={handleLogout}
        />
      );
    case 'cart':
      return (
        <Cart 
          onNavigateToHome={navigateToHome}
          onNavigateToProfile={navigateToProfile}
          onNavigateToHistory={navigateToHistory}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToAbout={navigateToAbout}
          onLogout={handleLogout}
        />
      );
    case 'about':
      return (
        <AboutUs 
          onNavigateToHome={navigateToHome}
          onNavigateToProfile={navigateToProfile}
          onNavigateToHistory={navigateToHistory}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToCart={navigateToCart}
          onLogout={handleLogout}
        />
      );
    case 'admin':
      return (
        <Admin 
          onNavigateToHome={navigateToHome} 
          onLogout={handleLogout}
          onNavigateToProductDetails={navigateToProductDetails}
        />
      );
    case 'productDetails': {
      const cartCount = cart.reduce((total, item) => total + (item.quantity || 1), 0);
      const wishlistCount = wishlist.length;
      return (
        <ProductDetails 
          selectedProduct={selectedProduct}
          cart={cart}
          wishlist={wishlist}
          onNavigateToHome={navigateToHome}
          onNavigateToAbout={navigateToAbout}
          onAddToCart={addToCart}
          onAddToWishlist={addToWishlist}
          onRemoveFromCart={removeFromCart}
          onRemoveFromWishlist={removeFromWishlist}
          onNavigateToCart={navigateToCart}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToProfile={navigateToProfile}
          onNavigateToHistory={navigateToHistory}
          onLogout={handleLogout}
          cartCount={cartCount}
          wishlistCount={wishlistCount}
          isAdmin={isAdmin}
          onBackToAdmin={navigateToAdmin}
          onProductSelectForSetup={navigateToProductDetails}
          onBack={navigateBackFromDetails}
        />
      );
    }
    default: {
      const defaultCartCount = cart.reduce((total, item) => total + (item.quantity || 1), 0);
      const defaultWishlistCount = wishlist.length;
      return (
        <Home 
          onLogout={handleLogout}
          onNavigateToProfile={navigateToProfile}
          onNavigateToHistory={navigateToHistory}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToCart={navigateToCart}
          onNavigateToAbout={navigateToAbout}
          onNavigateToProductDetails={navigateToProductDetails}
          onNavigateToHome={navigateToHome}
          cart={cart}
          wishlist={wishlist}
          onAddToCart={addToCart}
          onAddToWishlist={addToWishlist}
          onRemoveFromCart={removeFromCart}
          onRemoveFromWishlist={removeFromWishlist}
          cartCount={defaultCartCount}
          wishlistCount={defaultWishlistCount}
        />
      );
    }
  }
};

export default App;