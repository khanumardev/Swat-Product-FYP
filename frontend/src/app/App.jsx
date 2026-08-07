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
import TermsOfService from '../pages/TermsOfService';
import PrivacyPolicy from '../pages/PrivacyPolicy';
import FAQ from '../pages/FAQ';
import ShippingInfo from '../pages/ShippingInfo';
import ReturnsExchanges from '../pages/ReturnsExchanges';
import { Storage } from '../utils/storage';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useWishlist } from '../context/WishlistContext';

const STATIC_PAGES = [
  'terms-of-service',
  'privacy-policy',
  'faq',
  'shipping-info',
  'returns-exchanges'
];

const App = () => {
  const { totalItemCount, addToCart: addToCartApi } = useCart();
  const { showToast } = useToast();
  const { items: wishlistItems, count: wishlistCount, addToWishlist: addToWishlistApi, removeFromWishlist: removeFromWishlistApi } = useWishlist();
  const [currentPage, setCurrentPage] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [previousProduct, setPreviousProduct] = useState(null);
  const [currentOrderId, setCurrentOrderId] = useState(null);
  const [staticPageReturnTo, setStaticPageReturnTo] = useState('home');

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

  useEffect(() => {
    const handleAppNavigate = (event) => {
      const page = event.detail;
      if (!STATIC_PAGES.includes(page)) return;
      setStaticPageReturnTo((prev) => {
        if (isAuthenticated) return 'home';
        if (STATIC_PAGES.includes(currentPage)) return prev;
        return currentPage || prev;
      });
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('app-navigate', handleAppNavigate);
    return () => window.removeEventListener('app-navigate', handleAppNavigate);
  }, [isAuthenticated, currentPage]);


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
  const navigateToTerms = () => {
    setStaticPageReturnTo(isAuthenticated ? 'home' : 'signup');
    setCurrentPage('terms-of-service');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };
  const navigateToPrivacy = () => {
    setStaticPageReturnTo(isAuthenticated ? 'home' : 'signup');
    setCurrentPage('privacy-policy');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateBackFromStaticPage = () => {
    if (isAuthenticated) {
      if (staticPageReturnTo === 'home' || STATIC_PAGES.includes(staticPageReturnTo)) {
        navigateToHome();
      } else {
        setCurrentPage(staticPageReturnTo);
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return;
    }

    if (staticPageReturnTo === 'signup') {
      navigateToSignup();
    } else if (staticPageReturnTo === 'forgot-password') {
      navigateToForgotPassword();
    } else {
      navigateToLogin();
    }
  };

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

  const getStaticPageProps = () => ({
    onNavigateToHome: navigateBackFromStaticPage,
    onNavigateToProfile: isAuthenticated ? navigateToProfile : undefined,
    onNavigateToHistory: isAuthenticated ? navigateToHistory : undefined,
    onNavigateToWishlist: isAuthenticated ? navigateToWishlist : undefined,
    onNavigateToCart: isAuthenticated ? navigateToCart : undefined,
    onNavigateToAbout: isAuthenticated ? navigateToAbout : undefined,
    onLogout: handleLogout,
    backLabel: isAuthenticated
      ? 'Back to Home'
      : staticPageReturnTo === 'signup'
        ? 'Back to Sign Up'
        : 'Back to Login'
  });

  const renderStaticPage = () => {
    const props = getStaticPageProps();
    switch (currentPage) {
      case 'terms-of-service':
        return <TermsOfService {...props} />;
      case 'privacy-policy':
        return <PrivacyPolicy {...props} />;
      case 'faq':
        return <FAQ {...props} />;
      case 'shipping-info':
        return <ShippingInfo {...props} />;
      case 'returns-exchanges':
        return <ReturnsExchanges {...props} />;
      default:
        return null;
    }
  };


  const addToWishlist = async (product) => {
    try {
      await addToWishlistApi(product.id);
      showToast({ type: 'success', message: 'Added to wishlist!' });
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Could not add to wishlist' });
    }
  };

  const removeFromWishlist = async (productId) => {
    try {
      await removeFromWishlistApi(productId);
      showToast({ type: 'success', message: 'Removed from wishlist' });
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Could not remove from wishlist' });
    }
  };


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
    if (STATIC_PAGES.includes(currentPage)) {
      return renderStaticPage();
    }

    if (currentPage === 'signup') {
      return <Signup
        onNavigateToLogin={navigateToLogin}
        onSignupSuccess={handleSignup}
        onNavigateToTerms={navigateToTerms}
        onNavigateToPrivacy={navigateToPrivacy}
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

  if (STATIC_PAGES.includes(currentPage)) {
    return renderStaticPage();
  }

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
          wishlistCount={wishlistCount}
          cartCount={totalItemCount}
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
          wishlistCount={wishlistCount}
          cartCount={totalItemCount}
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
          wishlistCount={wishlistCount}
          cartCount={totalItemCount}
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
          wishlistCount={wishlistCount}
          cartCount={totalItemCount}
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
          wishlistCount={wishlistCount}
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
          wishlistCount={wishlistCount}
          cartCount={totalItemCount}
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
