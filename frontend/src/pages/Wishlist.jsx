import React, { useEffect } from 'react';
import { FaArrowLeft, FaHeart, FaShoppingCart, FaTimes } from 'react-icons/fa';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { useWishlist } from '../context/WishlistContext';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';
import { useCart } from '../context/CartContext';

const Wishlist = ({
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToCart,
  onNavigateToAbout,
  onLogout
}) => {
  const { addToCart, totalItemCount } = useCart();
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const { items: wishlist, fetchWishlist, removeFromWishlist, loading } = useWishlist();

  // Fetch wishlist on component mount
  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const removeFromWishlistWithConfirm = async (item) => {
    // Get product info from the nested product object
    const product = item.product;
    const productName = product?.name || 'this item';
    const productId = item.product_id || product?.id;

    const userConfirmed = await confirm({
      title: 'Remove from Wishlist',
      message: `Are you sure you want to remove "${productName}" from your wishlist?`,
      confirmText: 'Yes, Remove',
      type: 'danger'
    });

    if (!userConfirmed) return;

    try {
      await removeFromWishlist(productId);
      showToast({ type: 'success', message: 'Item removed from wishlist' });
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Could not remove from wishlist' });
    }
  };

  const moveToCart = async (item) => {
    const product = item.product;
    const productId = item.product_id || product?.id;
    const productName = product?.name || 'this item';
    const productStock = product?.stock || 0;

    if (productStock === 0) {
      showToast({ type: 'warning', message: `${productName} is out of stock!` });
      return;
    }

    try {
      await addToCart(productId, 1);
      try {
        await removeFromWishlist(productId);
      } catch {
        // Item already removed from wishlist
      }
      showToast({ type: 'success', message: `${productName} added to cart!` });
    } catch (e) {
      showToast({ type: 'error', message: e?.message || 'Could not add to cart.' });
    }
  };

  // Helper to get product info from wishlist item
  const getProduct = (item) => item.product || item;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <Header
          cartCount={totalItemCount}
          wishlistCount={0}
          onLogout={onLogout}
          onProfileOpen={onNavigateToProfile}
          onHistoryOpen={onNavigateToHistory}
          onWishlistOpen={() => {}}
          onCartOpen={onNavigateToCart}
          onAboutOpen={onNavigateToAbout}
        />
        <div className="container mx-auto px-4 py-8 flex justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header
        cartCount={totalItemCount}
        wishlistCount={wishlist.length}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={onNavigateToHistory}
        onWishlistOpen={() => { }}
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

          <div className="max-w-6xl mx-auto mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-gradient-to-r from-red-500/20 to-pink-500/20 rounded-xl">
                <FaHeart className="text-red-400 text-2xl" />
              </div>
              <div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-red-400 to-pink-400 bg-clip-text text-transparent">
                  My Wishlist
                </h1>
                <p className="text-gray-400">Your saved favorites ({wishlist.length} items)</p>
              </div>
            </div>
          </div>
        </RevealSection>

        <div className="max-w-6xl mx-auto">
          {wishlist.length === 0 ? (
            <RevealSection>
              <div className="text-center py-16 bg-gray-800/50 rounded-2xl border border-gray-700/50">
                <div className="text-6xl mb-4">💔</div>
                <h3 className="text-2xl text-gray-300 mb-3">Your wishlist is empty</h3>
                <p className="text-gray-500 mb-6">Start adding items you love!</p>
                <button
                  onClick={onNavigateToHome}
                  className="px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg hover:scale-105 transition-transform"
                >
                  Continue Shopping
                </button>
              </div>
            </RevealSection>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlist.map((item) => {
                const product = item.product;
                if (!product) return null;
                
                return (
                  <RevealSection key={item.id}>
                    <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl overflow-hidden border border-gray-700/50 hover:border-red-500/50 transition-all duration-300 hover:scale-[1.02] group">
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={product.image_url || product.image || 'https://via.placeholder.com/300?text=Product'}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <button
                          onClick={() => removeFromWishlistWithConfirm(item)}
                          className="absolute top-3 right-3 bg-gray-900/80 hover:bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                        >
                          <FaTimes />
                        </button>
                      </div>
                      <div className="p-5">
                        <div className="flex justify-between items-start mb-3">
                          <div>
                            <h3 className="text-lg font-semibold text-white mb-1">{product.name}</h3>
                            <span className="text-gray-400 text-sm">{product.category}</span>
                          </div>
                          <span className="text-2xl font-bold text-orange-400">
                            Rs. {(product.price || 0).toLocaleString()}
                          </span>
                        </div>

                        <div className="flex gap-3 mt-4">
                          {product.stock === 0 ? (
                            <button
                              disabled
                              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium bg-gray-600 text-gray-400 cursor-not-allowed"
                            >
                              <FaShoppingCart />
                              Out of Stock
                            </button>
                          ) : (
                            <button
                              onClick={() => moveToCart(item)}
                              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-all bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white hover:scale-105"
                            >
                              <FaShoppingCart />
                              Add to Cart
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </RevealSection>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Wishlist;