import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaTrash, FaPlus, FaMinus, FaCreditCard, FaEraser, FaWallet } from 'react-icons/fa';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const Cart = ({ 
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToWishlist,
  onNavigateToAbout,
  onLogout
}) => {
  const [cart, setCart] = useState(Storage.getCart());
  const [checkoutStep, setCheckoutStep] = useState('cart'); // 'cart', 'checkout', 'success'
  const [checkoutData, setCheckoutData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    paymentMethod: 'cash'
  });

useEffect(() => {
  const loadCart = () => {
    setCart(Storage.getCart());
  };
  
  loadCart();
  
  // Listen for storage changes from other tabs/windows
  window.addEventListener('storage', loadCart);
  // Listen for custom cart update events
  window.addEventListener('cartUpdated', loadCart);
  
  return () => {
    window.removeEventListener('storage', loadCart);
    window.removeEventListener('cartUpdated', loadCart);
  };
}, []);

  const updateQuantity = (id, newQuantity) => {
    if (newQuantity < 1) {
      removeItem(id);
      return;
    }
    const updatedCart = cart.map(item => 
      item.id === id ? { ...item, quantity: newQuantity } : item
    );
    setCart(updatedCart);
    Storage.setCart(updatedCart);
  };

  const removeItem = (id) => {
    const updatedCart = cart.filter(item => item.id !== id);
    setCart(updatedCart);
    Storage.setCart(updatedCart);
  };

 const clearCart = () => {
  const emptyCart = [];
  setCart(emptyCart);
  Storage.setCart(emptyCart);
  window.dispatchEvent(new Event('cartUpdated'));
};

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shipping = subtotal > 5000 ? 0 : 200;
  const total = subtotal + shipping;

  const handleCheckout = () => {
    if (cart.length === 0) {
      alert('Your cart is empty!');
      return;
    }
    setCheckoutStep('checkout');
  };

  const handlePayment = (e) => {
    e.preventDefault();
    
    // Validate form
    if (!checkoutData.name || !checkoutData.email || !checkoutData.phone || !checkoutData.address) {
      alert('Please fill all required fields');
      return;
    }

    // Create order
    const order = {
      id: `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: new Date().toISOString(),
      items: [...cart],
      total: total,
      customer: { ...checkoutData },
      status: 'processing',
      paymentMethod: checkoutData.paymentMethod
    };

    // Save to orders/history
    const orders = Storage.getOrders();
    orders.unshift(order);
    Storage.setOrders(orders);

    // Clear cart
    clearCart();
    
    // Show success
    setCheckoutStep('success');
  };

  if (checkoutStep === 'success') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <Header 
          cartCount={0}
          wishlistCount={Storage.getWishlist().length}
          onLogout={onLogout}
          onProfileOpen={onNavigateToProfile}
          onHistoryOpen={onNavigateToHistory}
          onWishlistOpen={onNavigateToWishlist}
          onCartOpen={() => {}}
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
                <h2 className="text-xl font-bold text-white mb-4">What's Next?</h2>
                <div className="space-y-3 text-left">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">1</div>
                    <div>
                      <p className="text-white font-medium">Order Processing</p>
                      <p className="text-gray-400 text-sm">We're preparing your order</p>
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
          cartCount={cart.reduce((sum, item) => sum + (item.quantity || 1), 0)}
          wishlistCount={Storage.getWishlist().length}
          onLogout={onLogout}
          onProfileOpen={onNavigateToProfile}
          onHistoryOpen={onNavigateToHistory}
          onWishlistOpen={onNavigateToWishlist}
          onCartOpen={() => {}}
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
              {/* Checkout Form */}
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
                <h3 className="text-2xl font-bold text-white mb-6">Checkout Details</h3>
                
                <form onSubmit={handlePayment} className="space-y-4">
                  {/* ... contents identical ... */}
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
                    className="w-full bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 mt-6"
                  >
                    Complete Payment
                  </button>
                </form>
              </div>

              {/* Order Summary */}
              <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50">
                <h3 className="text-2xl font-bold text-white mb-6">Order Summary</h3>
                
                <div className="space-y-4 mb-6">
                  {cart.map(item => (
                    <div key={item.id} className="flex justify-between items-center bg-gray-700/30 rounded-lg p-3">
                      <div>
                        <p className="text-white font-medium">{item.name}</p>
                        <p className="text-gray-400 text-sm">Qty: {item.quantity}</p>
                      </div>
                      <p className="text-orange-400 font-bold">
                        Rs. {(item.price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  ))}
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
      </div>
    );
  }

  // Default cart view
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header 
        cartCount={cart.reduce((sum, item) => sum + (item.quantity || 1), 0)}
        wishlistCount={Storage.getWishlist().length}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={onNavigateToHistory}
        onWishlistOpen={onNavigateToWishlist}
        onCartOpen={() => {}}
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
              
              {cart.length > 0 && (
                <button
                  onClick={clearCart}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition"
                >
                  <FaEraser />
                  Clear Cart
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2 space-y-6">
                {cart.length === 0 ? (
                  <div className="bg-gray-800/50 rounded-2xl p-8 text-center border border-gray-700/50">
                    <div className="text-6xl mb-4">🛒</div>
                    <h3 className="text-2xl text-gray-300 mb-3">Your cart is empty</h3>
                    <p className="text-gray-500 mb-6">Add some items to get started!</p>
                    <button
                      onClick={onNavigateToHome}
                      className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform"
                    >
                      Continue Shopping
                    </button>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div 
                      key={item.id}
                      className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all duration-300 group"
                    >
                      <div className="flex flex-col md:flex-row gap-6">
                        {/* Image */}
                        <div className="md:w-32 md:h-32 w-full h-48 rounded-xl overflow-hidden">
                          <img 
                            src={item.image} 
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        </div>

                        {/* Details */}
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-4">
                            <div>
                              <h3 className="text-xl font-semibold text-white mb-1">{item.name}</h3>
                              <p className="text-gray-400 text-sm">{item.category}</p>
                            </div>
                            <button
                              onClick={() => removeItem(item.id)}
                              className="text-red-400 hover:text-red-300 p-2 hover:bg-red-500/10 rounded-lg transition-colors"
                            >
                              <FaTrash />
                            </button>
                          </div>

                          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                            {/* Quantity Controls */}
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center transition-colors"
                              >
                                <FaMinus />
                              </button>
                              <span className="text-xl font-bold text-white w-12 text-center">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center transition-colors"
                              >
                                <FaPlus />
                              </button>
                            </div>

                            {/* Price */}
                            <div className="text-right">
                              <p className="text-gray-400">Price</p>
                              <p className="text-2xl font-bold text-orange-400">
                                Rs. {(item.price * item.quantity).toLocaleString()}
                              </p>
                              <p className="text-gray-500 text-sm">Rs. {item.price.toLocaleString()} each</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Order Summary */}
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
                    {/* <div className="flex justify-between text-gray-300">
                      <span>Tax (16%)</span>
                      <span>Rs. {tax.toLocaleString()}</span>
                    </div> */}
                    <div className="h-px bg-gray-700 my-2"></div>
                    <div className="flex justify-between text-xl font-bold">
                      <span className="text-white">Total</span>
                      <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                        Rs. {total.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <button 
                    onClick={handleCheckout}
                    disabled={cart.length === 0}
                    className={`w-full py-4 rounded-xl font-bold text-lg transition-all duration-300 ${cart.length === 0 ? 'bg-gray-700 text-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white hover:scale-105 shadow-lg hover:shadow-2xl'}`}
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