// Storage utility for cart, wishlist, and orders
export const Storage = {
  // Cart functions
  getCart: () => JSON.parse(localStorage.getItem('cart') || '[]'),
  setCart: (cart) => localStorage.setItem('cart', JSON.stringify(cart)),
  
  // Wishlist functions
  getWishlist: () => JSON.parse(localStorage.getItem('wishlist') || '[]'),
  setWishlist: (wishlist) => localStorage.setItem('wishlist', JSON.stringify(wishlist)),
  
  // Orders/History functions
  getOrders: () => JSON.parse(localStorage.getItem('orders') || '[]'),
  setOrders: (orders) => localStorage.setItem('orders', JSON.stringify(orders)),
  
  // User profile
  getProfile: () => JSON.parse(localStorage.getItem('profile') || '{}'),
  setProfile: (profile) => localStorage.setItem('profile', JSON.stringify(profile)),
  
  // Authentication
  isAuthenticated: () => localStorage.getItem('isAuthenticated') === 'true',
  setAuthenticated: (value) => localStorage.setItem('isAuthenticated', value.toString()),
  clearAuth: () => localStorage.removeItem('isAuthenticated'),
  
  // Admin authentication
  isAdmin: () => localStorage.getItem('isAdmin') === 'true',
  setAdmin: (value) => localStorage.setItem('isAdmin', value.toString()),
  clearAdmin: () => localStorage.removeItem('isAdmin'),
  clearAllAuth: () => {
    localStorage.removeItem('isAuthenticated');
    localStorage.removeItem('isAdmin');
  }
};