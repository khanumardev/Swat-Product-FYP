import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaEye, FaSync, FaCheck, FaTruck, FaTimes, FaClock } from 'react-icons/fa';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';

const AdminOrders = ({ onNavigateToHome }) => {
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const [orders, setOrders] = useState([]);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [showOrderDetails, setShowOrderDetails] = useState(null);

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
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

    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:5000/api/orders/admin/all', {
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

  const updateOrderStatus = async (orderId, newStatus) => {
    // Add confirmation before updating status
    const isCancel = newStatus === 'cancelled';
    const userConfirmed = await confirm({
      title: isCancel ? 'Cancel Order' : 'Update Order Status',
      message: isCancel 
        ? 'Are you sure you want to cancel this order? This action will notify the customer.' 
        : `Are you sure you want to change the status to ${newStatus.toUpperCase()}?`,
      confirmText: isCancel ? 'Yes, Cancel Order' : 'Update Status',
      type: isCancel ? 'danger' : 'info'
    });

    if (!userConfirmed) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    setUpdatingOrderId(orderId);
    try {
      const response = await fetch(`http://127.0.0.1:5000/api/orders/admin/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      const data = await response.json();

      if (response.ok) {
        setOrders(prev => prev.map(order => 
          order.id === orderId ? { ...order, status: newStatus } : order
        ));
        showToast({ type: 'success', message: `Order #${data.order.order_number} status updated to ${newStatus}` });
      } else {
        showToast({ type: 'error', message: data.error || 'Failed to update order status' });
      }
    } catch (err) {
      showToast({ type: 'error', message: 'Network error. Please try again.' });
    } finally {
      setUpdatingOrderId(null);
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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <FaClock className="text-yellow-400" />;
      case 'processing': return <FaTruck className="text-blue-400" />;
      case 'completed': return <FaCheck className="text-green-400" />;
      case 'cancelled': return <FaTimes className="text-red-400" />;
      default: return null;
    }
  };

  const getStatusOptions = (currentStatus) => {
    const options = [];
    if (currentStatus === 'pending') {
      options.push({ value: 'processing', label: 'Process Order', icon: FaTruck });
      options.push({ value: 'cancelled', label: 'Cancel Order', icon: FaTimes });
    } else if (currentStatus === 'processing') {
      options.push({ value: 'completed', label: 'Mark as Completed', icon: FaCheck });
      options.push({ value: 'cancelled', label: 'Cancel Order', icon: FaTimes });
    }
    return options;
  };

  const getStatusCount = (status) => {
    if (status === 'all') return orders.length;
    return orders.filter(order => order.status === status).length;
  };

  const filters = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'processing', label: 'Processing' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' }
  ];

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString();
  };

  const getPaymentMethodName = (method) => {
    switch (method) {
      case 'cash': return 'Cash on Delivery';
      case 'easypaisa': return 'EasyPaisa';
      case 'jazzcash': return 'JazzCash';
      default: return method;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <button
                onClick={onNavigateToHome}
                className="flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
              >
                <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
                Back to Home
              </button>
              <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-xl">
                <FaEye className="text-orange-400 text-2xl" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                  Order Management
                </h1>
                <p className="text-gray-400">Manage customer orders and update status</p>
              </div>
            </div>
            <button
              onClick={fetchOrders}
              className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition"
            >
              <FaSync className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-3 mb-6">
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

          {/* Orders List */}
          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
            </div>
          ) : error ? (
            <div className="bg-red-900/20 border border-red-700/40 rounded-xl p-4 text-center">
              <p className="text-red-300">{error}</p>
              <button onClick={fetchOrders} className="mt-2 text-orange-400 hover:underline">Try Again</button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-gray-800/50 rounded-2xl p-12 text-center border border-gray-700/50">
              <div className="text-6xl mb-4">📦</div>
              <h3 className="text-2xl text-gray-300 mb-3">No orders found</h3>
              <p className="text-gray-500">There are no orders in this category.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all"
                >
                  {/* Order Header */}
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                    <div>
                      <p className="text-gray-400 text-sm">Order #{order.order_number}</p>
                      <p className="text-white font-semibold">{formatDate(order.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 ${getStatusColor(order.status)}`}>
                        {getStatusIcon(order.status)}
                        <span>{order.status.toUpperCase()}</span>
                      </div>
                      <p className="text-2xl font-bold text-orange-400">
                        Rs. {order.total_amount.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Customer Info */}
                  <div className="border-t border-gray-700 pt-4 mb-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-gray-400">Customer</p>
                        <p className="text-white font-medium">{order.customer_name}</p>
                        <p className="text-gray-300 text-xs">{order.customer_email}</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Phone</p>
                        <p className="text-white">{order.customer_phone}</p>
                      </div>
                      <div>
                        <p className="text-gray-400">Payment</p>
                        <p className="text-white">{getPaymentMethodName(order.payment_method)}</p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <p className="text-gray-400">Shipping Address</p>
                      <p className="text-white text-sm">{order.customer_address}</p>
                    </div>
                  </div>

                  {/* Items Preview */}
                  <div className="border-t border-gray-700 pt-4 mb-4">
                    <p className="text-gray-400 text-sm mb-2">
                      Items: {order.items?.length || 0} item(s)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {order.items?.slice(0, 3).map((item, idx) => (
                        <span key={idx} className="text-gray-300 text-sm bg-gray-700/50 px-2 py-1 rounded">
                          {item.product_name} x {item.quantity}
                        </span>
                      ))}
                      {order.items?.length > 3 && (
                        <span className="text-gray-500 text-sm">+{order.items.length - 3} more</span>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="border-t border-gray-700 pt-4 flex flex-wrap gap-3 justify-between items-center">
                    <div className="flex gap-2">
                      <button
                        onClick={() => setShowOrderDetails(showOrderDetails === order.id ? null : order.id)}
                        className="px-4 py-2 bg-orange-500/20 hover:bg-orange-500/30 text-orange-400 rounded-lg transition flex items-center gap-2"
                      >
                        <FaEye size={14} />
                        {showOrderDetails === order.id ? 'Hide Details' : 'View Details'}
                      </button>
                    </div>
                    
                    <div className="flex gap-2">
                      {getStatusOptions(order.status).map((option) => {
                        const Icon = option.icon;
                        return (
                          <button
                            key={option.value}
                            onClick={() => updateOrderStatus(order.id, option.value)}
                            disabled={updatingOrderId === order.id}
                            className="px-4 py-2 bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white rounded-lg transition flex items-center gap-2 disabled:opacity-50"
                          >
                            {updatingOrderId === order.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                            ) : (
                              <Icon size={14} />
                            )}
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Expanded Order Details */}
                  {showOrderDetails === order.id && (
                    <div className="mt-4 p-4 bg-gray-700/30 rounded-xl border border-gray-600">
                      <h4 className="text-white font-bold mb-3">Order Items</h4>
                      <div className="space-y-2">
                        {order.items?.map((item, idx) => (
                          <div key={idx} className="flex justify-between items-center py-2 border-b border-gray-600 last:border-0">
                            <div>
                              <p className="text-white font-medium">{item.product_name}</p>
                              <p className="text-gray-400 text-sm">Quantity: {item.quantity}</p>
                            </div>
                            <p className="text-orange-400 font-bold">
                              Rs. {(item.price_at_time * item.quantity).toLocaleString()}
                            </p>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 pt-3 border-t border-gray-600">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Subtotal</span>
                          <span className="text-white">Rs. {(order.total_amount - (order.total_amount > 5000 ? 0 : 200)).toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Shipping</span>
                          <span className="text-white">{order.total_amount > 5000 ? 'FREE' : 'Rs. 200'}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold mt-2">
                          <span className="text-white">Total</span>
                          <span className="text-orange-400">Rs. {order.total_amount.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminOrders;