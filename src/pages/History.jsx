import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaCheckCircle, FaShippingFast, FaBox, FaTimesCircle } from 'react-icons/fa';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const History = ({ 
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToWishlist,
  onNavigateToCart,
  onNavigateToAbout,
  onLogout
}) => {
  const [filter, setFilter] = useState('all');
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);

  // Load orders, cart, and wishlist from storage on mount and when page becomes visible
  useEffect(() => {
    const loadData = () => {
      const savedOrders = Storage.getOrders();
      setOrders(savedOrders);
      const savedCart = Storage.getCart();
      setCart(savedCart);
      const savedWishlist = Storage.getWishlist();
      setWishlist(savedWishlist);
    };

    // Load on mount
    loadData();

    // Reload when page visibility changes (user returns to tab)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'delivered': return <FaCheckCircle className="text-green-500" />;
      case 'processing': return <FaBox className="text-yellow-500 animate-pulse" />;
      case 'shipped': return <FaShippingFast className="text-blue-500" />;
      default: return <FaTimesCircle className="text-red-500" />;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'delivered': return 'bg-gradient-to-r from-green-500 to-emerald-600';
      case 'processing': return 'bg-gradient-to-r from-yellow-500 to-amber-600';
      case 'shipped': return 'bg-gradient-to-r from-blue-500 to-cyan-600';
      default: return 'bg-gradient-to-r from-red-500 to-pink-600';
    }
  };

  const filteredOrders = filter === 'all' 
    ? orders 
    : orders.filter(order => order.status === filter);

  const cartCount = cart.reduce((total, item) => total + (item.quantity || 1), 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header 
        cartCount={Storage.getCart().reduce((sum, item) => sum + (item.quantity || 1), 0)}
        wishlistCount={Storage.getWishlist().length}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={() => {}}
        onWishlistOpen={onNavigateToWishlist}
        onCartOpen={onNavigateToCart}
        onAboutOpen={onNavigateToAbout}
      />
      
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
            <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent mb-2">
              Purchase History
            </h1>
            <p className="text-gray-400">Track and view your past orders</p>
          </div>
        </RevealSection>

        {/* Filters */}
        <RevealSection>
          <div className="max-w-6xl mx-auto mb-8">
            <div className="flex flex-wrap gap-3">
              {['all', 'delivered', 'processing', 'shipped'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-5 py-2.5 rounded-lg font-medium transition-all duration-300 ${filter === status ? `${getStatusColor(status)} text-white shadow-lg` : 'bg-gray-800 text-gray-300 hover:bg-gray-700'}`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </RevealSection>

        {/* Orders List */}
        <div className="max-w-6xl mx-auto space-y-6">
          {filteredOrders.length === 0 ? (
            <RevealSection>
              <div className="text-center py-12 bg-gray-800/50 rounded-2xl border border-gray-700/50">
                <div className="text-6xl mb-4">📦</div>
                <h3 className="text-xl text-gray-300 mb-2">No orders found</h3>
                <p className="text-gray-500">You haven't placed any orders yet.</p>
              </div>
            </RevealSection>
          ) : (
            filteredOrders.map((order, index) => (
              <RevealSection key={order.id}>
                <div 
                  className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl overflow-hidden border border-gray-700/50 hover:border-orange-500/50 transition-all duration-300 hover:scale-[1.005] group"
                >
                  <div className="p-6">
                    {/* Order Header */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                      <div>
                        <h3 className="text-xl font-bold text-white">{order.id}</h3>
                        <p className="text-gray-400">{order.date}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-4 py-1.5 rounded-full text-white text-sm font-medium ${getStatusColor(order.status)}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                        {getStatusIcon(order.status)}
                      </div>
                    </div>

                    {/* Order Items */}
                    <div className="mb-6">
                      <h4 className="text-lg font-semibold text-gray-300 mb-3">Items</h4>
                      <div className="space-y-3">
                        {order.items.map((item, idx) => (
                          <div 
                            key={idx} 
                            className="flex justify-between items-center bg-gray-900/50 rounded-xl p-4 border border-gray-700/50 hover:border-orange-500/30 transition-all"
                          >
                            <div>
                              <p className="text-white font-medium">{item.name}</p>
                              <p className="text-gray-400 text-sm">Quantity: {item.quantity}</p>
                            </div>
                            <p className="text-orange-400 font-bold">Rs. {(item.price * item.quantity).toLocaleString()}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Order Footer */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pt-6 border-t border-gray-700/50">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-400">Payment Method:</span>
                        <span className="text-white font-medium">{order.paymentMethod}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-gray-400">Total Amount</p>
                        <p className="text-2xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                          Rs. {order.total.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </RevealSection>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default History;