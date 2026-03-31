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
import OrderHistory from '../pages/OrderHistory';
import OrderDetails from '../pages/OrderDetails';
import ForgotPassword from '../pages/ForgotPassword';
import { Storage } from '../utils/storage';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

const App = () => {
  const { totalItemCount, addToCart: addToCartApi } = useCart();
  const { showToast } = useToast();
  const [currentPage, setCurrentPage] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [previousProduct, setPreviousProduct] = useState(null);
  const [wishlist, setWishlist] = useState(Storage.getWishlist());
  const [currentOrderId, setCurrentOrderId] = useState(null);

  useEffect(() => {

    const authStatus = Storage.isAuthenticated();
    const adminStatus = Storage.isAdmin();
    setIsAuthenticated(authStatus);
    setIsAdmin(adminStatus);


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


  useEffect(() => {
    if (!isLoading && currentPage !== 'adminLogin' && window.location.pathname === '/admin') {
      window.history.replaceState(null, '', '/');
    }
  }, [currentPage, isLoading]);


  const navigateToHome = (scrollToProducts = false) => {
    setCurrentPage('home');

    if (scrollToProducts === true) {
      setTimeout(() => {
        const element = document.getElementById('our-products');
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }, 100);
    } else {

      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const navigateToLogin = () => {
    setCurrentPage('login');
    setIsAuthenticated(false);
    setIsAdmin(false);
  };
  const navigateToSignup = () => setCurrentPage('signup');
  const navigateToForgotPassword = () => setCurrentPage('forgot-password');
  const navigateToProfile = () => setCurrentPage('profile');
  const navigateToHistory = () => setCurrentPage('history');
  const navigateToOrderHistory = () => {
    setCurrentOrderId(null);
    setCurrentPage('order-history');
  };
  const navigateToOrderDetails = (orderId) => {
    setCurrentOrderId(orderId);
    setCurrentPage('order-details');
  };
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

  const syncWishlist = () => {
    const storedWishlist = Storage.getWishlist();
    setWishlist(storedWishlist);
  };

  useEffect(() => {
    const handleStorageUpdate = () => {
      syncWishlist();
    };

    window.addEventListener('wishlistUpdated', handleStorageUpdate);
    window.addEventListener('storage', handleStorageUpdate);

    return () => {
      window.removeEventListener('wishlistUpdated', handleStorageUpdate);
      window.removeEventListener('storage', handleStorageUpdate);
    };
  }, []);


  const moveFromWishlistToCart = async (product) => {
    try {
      await addToCartApi(product.id, 1);
      removeFromWishlist(product.id);
    } catch (e) {
      showToast({ type: 'error', message: e?.message || 'Could not add to cart.' });
    }
  };

  useEffect(() => {
    Storage.setWishlist(wishlist);
  }, [wishlist]);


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

    if (currentPage === 'forgot-password') {
      return <ForgotPassword
        onNavigateToLogin={navigateToLogin}
      />;
    }

    return <Login
      onNavigateToSignup={navigateToSignup}
      onLoginSuccess={handleLogin}
      onNavigateToForgotPassword={navigateToForgotPassword}
    />;
  }

  const wishlistCount = wishlist.length;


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
    case 'order-history':
      return (
        <OrderHistory
          onNavigateToHome={navigateToHome}
          onNavigateToProfile={navigateToProfile}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToAbout={navigateToAbout}
          onNavigateToCart={navigateToCart}
          onNavigateToOrderDetails={navigateToOrderDetails}
          onLogout={handleLogout}
        />
      );
    case 'order-details':
      return (
        <OrderDetails
          orderId={currentOrderId}
          onNavigateToHome={navigateToHome}
          onNavigateToProfile={navigateToProfile}
          onNavigateToHistory={navigateToOrderHistory}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToAbout={navigateToAbout}
          onNavigateToCart={navigateToCart}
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
          onNavigateToCart={navigateToCart}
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
      return (
        <ProductDetails
          selectedProduct={selectedProduct}
          wishlist={wishlist}
          onNavigateToHome={navigateToHome}
          onNavigateToAbout={navigateToAbout}
          onAddToWishlist={addToWishlist}
          onRemoveFromWishlist={removeFromWishlist}
          onNavigateToCart={navigateToCart}
          onNavigateToWishlist={navigateToWishlist}
          onNavigateToProfile={navigateToProfile}
          onNavigateToHistory={navigateToHistory}
          onLogout={handleLogout}
          cartCount={totalItemCount}
          wishlistCount={wishlistCount}
          isAdmin={isAdmin}
          onBackToAdmin={navigateToAdmin}
          onProductSelectForSetup={navigateToProductDetails}
          onBack={navigateBackFromDetails}
        />
      );
    }
    default: {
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
          wishlist={wishlist}
          onAddToWishlist={addToWishlist}
          onRemoveFromWishlist={removeFromWishlist}
          cartCount={totalItemCount}
          wishlistCount={wishlistCount}
        />
      );
    }
  }
};

export default App;
