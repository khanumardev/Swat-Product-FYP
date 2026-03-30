import React, { useState } from 'react';
import { FaChartBar, FaPlus, FaCogs, FaStar, FaSignOutAlt, FaBars, FaTimes, FaBoxOpen, FaCog } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import Dashboard from '../components/features/admin/Dashboard';
import AddProduct from '../components/features/admin/AddProduct';
import CompleteYourSetup from '../components/features/admin/CompleteYourSetup';
import FeaturedProducts from '../components/features/products/FeaturedProducts';
import AdminOrders from './AdminOrders';
import RevealSection from '../components/ui/RevealSection';
import { useProducts } from '../context/ProductContext';
import AdminRoute from '../components/features/admin/AdminRoute';
import AdminSettings from './AdminSettings';

const Admin = ({ onNavigateToHome, onLogout, onNavigateToProductDetails }) => {
  const { products, isLoading, error } = useProducts();
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: FaChartBar },
    { id: 'orders', label: 'Orders', icon: FaBoxOpen },
    { id: 'addProduct', label: 'Add New Product', icon: FaPlus },
    { id: 'completeSetup', label: 'Complete Your Setup', icon: FaCogs },
    { id: 'featuredProducts', label: 'Featured Products', icon: FaStar },
    { id: 'settings', label: 'Settings', icon: FaCog }
  ];

  const renderView = () => {
    switch (activeView) {
      case 'dashboard':
        return <Dashboard />;
      case 'orders':
        return <AdminOrders onNavigateToHome={onNavigateToHome} />;
      case 'addProduct':
        return <AddProduct />;
      case 'completeSetup':
        return <CompleteYourSetup />;
      case 'featuredProducts':
        const featuredOnly = products.filter(p => p.isFeatured === true);
        return (
          <FeaturedProducts
            key={featuredOnly.length}
            products={featuredOnly}
            onAddToCart={null}
            onAddToWishlist={null}
            onProductSelectForSetup={onNavigateToProductDetails}
            isAdmin={true}
          />
        );
      case 'settings':
        return <AdminSettings onLogout={onLogout} />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <AdminRoute onUnauthorized={onNavigateToHome}>
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white overflow-hidden">
        {/* Animated Background Elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-orange-500/5 to-pink-500/5 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-purple-500/5 to-blue-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        </div>

        {/* Header */}
        <Header
          cartCount={0}
          wishlistCount={0}
          onLogout={onLogout}
          onProfileOpen={() => { }}
          onHistoryOpen={() => { }}
          onWishlistOpen={() => { }}
          onCartOpen={() => { }}
          isAdmin={true}
        />

        {/* Main Content */}
        <div className="flex flex-col lg:flex-row relative z-10">
          {/* Mobile Sidebar Toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden fixed top-24 right-6 z-50 p-3 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full text-white hover:scale-110 transition-transform"
          >
            {sidebarOpen ? <FaTimes /> : <FaBars />}
          </button>

          {/* Sidebar */}
          <div
            className={`fixed lg:relative inset-y-0 left-0 w-64 bg-gray-800/95 border-r border-gray-700/50 transform transition-transform duration-300 lg:transform-none z-40 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
              }`}
            style={{ top: '80px' }}
          >
            <div className="p-6 space-y-4">
              <div className="mb-8">
                <h3 className="text-xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent mb-1">
                  Admin Panel
                </h3>
                <p className="text-gray-400 text-sm">{products.length} products</p>
              </div>

              <nav className="space-y-2">
                {navItems.map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveView(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 font-medium ${activeView === item.id
                          ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg'
                          : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'
                        }`}
                    >
                      <Icon className="text-lg" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>

              <div className="pt-6 border-t border-gray-700">
                <button
                  onClick={() => {
                    onNavigateToHome();
                    setSidebarOpen(false);
                  }}
                  className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors flex items-center gap-3 font-medium"
                >
                  <FaSignOutAlt />
                  Back to Home
                </button>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="flex-1 p-6 lg:p-8">
            <RevealSection className="max-w-7xl mx-auto">
              {isLoading && (
                <div className="py-12 flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
                    <p className="text-gray-400">Loading products...</p>
                  </div>
                </div>
              )}
              {!isLoading && error && (
                <div className="mb-6 p-4 bg-red-900/20 border border-red-700/40 rounded-xl">
                  <p className="text-red-300">{error}</p>
                </div>
              )}
              {renderView()}
            </RevealSection>
          </div>
        </div>

        {/* Footer */}
        <Footer />
      </div>
    </AdminRoute>
  );
};

export default Admin;
