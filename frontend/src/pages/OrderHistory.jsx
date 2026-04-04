import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaEye } from 'react-icons/fa';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';
import { useAuth } from '../context/AuthContext';

const OrderHistory = ({
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToWishlist,
  onNavigateToAbout,
  onNavigateToCart,
  onNavigateToOrderDetails,
  onLogout,
  wishlistCount, 
  cartCount
}) => {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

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
      case 'pending': return 'text-yellow-400 bg-yellow-400/10';
      case 'processing': return 'text-blue-400 bg-blue-400/10';
      case 'completed': return 'text-green-400 bg-green-400/10';
      case 'cancelled': return 'text-red-400 bg-red-400/10';
      default: return 'text-gray-400 bg-gray-400/10';
    }
  };

  const getStatusText = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={() => { }}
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
            ) : orders.length === 0 ? (
              <div className="bg-gray-800/50 rounded-2xl p-12 text-center border border-gray-700/50">
                <div className="text-6xl mb-4">📦</div>
                <h3 className="text-2xl text-gray-300 mb-3">No orders yet</h3>
                <p className="text-gray-500 mb-6">Start shopping to see your orders here!</p>
                <button
                  onClick={onNavigateToHome}
                  className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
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
                        {order.items?.length || 0} item(s)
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

                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={() => onNavigateToOrderDetails?.(order.id)}
                        className="px-4 py-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 rounded-lg transition flex items-center gap-2"
                      >
                        <FaEye size={14} />
                        View Details
                      </button>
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

export default OrderHistory;