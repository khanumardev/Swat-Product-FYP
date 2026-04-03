import React, { useState, useEffect } from 'react';
import { FaStar, FaStarHalfAlt, FaHeart, FaShoppingCart, FaCheck, FaArrowLeft, FaTruck, FaShieldAlt, FaUndoAlt } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import ProductCard from '../components/features/products/ProductCard';
import Chatbot from '../components/features/chatbot/Chatbot';
import RevealSection from '../components/ui/RevealSection';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductContext';
import { useToast } from '../context/ToastContext';

const ProductDetails = ({
  selectedProduct: propSelectedProduct,
  wishlist,
  onNavigateToHome,
  onAddToWishlist,
  onRemoveFromWishlist,
  onNavigateToCart,
  onNavigateToWishlist,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToAbout,
  onLogout,
  cartCount,
  wishlistCount,
  isAdmin = false,
  onBackToAdmin,
  onProductSelectForSetup,
  onBack
}) => {
  const { addToCart, addingProductId, lineForProductId, items: cartItems } = useCart();
  const { products, getProductById } = useProducts();
  const { showToast } = useToast();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [qty, setQty] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const selectedProduct = propSelectedProduct
    ? getProductById(propSelectedProduct.id) || propSelectedProduct
    : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedProduct]);

  useEffect(() => {
    if (selectedProduct) {
      setIsWishlisted(wishlist.some(item => item.id === selectedProduct.id));
      setQty(1);
      const related = selectedProduct.completeSetupItems || [];
      setRelatedProducts(related.slice(0, 4));
    }
  }, [selectedProduct, wishlist]);

  const cartLine = selectedProduct ? lineForProductId(selectedProduct.id) : null;
  const isInCart = !!cartLine;

  // Check if product is in cart
  const isProductInCart = cartItems.some(item => item.product_id === selectedProduct?.id);

  const handleWishlistClick = () => {
    // Check if product is already in cart
    if (isProductInCart) {
      showToast({ type: 'warning', message: `${selectedProduct.name} is already in your cart!` });
      return;
    }
    
    if (isWishlisted && onRemoveFromWishlist) {
      onRemoveFromWishlist(selectedProduct.id);
    } else if (onAddToWishlist) {
      onAddToWishlist(selectedProduct);
    }
    setIsWishlisted(!isWishlisted);
  };

  const handleAddToCart = async () => {
    if (!selectedProduct) return;
    if (selectedProduct.stock === 0) {
      showToast({ type: 'warning', message: `${selectedProduct.name} is out of stock!` });
      return;
    }
    if (qty > selectedProduct.stock) {
      showToast({ type: 'warning', message: `Only ${selectedProduct.stock} items available in stock!` });
      return;
    }
    try {
      await addToCart(selectedProduct.id, qty);
    } catch (e) {
      showToast({ type: 'error', message: e?.message || 'Could not add to cart.' });
    }
  };

  const adding = selectedProduct && addingProductId === selectedProduct.id;

  if (!selectedProduct) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400 text-xl mb-6">Product not found</p>
          <button
            onClick={onNavigateToHome}
            className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < fullStars; i++) {
      stars.push(<FaStar key={i} className="text-yellow-400" />);
    }

    if (hasHalfStar) {
      stars.push(<FaStarHalfAlt key="half" className="text-yellow-400" />);
    }

    const emptyStars = 5 - stars.length;
    for (let i = 0; i < emptyStars; i++) {
      stars.push(<FaStar key={`empty-${i}`} className="text-gray-400" />);
    }

    return stars;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white overflow-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-orange-500/5 to-pink-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-purple-500/5 to-blue-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-3/4 left-1/2 w-64 h-64 bg-gradient-to-r from-green-500/5 to-cyan-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      <Header
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={onNavigateToHistory}
        onWishlistOpen={onNavigateToWishlist}
        onCartOpen={onNavigateToCart}
        onAboutOpen={onNavigateToAbout}
      />

      <div className="pt-8 pb-4">
        <div className="container mx-auto px-4">
          <button
            onClick={isAdmin ? onBackToAdmin : onBack}
            className="flex items-center gap-2 text-orange-400 hover:text-orange-300 transition-colors mb-8 group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            {isAdmin ? 'Back to Admin Panel' : 'Back to Products'}
          </button>
        </div>
      </div>

      <RevealSection>
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
              <div className="flex items-center justify-center">
                <div className="relative w-full aspect-square bg-gray-800/50 rounded-2xl overflow-hidden border border-gray-700/30 group">
                  <img
                    src={selectedProduct.image || selectedProduct.image_url}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                </div>
              </div>

              <div className="flex flex-col justify-center">
                <span className="text-sm text-gray-400 bg-gray-700/50 px-3 py-1 rounded-full w-fit mb-4 uppercase tracking-wide">
                  {selectedProduct.category}
                </span>

                <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
                  {selectedProduct.name}
                </h1>

                <div className="flex items-center gap-3 mb-6">
                  <div className="flex items-center gap-1">
                    {renderStars(selectedProduct.rating || 0)}
                  </div>
                  <span className="text-gray-400 text-lg">
                    {(selectedProduct.rating || 0).toFixed(1)} ({selectedProduct.ratingCount || 0} reviews)
                  </span>
                </div>

                <div className="mb-8">
                  <p className="text-gray-400 text-sm mb-2">Price</p>
                  <p className="text-5xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                    Rs. {selectedProduct.price.toLocaleString()}/-
                  </p>
                </div>

                <div className="mb-8">
                  <p className="text-gray-300 text-lg leading-relaxed mb-4">
                    {selectedProduct.description}
                  </p>
                </div>

                {typeof selectedProduct.stock === 'number' && (
                  <p className="text-gray-400 text-sm mb-4">
                    Availability:{' '}
                    <span className={selectedProduct.stock > 0 ? 'text-green-400 font-semibold' : 'text-red-400 font-semibold'}>
                      {selectedProduct.stock > 0 ? `${selectedProduct.stock} in stock` : 'Out of stock'}
                    </span>
                  </p>
                )}

                <div className="mb-8">
                  <p className="text-gray-400 text-sm mb-3">Brand: <span className="text-white font-semibold">{selectedProduct.brand || '—'}</span></p>
                  <div className="flex flex-wrap gap-2">
                    {(selectedProduct.tags || []).map(tag => (
                      <span
                        key={tag}
                        className="px-3 py-1 bg-gray-700/50 text-gray-300 text-sm rounded-full border border-gray-600/50"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                {!isAdmin && (
                  <>
                    {selectedProduct.stock === 0 ? (
                      <div className="mb-8">
                        <button
                          type="button"
                          disabled
                          className="w-full py-4 rounded-lg font-semibold bg-gray-600 text-gray-400 cursor-not-allowed"
                          onClick={() => showToast({ type: 'warning', message: `${selectedProduct.name} is out of stock!` })}
                        >
                          Out of Stock
                        </button>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-4 mb-8 items-stretch sm:items-center">
                        <div className="flex items-center gap-3 bg-gray-800/50 border border-gray-700 rounded-lg px-2 py-2">
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.max(1, q - 1))}
                            className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center transition-colors text-white"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span className="text-xl font-bold text-white w-12 text-center">{qty}</span>
                          <button
                            type="button"
                            onClick={() => setQty((q) => Math.min(selectedProduct.stock, q + 1))}
                            disabled={qty >= selectedProduct.stock}
                            className="w-10 h-10 bg-gray-700 hover:bg-gray-600 rounded-lg flex items-center justify-center transition-colors text-white disabled:opacity-50"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={handleAddToCart}
                          disabled={adding || selectedProduct.stock < 1}
                          className={`flex-grow py-4 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-3 text-lg ${adding ? 'opacity-80 cursor-wait' : ''} ${isInCart ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:shadow-lg hover:shadow-green-500/50' : 'bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white hover:scale-105 hover:shadow-lg hover:shadow-orange-500/50'}`}
                        >
                          {adding ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                              Adding...
                            </>
                          ) : isInCart ? (
                            <>
                              <FaCheck className="text-xl" />
                              Add more to cart
                            </>
                          ) : (
                            <>
                              <FaShoppingCart className="text-xl" />
                              Add to Cart
                            </>
                          )}
                        </button>
                        <button
                          onClick={handleWishlistClick}
                          className={`py-4 px-6 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 text-lg border-2 ${isWishlisted ? 'bg-red-500/20 border-red-500 text-red-400 hover:bg-red-500/30' : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:border-red-500 hover:text-red-400 hover:bg-gray-800'}`}
                        >
                          <FaHeart />
                          {isWishlisted ? 'Saved' : 'Save'}
                        </button>
                      </div>
                    )}
                  </>
                )}

                <div className="grid grid-cols-3 gap-4 pt-8 border-t border-gray-700">
                  <div className="text-center py-4">
                    <FaTruck className="text-2xl text-orange-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Free Shipping</p>
                    <p className="text-xs text-gray-500">On orders above Rs. 5000</p>
                  </div>
                  <div className="text-center py-4">
                    <FaShieldAlt className="text-2xl text-orange-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Secure Payment</p>
                    <p className="text-xs text-gray-500">100% safe transactions</p>
                  </div>
                  <div className="text-center py-4">
                    <FaUndoAlt className="text-2xl text-orange-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-400">Easy Returns</p>
                    <p className="text-xs text-gray-500">30-day return policy</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {relatedProducts.length > 0 && (
        <RevealSection>
          <section className="py-16">
            <div className="container mx-auto px-4">
              <div className="mb-12">
                <h2 className="text-3xl md:text-4xl font-bold mb-2 text-white">
                  <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                    Complete Your {selectedProduct.name} Setup
                  </span>
                </h2>
                <p className="text-gray-400">Enhance your experience with compatible products</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedProducts.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToWishlist={onAddToWishlist}
                    onProductSelectForSetup={onProductSelectForSetup}
                    onRemoveFromWishlist={onRemoveFromWishlist}
                    isAdmin={isAdmin}
                  />
                ))}
              </div>
            </div>
          </section>
        </RevealSection>
      )}

      <RevealSection>
        <section>
          <Footer />
        </section>
      </RevealSection>

      <Chatbot />

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="fixed bottom-28 right-8 z-40 bg-gradient-to-r from-gray-800 to-gray-900 text-white p-3 rounded-full shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 border border-gray-700/50 hidden md:flex items-center justify-center group"
      >
        <svg
          className="w-6 h-6 group-hover:-translate-y-1 transition-transform"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
        </svg>
      </button>
    </div>
  );
};

export default ProductDetails;