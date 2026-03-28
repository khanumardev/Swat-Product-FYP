import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaTruck, FaCheckCircle, FaClock, FaTimesCircle } from 'react-icons/fa';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';

const OrderDetails = ({
  orderId,
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToWishlist,
  onNavigateToAbout,
  onNavigateToCart,
  onLogout
}) => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  const fetchOrderDetails = async () => {
    const token = localStorage.getItem('token');
    if (!token || !orderId) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(`http://127.0.0.1:5000/api/orders/${orderId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setOrder(data.order);
      } else {
        setError(data.error || 'Failed to load order details');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <FaClock className="text-yellow-400 text-xl" />;
      case 'processing': return <FaTruck className="text-blue-400 text-xl" />;
      case 'completed': return <FaCheckCircle className="text-green-400 text-xl" />;
      case 'cancelled': return <FaTimesCircle className="text-red-400 text-xl" />;
      default: return null;
    }
  };

  const getPaymentMethodName = (method) => {
    switch (method) {
      case 'cash': return 'Cash on Delivery';
      case 'easypaisa': return 'EasyPaisa';
      case 'jazzcash': return 'JazzCash';
      default: return method;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <Header
          cartCount={0}
          wishlistCount={0}
          onLogout={onLogout}
          onProfileOpen={onNavigateToProfile}
          onHistoryOpen={onNavigateToHistory}
          onWishlistOpen={onNavigateToWishlist}
          onCartOpen={onNavigateToCart}
          onAboutOpen={onNavigateToAbout}
        />
        <div className="container mx-auto px-4 py-8 text-center">
          <div className="bg-red-900/20 border border-red-700/40 rounded-xl p-8 max-w-md mx-auto">
            <p className="text-red-300">{error || 'Order not found'}</p>
            <button
              onClick={onNavigateToHistory}
              className="mt-4 text-orange-400 hover:underline"
            >
              Back to Orders
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header
        cartCount={0}
        wishlistCount={0}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={onNavigateToHistory}
        onWishlistOpen={onNavigateToWishlist}
        onCartOpen={onNavigateToCart}
        onAboutOpen={onNavigateToAbout}
      />

      <div className="container mx-auto px-4 py-8">
        <RevealSection>
          <button
            onClick={onNavigateToHistory}
            className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            Back to Orders
          </button>

          <div className="max-w-4xl mx-auto">
            {/* Order Header */}
            <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50 mb-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                <div>
                  <p className="text-gray-400 text-sm">Order #{order.order_number}</p>
                  <p className="text-white">
                    Placed on {new Date(order.created_at).toLocaleDateString()} at{' '}
                    {new Date(order.created_at).toLocaleTimeString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusIcon(order.status)}
                  <span className="text-white font-semibold">
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                </div>
              </div>
              <div className="border-t border-gray-700 pt-4">
                <p className="text-gray-400 text-sm">Payment Method: {getPaymentMethodName(order.payment_method)}</p>
              </div>
            </div>

            {/* Order Items */}
            <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50 mb-6">
              <h3 className="text-xl font-bold text-white mb-4">Order Items</h3>
              <div className="space-y-4">
                {order.items?.map((item) => (
                  <div key={item.id} className="flex justify-between items-center border-b border-gray-700 pb-4 last:border-0">
                    <div className="flex items-center gap-4">
                      {item.product_image && (
                        <img
                          src={item.product_image}
                          alt={item.product_name}
                          className="w-16 h-16 object-cover rounded-lg"
                        />
                      )}
                      <div>
                        <p className="text-white font-medium">{item.product_name}</p>
                        <p className="text-gray-400 text-sm">Qty: {item.quantity}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-orange-400 font-bold">
                        Rs. {(item.price_at_time * item.quantity).toLocaleString()}
                      </p>
                      <p className="text-gray-500 text-sm">Rs. {item.price_at_time} each</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Delivery Info */}
            <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50 mb-6">
              <h3 className="text-xl font-bold text-white mb-4">Delivery Information</h3>
              <div className="space-y-2">
                <p className="text-white"><span className="text-gray-400">Name:</span> {order.customer_name}</p>
                <p className="text-white"><span className="text-gray-400">Email:</span> {order.customer_email}</p>
                <p className="text-white"><span className="text-gray-400">Phone:</span> {order.customer_phone}</p>
                <p className="text-white"><span className="text-gray-400">Address:</span> {order.customer_address}</p>
              </div>
            </div>

            {/* Order Summary */}
            <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50">
              <h3 className="text-xl font-bold text-white mb-4">Order Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Subtotal</span>
                  <span className="text-white">Rs. {(order.total_amount - (order.total_amount > 5000 ? 0 : 200)).toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Shipping</span>
                  <span className="text-white">{order.total_amount > 5000 ? 'FREE' : 'Rs. 200'}</span>
                </div>
                <div className="h-px bg-gray-700 my-2"></div>
                <div className="flex justify-between text-xl font-bold">
                  <span className="text-white">Total</span>
                  <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                    Rs. {order.total_amount.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </div>
  );
};

export default OrderDetails;