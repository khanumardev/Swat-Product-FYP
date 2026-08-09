import React, { useEffect } from 'react';
import { FaStar, FaStarHalfAlt, FaHeart, FaShoppingCart, FaCheck } from 'react-icons/fa';
import { useCart } from '../../../context/CartContext';
import { useToast } from '../../../context/ToastContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { useWishlist } from '../../../context/WishlistContext';

const ProductCard = ({
  product,
  onAddToCart,
  onProductSelectForSetup,
  isAdmin = false
}) => {
  const { addToCart, addingProductId, lastAddedProductId, lineForProductId, items: cartItems, removeFromCart } = useCart();
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist();

  const line = lineForProductId(product.id);
  const isInCartState = !!line;
  const isWishlisted = isInWishlist(product.id);
  const isInCart = cartItems.some(item => item.product_id === product.id);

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

  const handleWishlistClick = async (e) => {
    e.stopPropagation();

    // Case 1: Product is in cart but NOT in wishlist
    if (isInCart && !isWishlisted) {
      const action = await confirm({
        title: 'Product Already in Cart',
        message: `${product.name} is already in your cart. What would you like to do?`,
        confirmText: 'Move to Wishlist',
        cancelText: 'Cancel',
        thirdOption: true,
        thirdOptionText: 'Add to Both',
        type: 'cart-wishlist'
      });

      if (action === 'confirm') {
        // Move to Wishlist (remove from cart, add to wishlist)
        try {
          const cartItem = cartItems.find(item => item.product_id === product.id);
          if (cartItem) {
            await removeFromCart(cartItem.id);
          }
          await addToWishlist(product.id);
          showToast({ type: 'success', message: 'Product moved to wishlist!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not move to wishlist' });
        }
      } else if (action === 'thirdOption') {
        // Add to Both (keep in cart, add to wishlist)
        try {
          await addToWishlist(product.id);
          showToast({ type: 'success', message: 'Product added to wishlist (kept in cart)!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not add to wishlist' });
        }
      }
      return;
    }

    // Case 2: Product is in both cart and wishlist
    if (isInCart && isWishlisted) {
      const action = await confirm({
        title: 'Product in Cart & Wishlist',
        message: `${product.name} is already in your cart and wishlist. What would you like to do?`,
        confirmText: 'Remove from Cart',
        cancelText: 'Remove from Wishlist',
        thirdOption: true,
        thirdOptionText: 'Keep Both',
        type: 'warning'
      });

      if (action === 'confirm') {
        // Remove from cart only
        try {
          const cartItem = cartItems.find(item => item.product_id === product.id);
          if (cartItem) {
            await removeFromCart(cartItem.id);
          }
          showToast({ type: 'success', message: 'Product removed from cart!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not remove from cart' });
        }
      } else if (action === 'cancel') {
        // Remove from wishlist only
        try {
          await removeFromWishlist(product.id);
          showToast({ type: 'success', message: 'Product removed from wishlist!' });
        } catch (error) {
          showToast({ type: 'error', message: error?.message || 'Could not remove from wishlist' });
        }
      }
      return;
    }

    // Case 3: Normal wishlist toggle (product not in cart)
    try {
      if (isWishlisted) {
        await removeFromWishlist(product.id);
        showToast({ type: 'success', message: 'Removed from wishlist' });
      } else {
        await addToWishlist(product.id);
        showToast({ type: 'success', message: 'Added to wishlist!' });
      }
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Could not update wishlist' });
    }
  };

  const handleCartClick = async (e) => {
    e.stopPropagation();

    if (product.stock === 0) {
      showToast({ type: 'warning', message: `${product.name} is out of stock!` });
      return;
    }

    // Check if product is in wishlist
    if (isWishlisted) {
      const moveToCart = await confirm({
        title: 'Product in Wishlist',
        message: `${product.name} is already in your wishlist. Do you want to move it to cart?`,
        confirmText: 'Yes, Move to Cart',
        cancelText: 'No, Keep in Wishlist',
        type: 'warning'
      });

      if (moveToCart === 'confirm') {
        try {
          if (onAddToCart) {
            onAddToCart(product);
          } else {
            await addToCart(product.id, 1);
          }
          await removeFromWishlist(product.id);
          showToast({ type: 'success', message: 'Product moved to cart!' });
        } catch (err) {
          showToast({ type: 'error', message: err?.message || 'Could not move to cart.' });
        }
      }
    } else {
      // Normal add to cart (not in wishlist)
      if (onAddToCart) {
        onAddToCart(product);
        return;
      }
      try {
        await addToCart(product.id, 1);
        showToast({ type: 'success', message: 'Product added to cart!' });
      } catch (err) {
        showToast({ type: 'error', message: err?.message || 'Could not add to cart.' });
      }
    }
  };

  const adding = addingProductId === product.id;
  const justAdded = lastAddedProductId === product.id;

  return (
    <div
      className="bg-gray-800/50 backdrop-blur-sm rounded-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 relative group border border-gray-700/30 cursor-pointer"
      onClick={() => onProductSelectForSetup && onProductSelectForSetup(product)}
    >
      <div className="absolute -inset-0.5 bg-gradient-to-r from-orange-500/30 to-pink-500/30 rounded-xl blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
      <div className="relative rounded-xl overflow-hidden h-full">

        <div className="relative h-56 overflow-hidden">
          <img
            src={product.image || product.image_url || 'https://via.placeholder.com/600x600?text=Product'}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />

          {!!(product.featured ?? product.isFeatured) && (
            <div className="absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg z-10">
              Featured
            </div>
          )}

          {/* Out of Stock Badge Overlay */}
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-10">
              <div className="bg-red-600/90 px-6 py-3 rounded-xl border-2 border-red-400 shadow-lg transform -rotate-12">
                <span className="text-white font-bold text-xl uppercase tracking-wider">Out of Stock</span>
              </div>
            </div>
          )}

          {!isAdmin && (
            <button
              onClick={handleWishlistClick}
              className={`absolute top-3 right-3 w-10 h-10 rounded-full flex items-center justify-center z-20 transition-all ${isWishlisted ? 'bg-red-500 text-white' : 'bg-gray-900/80 text-gray-300 hover:bg-red-500 hover:text-white'}`}
            >
              <FaHeart className={isWishlisted ? 'text-white' : ''} />
            </button>
          )}
        </div>

        <div className="p-4">
          <div className="flex justify-between items-start mb-2">
            <h3 className="text-lg font-semibold text-white line-clamp-1">{product.name}</h3>
            <span className="text-sm text-gray-400 bg-gray-700 px-2 py-1 rounded">{product.category}</span>
          </div>

          <div className="flex items-center gap-1 mb-3">
            {renderStars(product.rating || 0)}
            <span className="text-gray-400 text-sm ml-2">({product.ratingCount || 0})</span>
          </div>

          <p className="text-orange-400 text-xl font-bold mb-3">Rs. {(product.price || 0).toLocaleString()}/-</p>
          <p className="text-gray-300 text-sm mb-4 line-clamp-2">{product.description || ''}</p>

          {!isAdmin && (
            <div className="flex gap-2">
              {product.stock === 0 ? (
                <button
                  disabled
                  className="flex-grow py-2.5 rounded-lg font-medium bg-gray-600 text-gray-400 cursor-not-allowed"
                >
                  Out of Stock
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCartClick}
                  disabled={adding}
                  className={`flex-grow py-2.5 rounded-lg font-medium transition-all duration-300 flex items-center justify-center gap-2 ${adding ? 'opacity-80 cursor-wait' : ''} ${justAdded || isInCartState ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white' : 'bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white hover:scale-105'}`}
                >
                  {adding ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      Adding...
                    </>
                  ) : justAdded ? (
                    <>
                      <FaCheck />
                      Added!
                    </>
                  ) : isInCartState ? (
                    <>
                      <FaCheck />
                      In Cart
                    </>
                  ) : (
                    <>
                      <FaShoppingCart />
                      Add to Cart
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-1">
            {(product.tags || []).map(tag => (
              <span
                key={tag}
                className="px-2 py-1 bg-gray-700/50 text-gray-300 text-xs rounded"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;