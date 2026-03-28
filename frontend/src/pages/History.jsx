import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaEye } from 'react-icons/fa';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';

const History = ({
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToWishlist,
  onNavigateToCart,
  onNavigateToAbout,
  onLogout
}) => {
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    // Filter orders when activeFilter changes
    if (activeFilter === 'all') {
      setFilteredOrders(orders);
    } else {
      setFilteredOrders(orders.filter(order => order.status === activeFilter));
    }
  }, [activeFilter, orders]);

  const fetchOrders = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('http://127.0.0.1:5000/api/orders/', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setOrders(data.orders || []);
      } else {
        setError(data.error || 'Failed to load orders');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'processing': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'completed': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'cancelled': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusText = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const getPaymentMethodName = (method) => {
    switch (method) {
      case 'cash': return 'Cash on Delivery';
      case 'easypaisa': return 'EasyPaisa';
      case 'jazzcash': return 'JazzCash';
      default: return method;
    }
  };

  // Get counts for each status
  const getStatusCount = (status) => {
    if (status === 'all') return orders.length;
    return orders.filter(order => order.status === status).length;
  };

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'processing', label: 'Processing' },
    { key: 'completed', label: 'Completed' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header
        cartCount={0}
        wishlistCount={0}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={() => {}}
        onWishlistOpen={onNavigateToWishlist}
        onCartOpen={onNavigateToCart}
        onAboutOpen={onNavigateToAbout}
      />

      <div className="container mx-auto px-4 py-8">
        <RevealSection>
          <button
            onClick={onNavigateToHome}
            className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>

          <div className="max-w-4xl mx-auto">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-xl">
                <FaEye className="text-orange-400 text-2xl" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                  Order History
                </h1>
                <p className="text-gray-400">View all your past orders</p>
              </div>
            </div>

            {/* Filter Tabs with Counts */}
            <div className="flex gap-3 mb-6 overflow-x-auto pb-2">
              {filters.map((filter) => (
                <button
                  key={filter.key}
                  onClick={() => setActiveFilter(filter.key)}
                  className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                    activeFilter === filter.key
                      ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg'
                      : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                  }`}
                >
                  {filter.label}
                  <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-gray-800/50">
                    {getStatusCount(filter.key)}
                  </span>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="py-12 flex justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
              </div>
            ) : error ? (
              <div className="bg-red-900/20 border border-red-700/40 rounded-xl p-4 text-center">
                <p className="text-red-300">{error}</p>
                <button
                  onClick={fetchOrders}
                  className="mt-2 text-orange-400 hover:underline"
                >
                  Try Again
                </button>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-gray-800/50 rounded-2xl p-12 text-center border border-gray-700/50">
                <div className="text-6xl mb-4">
                  {activeFilter === 'all' ? '📦' : '🔍'}
                </div>
                <h3 className="text-2xl text-gray-300 mb-3">
                  {activeFilter === 'all' 
                    ? 'No orders yet' 
                    : `No ${activeFilter} orders found`}
                </h3>
                <p className="text-gray-500 mb-6">
                  {activeFilter === 'all' 
                    ? 'Start shopping to see your orders here!' 
                    : `You don't have any ${activeFilter} orders.`}
                </p>
                <button
                  onClick={onNavigateToHome}
                  className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <div
                    key={order.id}
                    className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all"
                  >
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                      <div>
                        <p className="text-gray-400 text-sm">Order #{order.order_number}</p>
                        <p className="text-white font-semibold">
                          {new Date(order.created_at).toLocaleDateString()} at{' '}
                          {new Date(order.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                          {getStatusText(order.status)}
                        </span>
                        <p className="text-2xl font-bold text-orange-400">
                          Rs. {order.total_amount.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-gray-700 pt-4 mt-2">
                      <p className="text-gray-400 text-sm mb-2">
                        Payment: {getPaymentMethodName(order.payment_method)} • {order.items?.length || 0} item(s)
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {order.items?.slice(0, 3).map((item, idx) => (
                          <span key={idx} className="text-gray-300 text-sm">
                            {item.product_name}{idx < Math.min(2, order.items.length - 1) ? ', ' : ''}
                          </span>
                        ))}
                        {order.items?.length > 3 && (
                          <span className="text-gray-500 text-sm">
                            +{order.items.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </RevealSection>
      </div>
    </div>
  );
};

export default History;