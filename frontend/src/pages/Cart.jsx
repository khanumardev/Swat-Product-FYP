import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaTrash, FaPlus, FaMinus, FaCreditCard, FaEraser, FaWallet } from 'react-icons/fa';
import { useToast } from '../context/ToastContext';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useConfirm } from '../context/ConfirmContext';
import MockPaymentModal from '../components/ui/MockPaymentModal';

const Cart = ({
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToWishlist,
  onNavigateToAbout,
  onNavigateToCart,
  onLogout
}) => {
  const {
    items,
    loading,
    error,
    fetchCart,
    updateQuantity,
    removeFromCart,
    totalPrice,
    totalItemCount,
  } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pendingOrderData, setPendingOrderData] = useState(null);
  const [checkoutStep, setCheckoutStep] = useState('cart');
  const [pendingLineId, setPendingLineId] = useState(null);
  const [clearing, setClearing] = useState(false);
  const [checkoutData, setCheckoutData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    paymentMethod: 'cash'
  });

  useEffect(() => {
    if (checkoutStep === 'checkout' && user) {
      setCheckoutData(prev => ({
        ...prev,
        name: user.username || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || ''
      }));
    }
  }, [checkoutStep, user]);

  const subtotal = totalPrice;
  const shipping = subtotal > 5000 ? 0 : 200;
  const total = subtotal + shipping;

  const productOf = (line) => line.product || {};

  const changeQty = async (line, delta) => {
    const next = line.quantity + delta;
    
    if (next < 1) {
      const userConfirmed = await confirm({
        title: 'Remove Item',
        message: 'Are you sure you want to remove this item from your cart?',
        confirmText: 'Yes, Remove',
        type: 'danger'
      });
      if (!userConfirmed) return;

      setPendingLineId(line.id);
      try {
        await removeFromCart(line.id);
        showToast({ type: 'success', message: 'Item removed from cart' });
      } catch (e) {
        showToast({ type: 'error', message: e?.message || 'Could not remove item.' });
      } finally {
        setPendingLineId(null);
      }
      return;
    }
    
    // ========== CHECK STOCK LIMIT ==========
    const product = productOf(line);
    if (product && next > product.stock) {
      showToast({ type: 'warning', message: `Only ${product.stock} items available in stock!` });
      return;
    }
    // ========== END OF STOCK CHECK ==========
    
    setPendingLineId(line.id);
    try {
      await updateQuantity(line.id, next);
    } catch (e) {
      showToast({ type: 'error', message: e?.message || 'Could not update quantity.' });
    } finally {
      setPendingLineId(null);
    }
  };

  const handleRemoveLine = async (line) => {
    const userConfirmed = await confirm({
      title: 'Remove Product',
      message: `Are you sure you want to remove "${productOf(line).name}" from your cart?`,
      confirmText: 'Yes, Remove',
      type: 'danger'
    });
    if (!userConfirmed) return;

    setPendingLineId(line.id);
    try {
      await removeFromCart(line.id);
      showToast({ type: 'success', message: 'Item removed from cart' });
    } catch (e) {
      showToast({ type: 'error', message: e?.message || 'Could not remove item.' });
    } finally {
      setPendingLineId(null);
    }
  };

  const clearCart = async () => {
    if (!items.length) return;

    const userConfirmed = await confirm({
      title: 'Clear Cart',
      message: 'Are you sure you want to remove all items from your cart? This action cannot be undone.',
      confirmText: 'Yes, Clear All',
      type: 'danger'
    });
    if (!userConfirmed) return;

    setClearing(true);
    try {
      const copy = [...items];
      for (const line of copy) {
        await removeFromCart(line.id);
      }
      showToast({ type: 'success', message: 'Cart cleared successfully' });
    } catch (e) {
      showToast({ type: 'error', message: e?.message || 'Could not clear cart.' });
      await fetchCart();
    } finally {
      setClearing(false);
    }
  };

  const handleCheckout = () => {
    if (items.length === 0) {
      showToast({ type: 'warning', message: 'Your cart is empty!' });
      return;
    }
    setCheckoutStep('checkout');
  };

  const submitOrder = async (paymentMethod) => {
    setClearing(true);

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        showToast({ type: 'warning', message: 'Please login to continue' });
        onNavigateToHome();
        return;
      }

      const response = await fetch('http://127.0.0.1:5000/api/orders/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          payment_method: paymentMethod,
          customer_name: checkoutData.name,
          customer_email: checkoutData.email,
          customer_phone: checkoutData.phone,
          customer_address: checkoutData.address
        })
      });

      const data = await response.json();

      if (response.ok) {
        await fetchCart();
        showToast({ type: 'success', message: 'Order placed successfully!' });
        setCheckoutStep('success');
      } else {
        showToast({ type: 'error', message: data.error || 'Failed to create order. Please try again.' });
      }
    } catch (error) {
      console.error('Order creation error:', error);
      showToast({ type: 'error', message: 'Network error. Please check your connection and try again.' });
    } finally {
      setClearing(false);
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    if (!checkoutData.name || !checkoutData.email || !checkoutData.phone || !checkoutData.address) {
      showToast({ type: 'warning', message: 'Please fill all required fields' });
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      showToast({ type: 'warning', message: 'Please login to continue' });
      onNavigateToHome();
      return;
    }

    let paymentMethod = checkoutData.paymentMethod;

    if (paymentMethod === 'easypaisa' || paymentMethod === 'jazzcash') {
      setPendingOrderData({
        payment_method: paymentMethod,
        customer_name: checkoutData.name,
        customer_email: checkoutData.email,
        customer_phone: checkoutData.phone,
        customer_address: checkoutData.address
      });
      setShowPaymentModal(true);
      return;
    }

    await submitOrder(paymentMethod);
  };

  const handleMockPaymentSuccess = async () => {
    if (pendingOrderData) {
      await submitOrder(pendingOrderData.payment_method);
      setPendingOrderData(null);
    }
  };

  if (checkoutStep === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <Header
          cartCount={totalItemCount}
          wishlistCount={Storage.getWishlist().length}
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
              onClick={onNavigateToHome}
              className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
            >
              <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
              Back to Home
            </button>

            <div className="max-w-2xl mx-auto text-center">
              <div className="bg-gradient-to-r from-green-500 to-emerald-600 text-white p-8 rounded-2xl mb-6">
                <div className="text-6xl mb-4">🎉</div>
                <h1 className="text-3xl font-bold mb-2">Order Confirmed!</h1>
                <p className="text-green-100">Thank you for your purchase</p>
              </div>

              <div className="bg-gray-800/50 rounded-2xl p-6 mb-6">
                <h2 className="text-xl font-bold text-white mb-4">What&apos;s Next?</h2>
                <div className="space-y-3 text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">1</div>
                    <div>
                      <p className="text-white font-medium">Order Processing</p>
                      <p className="text-gray-400 text-sm">We&apos;re preparing your order</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center">2</div>
                    <div>
                      <p className="text-white font-medium">Shipping</p>
                      <p className="text-gray-400 text-sm">Your order will ship within 24 hours</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">3</div>
                    <div>
                      <p className="text-white font-medium">Delivery</p>
                      <p className="text-gray-400 text-sm">Expected delivery in 3-5 days</p>
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={onNavigateToHome}
                className="w-full bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-2xl"
              >
                Continue Shopping
              </button>
            </div>
          </RevealSection>
        </div>
      </div>
    );
  }

  if (checkoutStep === 'checkout') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <Header
          cartCount={totalItemCount}
          wishlistCount={Storage.getWishlist().length}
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
              onClick={() => setCheckoutStep('cart')}
              className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
            >
              <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
              Back to Cart
            </button>

            <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
                <h3 className="text-2xl font-bold text-white mb-6">Checkout Details</h3>

                <form onSubmit={handlePayment} className="space-y-4">
                  <div>
                    <label className="block text-gray-300 mb-2">Full Name *</label>
                    <input
                      type="text"
                      value={checkoutData.name}
                      onChange={(e) => setCheckoutData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">Email Address *</label>
                    <input
                      type="email"
                      value={checkoutData.email}
                      onChange={(e) => setCheckoutData(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">Phone Number *</label>
                    <input
                      type="tel"
                      value={checkoutData.phone}
                      onChange={(e) => setCheckoutData(prev => ({ ...prev, phone: e.target.value }))}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">Shipping Address *</label>
                    <textarea
                      value={checkoutData.address}
                      onChange={(e) => setCheckoutData(prev => ({ ...prev, address: e.target.value }))}
                      rows="3"
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-gray-300 mb-2">Payment Method *</label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-3 p-3 bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-600">
                        <input
                          type="radio"
                          name="payment"
                          value="cash"
                          checked={checkoutData.paymentMethod === 'cash'}
                          onChange={(e) => setCheckoutData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                          className="text-orange-500"
                        />
                        <FaWallet className="text-green-500" />
                        <span className="text-white">Cash on Delivery</span>
                      </label>

                      <label className="flex items-center gap-3 p-3 bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-600">
                        <input
                          type="radio"
                          name="payment"
                          value="easypaisa"
                          checked={checkoutData.paymentMethod === 'easypaisa'}
                          onChange={(e) => setCheckoutData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                          className="text-orange-500"
                        />
                        <div className="w-8 h-8 bg-purple-600 rounded flex items-center justify-center">
                          <span className="text-white font-bold">EP</span>
                        </div>
                        <span className="text-white">EasyPaisa</span>
                      </label>

                      <label className="flex items-center gap-3 p-3 bg-gray-700 rounded-lg cursor-pointer hover:bg-gray-600">
                        <input
                          type="radio"
                          name="payment"
                          value="jazzcash"
                          checked={checkoutData.paymentMethod === 'jazzcash'}
                          onChange={(e) => setCheckoutData(prev => ({ ...prev, paymentMethod: e.target.value }))}
                          className="text-orange-500"
                        />
                        <div className="w-8 h-8 bg-orange-500 rounded flex items-center justify-center">
                          <span className="text-white font-bold">JC</span>
                        </div>
                        <span className="text-white">JazzCash</span>
                      </label>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={clearing}
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 mt-6 disabled:opacity-60"
                  >
                    {clearing ? 'Processing...' : 'Complete Payment'}
                  </button>
                </form>
              </div>

              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
                <h3 className="text-2xl font-bold text-white mb-6">Order Summary</h3>

                <div className="space-y-4 mb-6">
                  {items.map(line => {
                    const p = productOf(line);
                    const unit = typeof p.price === 'number' ? p.price : 0;
                    return (
                      <div key={line.id} className="flex justify-between items-center bg-gray-700/30 rounded-lg p-3">
                        <div>
                          <p className="text-white font-medium">{p.name}</p>
                          <p className="text-gray-400 text-sm">Qty: {line.quantity}</p>
                        </div>
                        <p className="text-orange-400 font-bold">
                          Rs. {(unit * line.quantity).toLocaleString()}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-3 pt-4 border-t border-gray-700">
                  <div className="flex justify-between text-gray-300">
                    <span>Subtotal</span>
                    <span>Rs. {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-gray-300">
                    <span>Shipping</span>
                    <span className={shipping === 0 ? 'text-green-400' : ''}>
                      {shipping === 0 ? 'FREE' : `Rs. ${shipping}`}
                    </span>
                  </div>
                  <div className="h-px bg-gray-700 my-2"></div>
                  <div className="flex justify-between text-xl font-bold">
                    <span className="text-white">Total</span>
                    <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                      Rs. {total.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </RevealSection>
        </div>

        <MockPaymentModal
          isOpen={showPaymentModal}
          onClose={() => {
            setShowPaymentModal(false);
            setPendingOrderData(null);
          }}
          onSuccess={handleMockPaymentSuccess}
          amount={total}
          method={checkoutData.paymentMethod}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header
        cartCount={totalItemCount}
        wishlistCount={Storage.getWishlist().length}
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
            onClick={onNavigateToHome}
            className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>

          {loading && items.length === 0 && (
            <div className="py-12 flex justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
                <p className="text-gray-400">Loading your cart...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 bg-red-900/20 border border-red-700/40 rounded-xl">
              <p className="text-red-300">{error}</p>
              <button
                type="button"
                onClick={() => fetchCart()}
                className="mt-2 text-orange-400 hover:underline"
              >
                Try again
              </button>
            </div>
          )}

          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-xl">
                  <FaCreditCard className="text-orange-400 text-2xl" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                    Shopping Cart
                  </h1>
                  <p className="text-gray-400">Review your items and proceed to checkout</p>
                </div>
              </div>

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  disabled={clearing || loading}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition disabled:opacity-50"
                >
                  <FaEraser />
                  {clearing ? 'Clearing...' : 'Clear Cart'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-6">
                {!loading && items.length === 0 ? (
                  <div className="bg-gray-800/50 rounded-2xl p-8 text-center border border-gray-700/50">
                    <div className="text-6xl mb-4">🛒</div>
                    <h3 className="text-2xl text-gray-300 mb-3">Your cart is empty</h3>
                    <p className="text-gray-500 mb-6">Add some items to get started!</p>
                    <button
                      type="button"
                      onClick={onNavigateToHome}
                      className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform"
                    >
                      Continue Shopping
                    </button>
                  </div>
                ) : (
                  items.map((line) => {
                    const p = productOf(line);
                    const unit = typeof p.price === 'number' ? p.price : 0;
                    const busy = pendingLineId === line.id || clearing;
                    return (
                      <div
                        key={line.id}
                        className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all duration-300 group"
                      >
                        <div className="flex flex-col md:flex-row gap-6">
                          <div className="md:w-32 md:h-32 w-full h-48 rounded-xl overflow-hidden">
                            <img
                              src={p.image_url || 'https://via.placeholder.com/300?text=Product'}
                              alt={p.name || 'Product'}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          </div>

                          <div className="flex-1">
                            <div className="flex justify-between items-start mb-4">
                              <div>
                                <h3 className="text-xl font-semibold text-white mb-1">{p.name}</h3>
                                <p className="text-gray-400 text-sm">{p.category}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveLine(line)}
                                disabled={busy}
                                className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
                              >
                                <FaTrash />
                              </button>
                            </div>

                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => changeQty(line, -1)}
                                  disabled={busy}
                                  className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50"
                                >
                                  <FaMinus />
                                </button>
                                <span className="text-xl font-bold text-white w-12 text-center">
                                  {line.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => changeQty(line, 1)}
                                  disabled={busy}
                                  className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center transition-colors disabled:opacity-50"
                                >
                                  <FaPlus />
                                </button>
                              </div>

                              <div className="text-right">
                                <p className="text-gray-400">Subtotal</p>
                                <p className="text-2xl font-bold text-orange-400">
                                  Rs. {(unit * line.quantity).toLocaleString()}
                                </p>
                                <p className="text-gray-500 text-sm">Rs. {unit.toLocaleString()} each</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="lg:col-span-1">
                <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 sticky top-8">
                  <h3 className="text-2xl font-bold text-white mb-6">Order Summary</h3>

                  <div className="space-y-4 mb-6">
                    <div className="flex justify-between text-gray-300">
                      <span>Subtotal</span>
                      <span>Rs. {subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-gray-300">
                      <span>Shipping</span>
                      <span className={shipping === 0 ? 'text-green-400' : ''}>
                        {shipping === 0 ? 'FREE' : `Rs. ${shipping}`}
                      </span>
                    </div>
                    <div className="h-px bg-gray-700 my-2"></div>
                    <div className="flex justify-between text-xl font-bold">
                      <span className="text-white">Total</span>
                      <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                        Rs. {total.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={items.length === 0 || loading}
                    className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 ${items.length === 0 ? 'bg-gray-700 text-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white hover:scale-105 shadow-lg hover:shadow-2xl'}`}
                  >
                    Proceed to Checkout
                  </button>

                  <p className="text-center text-gray-400 text-sm mt-4">
                    Free shipping on orders over Rs. 5000
                  </p>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </div>
  );
};

export default Cart;