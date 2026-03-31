import React from 'react';

export const Storage = {

  getCart: () => JSON.parse(localStorage.getItem('cart') || '[]'),
  setCart: (cart) => localStorage.setItem('cart', JSON.stringify(cart)),

  getWishlist: () => JSON.parse(localStorage.getItem('wishlist') || '[]'),
  setWishlist: (wishlist) => localStorage.setItem('wishlist', JSON.stringify(wishlist)),


  getOrders: () => JSON.parse(localStorage.getItem('orders') || '[]'),
  setOrders: (orders) => localStorage.setItem('orders', JSON.stringify(orders)),


  getProfile: () => JSON.parse(localStorage.getItem('profile') || '{}'),
  setProfile: (profile) => localStorage.setItem('profile', JSON.stringify(profile)),


  isAuthenticated: () => localStorage.getItem('isAuthenticated') === 'true',
  setAuthenticated: (value) => localStorage.setItem('isAuthenticated', value.toString()),
  clearAuth: () => localStorage.removeItem('isAuthenticated'),


  isAdmin: () => localStorage.getItem('isAdmin') === 'true',
  setAdmin: (value) => localStorage.setItem('isAdmin', value.toString()),
  clearAdmin: () => localStorage.removeItem('isAdmin'),
  clearAllAuth: () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('isAdmin');
  }
};