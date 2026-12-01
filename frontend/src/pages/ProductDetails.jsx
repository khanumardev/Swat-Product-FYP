import React, { useState, useEffect } from 'react';
import { FaStar, FaStarHalfAlt, FaHeart, FaShoppingCart, FaCheck, FaArrowLeft, FaTruck, FaShieldAlt, FaUndoAlt, FaThumbsUp, FaThumbsDown, FaTrash, FaReply } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import ProductCard from '../components/features/products/ProductCard';
import Chatbot from '../components/features/chatbot/Chatbot';
import RevealSection from '../components/ui/RevealSection';
import StarRating from '../components/ui/StarRating';
import { useCart } from '../context/CartContext';
import { useProducts } from '../context/ProductContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { useWishlist } from '../context/WishlistContext';
import { API_BASE_URL, getAuthToken } from '../utils/api';

const ProductDetails = ({
  selectedProduct: propSelectedProduct,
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
  const { addToCart, addingProductId, lineForProductId, items: cartItems, removeFromCart } = useCart();
  const { products, getProductById, updateProductRating } = useProducts();
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const { isInWishlist, addToWishlist: addToWishlistApi, removeFromWishlist: removeFromWishlistApi } = useWishlist();
  const [qty, setQty] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState([]);


  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);


  const [ratingStats, setRatingStats] = useState({
    thumbs_up: 0,
    thumbs_down: 0,
    total_votes: 0,
    star_rating: 0
  });
  const [userVote, setUserVote] = useState(null);
  const [loadingRating, setLoadingRating] = useState(false);


  const [authToken, setAuthToken] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  const selectedProduct = propSelectedProduct
    ? getProductById(propSelectedProduct.id) || propSelectedProduct
    : null;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [selectedProduct?.id]);

  useEffect(() => {
    if (selectedProduct) {
      setQty(1);
      const related = selectedProduct.completeSetupItems || [];
      setRelatedProducts(related.slice(0, 4));


      loadComments(selectedProduct.id);

      loadRatingStats(selectedProduct.id);


      const token = getAuthToken();
      setAuthToken(token);
      if (token) {
        loadUserVote(selectedProduct.id, token);


        const loadUser = async () => {
          const userStr = localStorage.getItem('user');
          if (userStr) {
            try {
              setCurrentUser(JSON.parse(userStr));
            } catch (e) {
              console.error('Failed to parse user', e);
            }
          } else {
            try {
              const userResponse = await fetch(`${API_BASE_URL}/auth/me`, {
                headers: { 'Authorization': `Bearer ${token}` }
              });
              if (userResponse.ok) {
                const userData = await userResponse.json();
                setCurrentUser(userData.user);
                localStorage.setItem('user', JSON.stringify(userData.user));
              }
            } catch (err) {
              console.error('Failed to fetch user:', err);
            }
          }
        };
        loadUser();
      }
    }
  }, [selectedProduct?.id]);
  const loadComments = async (productId) => {
    try {
      setLoadingComments(true);
      const response = await fetch(`${API_BASE_URL}/comments/product/${productId}`);
      if (response.ok) {
        const data = await response.json();
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoadingComments(false);
    }
  };


  const loadRatingStats = async (productId) => {
    try {
      setLoadingRating(true);
      const response = await fetch(`${API_BASE_URL}/ratings/product/${productId}`);
      if (response.ok) {
        const data = await response.json();
        setRatingStats(data);
        updateProductRating(productId, {
          rating: data.star_rating,
          ratingCount: data.total_votes,
        });
      }
    } catch (err) {
      console.error('Failed to load rating stats:', err);
    } finally {
      setLoadingRating(false);
    }
  };


  const loadUserVote = async (productId, token) => {
    try {
      const response = await fetch(`${API_BASE_URL}/ratings/product/${productId}/user`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setUserVote(data.has_voted ? data.vote : null);
      }
    } catch (err) {
      console.error('Failed to load user vote:', err);
    }
  };


  const handleSubmitComment = async () => {
    if (!authToken) {
      showToast({ type: 'warning', message: 'Please log in to comment.' });
      return;
    }

    if (!commentText.trim()) {
      showToast({ type: 'warning', message: 'Please enter a comment.' });
      return;
    }

    try {
      setSubmittingComment(true);
      const response = await fetch(`${API_BASE_URL}/comments/product/${selectedProduct.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ content: commentText })
      });

      if (response.ok) {
        setCommentText('');
        showToast({ type: 'success', message: 'Comment added successfully!' });
        await loadComments(selectedProduct.id);
      } else {
        const error = await response.json();
        showToast({ type: 'error', message: error.error || 'Failed to add comment.' });
      }
    } catch (err) {
      showToast({ type: 'error', message: 'Error adding comment.' });
    } finally {
      setSubmittingComment(false);
    }
  };


  const handleDeleteComment = async (commentId) => {
    if (!authToken) {
      showToast({ type: 'warning', message: 'Please log in to delete comments.' });
      return;
    }

    console.log('Deleting comment:', commentId);
    console.log('Current user:', currentUser);

    try {
      const response = await fetch(`${API_BASE_URL}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${authToken}` }
      });

      if (response.ok) {
        showToast({ type: 'success', message: 'Comment deleted!' });
        await loadComments(selectedProduct.id);
      } else {
        const error = await response.json();
        showToast({ type: 'error', message: error.error || 'Failed to delete comment.' });
      }
    } catch (err) {
      showToast({ type: 'error', message: 'Error deleting comment.' });
    }
  };

  const handleVote = async (voteValue) => {
    if (!authToken) {
      showToast({ type: 'warning', message: 'Please log in to vote.' });
      return;
    }


    if (userVote === voteValue) {
      try {
        const response = await fetch(`${API_BASE_URL}/ratings/product/${selectedProduct.id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${authToken}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setRatingStats(data.stats);
          setUserVote(null);
          updateProductRating(selectedProduct.id, {
            rating: data.stats.star_rating,
            ratingCount: data.stats.total_votes,
          });
          showToast({ type: 'success', message: 'Vote removed!' });
        } else {
          const error = await response.json();
          showToast({ type: 'error', message: error.error || 'Failed to remove vote.' });
        }
      } catch (err) {
        showToast({ type: 'error', message: 'Error removing vote.' });
      }
      return;
    }


    try {
      const response = await fetch(`${API_BASE_URL}/ratings/product/${selectedProduct.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ vote: voteValue })
      });

      if (response.ok) {
        const data = await response.json();
        setRatingStats(data.stats);
        setUserVote(voteValue);
        updateProductRating(selectedProduct.id, {
          rating: data.stats.star_rating,
          ratingCount: data.stats.total_votes,
        });
        showToast({ type: 'success', message: data.message });
      } else {
        const error = await response.json();
        showToast({ type: 'error', message: error.error || 'Failed to submit vote.' });
      }
    } catch (err) {
      showToast({ type: 'error', message: 'Error submitting vote.' });
    }
  };
const handleAddToCart = async () => {
  if (!selectedProduct) return;
  
  if (selectedProduct.stock === 0) {
    showToast({ type: 'error', message: 'Product is out of stock!' });
    return;
  }
  
  if (qty > selectedProduct.stock) {
    showToast({ type: 'error', message: `Only ${selectedProduct.stock} items available!` });
    return;
  }
  
  try {
    await addToCart(selectedProduct.id, qty);
    showToast({ type: 'success', message: `${selectedProduct.name} added to cart!` });
  } catch (error) {
    showToast({ type: 'error', message: error?.message || 'Failed to add to cart' });
  }
};
  const cartLine = selectedProduct ? lineForProductId(selectedProduct.id) : null;
  const isInCart = !!cartLine;


  const isProductInCart = cartItems.some(item => item.product_id === selectedProduct?.id);

  const handleWishlistClick = async () => {
    if (!selectedProduct) return;

    const isInCart = cartItems.some(item => item.product_id === selectedProduct.id);
    const isWishlisted = isInWishlist(selectedProduct.id);


    if (isInCart && !isWishlisted) {
      const action = await confirm({
        title: 'Product Already in Cart',
        message: `${selectedProduct.name} is already in your cart. What would you like to do?`,
        confirmText: 'Move to Wishlist',
        cancelText: 'Cancel',
        thirdOption: true,
        thirdOptionText: 'Add to Both',
        type: 'cart-wishlist'
      });

      if (action === 'confirm') {

        try {
          const cartItem = cartItems.find(item => item.product_id === selectedProduct.id);
          if (cartItem) {
            await removeFromCart(cartItem.id);
          }
          await addToWishlistApi(selectedProduct.id);
          showToast({ type: 'success', message: 'Product moved to wishlist!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not move to wishlist' });
        }
      } else if (action === 'thirdOption') {

        try {
          await addToWishlistApi(selectedProduct.id);
          showToast({ type: 'success', message: 'Product added to wishlist (kept in cart)!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not add to wishlist' });
        }
      }
      return;
    }


    if (isInCart && isWishlisted) {
      const action = await confirm({
        title: 'Product in Cart & Wishlist',
        message: `${selectedProduct.name} is already in your cart and wishlist. What would you like to do?`,
        confirmText: 'Remove from Cart',
        cancelText: 'Remove from Wishlist',
        thirdOption: true,
        thirdOptionText: 'Keep Both',
        type: 'warning'
      });

      if (action === 'confirm') {

        try {
          const cartItem = cartItems.find(item => item.product_id === selectedProduct.id);
          if (cartItem) {
            await removeFromCart(cartItem.id);
          }
          showToast({ type: 'success', message: 'Product removed from cart!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not remove from cart' });
        }
      } else if (action === 'cancel') {

        try {
          await removeFromWishlistApi(selectedProduct.id);
          showToast({ type: 'success', message: 'Product removed from wishlist!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not remove from wishlist' });
        }
      }
      return;
    }


    try {
      if (isWishlisted) {
        await removeFromWishlistApi(selectedProduct.id);
        showToast({ type: 'success', message: 'Removed from wishlist' });
      } else {
        await addToWishlistApi(selectedProduct.id);
        showToast({ type: 'success', message: 'Added to wishlist!' });
      }
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Could not update wishlist' });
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
                          className={`py-4 px-6 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 text-lg border-2 ${isInWishlist(selectedProduct?.id) ? 'bg-red-500/20 border-red-500 text-red-400 hover:bg-red-500/30' : 'bg-gray-800/50 border-gray-700 text-gray-300 hover:border-red-500 hover:text-red-400 hover:bg-gray-800'}`}
                        >
                          <FaHeart />
                          {isInWishlist(selectedProduct?.id) ? 'Saved' : 'Save'}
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
                    onProductSelectForSetup={onProductSelectForSetup}
                    isAdmin={isAdmin}
                  />
                ))}
              </div>
            </div>
          </section>
        </RevealSection>
      )}

      { }
      <RevealSection>
        <section className="py-16 bg-gray-800/30">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold mb-8 text-white">
                <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                  Community Rating
                </span>
              </h2>

              <div className="bg-gray-800/50 rounded-2xl p-8 border border-gray-700/50">
                {loadingRating ? (
                  <div className="text-center py-8 text-gray-400">Loading ratings...</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col items-center justify-center">
                      <StarRating rating={ratingStats.star_rating} count={ratingStats.total_votes} size="lg" />
                      <p className="text-gray-400 mt-4 text-center">
                        Based on {ratingStats.total_votes} {ratingStats.total_votes === 1 ? 'vote' : 'votes'}
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors">
                        <div className="flex items-center gap-3">
                          <FaThumbsUp className={`text-2xl ${userVote === 1 ? 'text-green-400' : 'text-gray-400'}`} />
                          <span className="text-white font-semibold">Thumbs Up</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-2xl font-bold text-green-400">{ratingStats.thumbs_up}</span>
                          <button
                            onClick={() => handleVote(1)}
                            className={`px-4 py-2 rounded-lg transition-all ${userVote === 1
                              ? 'bg-green-500 text-white'
                              : 'bg-gray-600 text-gray-300 hover:bg-green-500/50'
                              } ${!authToken ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={!authToken}
                          >
                            {userVote === 1 ? 'Voted' : 'Vote'}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors">
                        <div className="flex items-center gap-3">
                          <FaThumbsDown className={`text-2xl ${userVote === -1 ? 'text-red-400' : 'text-gray-400'}`} />
                          <span className="text-white font-semibold">Thumbs Down</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-2xl font-bold text-red-400">{ratingStats.thumbs_down}</span>
                          <button
                            onClick={() => handleVote(-1)}
                            className={`px-4 py-2 rounded-lg transition-all ${userVote === -1
                              ? 'bg-red-500 text-white'
                              : 'bg-gray-600 text-gray-300 hover:bg-red-500/50'
                              } ${!authToken ? 'opacity-50 cursor-not-allowed' : ''}`}
                            disabled={!authToken}
                          >
                            {userVote === -1 ? 'Voted' : 'Vote'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      { }
      <RevealSection>
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <h2 className="text-3xl font-bold mb-8 text-white">
                <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                  Customer Reviews ({comments.length})
                </span>
              </h2>

              { }
              {authToken && (
                <div className="bg-gray-800/50 rounded-2xl p-6 border border-gray-700/50 mb-8">
                  <h3 className="text-lg font-semibold text-white mb-4">Share Your Thoughts</h3>
                  <textarea
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write your review or comment here..."
                    maxLength={5000}
                    rows={4}
                    className="w-full bg-gray-700/50 border border-gray-600 rounded-lg p-4 text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 resize-none"
                  />
                  <div className="flex justify-between items-center mt-4">
                    <span className="text-sm text-gray-400">{commentText.length}/5000</span>
                    <button
                      onClick={handleSubmitComment}
                      disabled={submittingComment || !commentText.trim()}
                      className="px-6 py-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg font-semibold hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {submittingComment ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                          Posting...
                        </>
                      ) : (
                        <>
                          <FaReply />
                          Post Review
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              { }
              {loadingComments ? (
                <div className="text-center py-8 text-gray-400">Loading reviews...</div>
              ) : comments.length === 0 ? (
                <div className="text-center py-12 bg-gray-800/30 rounded-2xl border border-gray-700/50">
                  <p className="text-gray-400 text-lg">No reviews yet. Be the first to share your thoughts!</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="bg-gray-800/50 rounded-xl p-6 border border-gray-700/50 hover:border-gray-600/50 transition-all"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <p className="text-white font-semibold">{comment.username}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(comment.created_at).toLocaleDateString()} {new Date(comment.created_at).toLocaleTimeString()}
                          </p>
                        </div>
                       {authToken && (currentUser?.id === comment.user_id || currentUser?.is_admin) && (
  <button
    onClick={() => handleDeleteComment(comment.id)}
    className="text-red-400 hover:text-red-300 transition-colors p-2"
    title="Delete review"
  >
    <FaTrash />
  </button>
)}
                      </div>
                      <p className="text-gray-300 text-sm leading-relaxed">{comment.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </RevealSection>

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