import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchApi, getAuthToken } from '../utils/api';

const WishlistContext = createContext();

export const useWishlist = () => {
    const context = useContext(WishlistContext);
    if (!context) throw new Error('useWishlist must be used within WishlistProvider');
    return context;
};

export const WishlistProvider = ({ children }) => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [count, setCount] = useState(0);

    const fetchWishlist = useCallback(async () => {
        const token = getAuthToken();
        if (!token) {
            setItems([]);
            setCount(0);
            return [];
        }

        setLoading(true);
        try {
            const data = await fetchApi('wishlist/', { method: 'GET' });
            const wishlistItems = data?.items || [];
            setItems(wishlistItems);
            setCount(wishlistItems.length);
            return wishlistItems;
        } catch (error) {
            console.error('Failed to fetch wishlist:', error);
            setItems([]);
            setCount(0);
            return [];
        } finally {
            setLoading(false);
        }
    }, []);

    const addToWishlist = useCallback(async (productId) => {
        const token = getAuthToken();
        if (!token) throw new Error('Please login to add to wishlist');

        try {
            await fetchApi('wishlist/', {
                method: 'POST',
                body: { product_id: productId }
            });
            await fetchWishlist();
            return true;
        } catch (error) {
            throw new Error(error?.message || 'Could not add to wishlist');
        }
    }, [fetchWishlist]);

    const removeFromWishlist = useCallback(async (productId) => {
        const token = getAuthToken();
        if (!token) throw new Error('Please login to remove from wishlist');

        try {
            await fetchApi(`wishlist/${productId}`, { method: 'DELETE' });
            await fetchWishlist();
            return true;
        } catch (error) {
            throw new Error(error?.message || 'Could not remove from wishlist');
        }
    }, [fetchWishlist]);

    const moveToCart = useCallback(async (productId) => {
        const token = getAuthToken();
        if (!token) throw new Error('Please login to move to cart');

        try {
            await fetchApi(`wishlist/move-to-cart/${productId}`, { method: 'POST' });
            await fetchWishlist();
            return true;
        } catch (error) {
            throw new Error(error?.message || 'Could not move to cart');
        }
    }, [fetchWishlist]);

    const isInWishlist = useCallback((productId) => {
        return items.some(item => item.product_id === productId || item.id === productId);
    }, [items]);

    // Fetch wishlist when user is authenticated
    useEffect(() => {
        const token = getAuthToken();
        if (token) {
            fetchWishlist();
        } else {
            setItems([]);
            setCount(0);
        }
    }, [fetchWishlist]);

    const value = {
        items,
        loading,
        count,
        fetchWishlist,
        addToWishlist,
        removeFromWishlist,
        moveToCart,
        isInWishlist
    };

    return (
        <WishlistContext.Provider value={value}>
            {children}
        </WishlistContext.Provider>
    );
};
