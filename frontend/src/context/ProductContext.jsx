import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { fetchApi } from '../utils/api';

// Create the context
export const ProductContext = createContext();

const normalizeProduct = (p) => {
  // Backend fields: image_url, featured
  // Frontend components expect: image, isFeatured, plus optional rating/brand/tags fields.
  const featured = !!(p?.featured ?? p?.isFeatured);
  const image = p?.image || p?.image_url || 'https://via.placeholder.com/600x600?text=Product';

  return {
    ...p,
    id: p?.id,
    name: p?.name || '',
    description: p?.description || '',
    price: typeof p?.price === 'number' ? p.price : Number(p?.price || 0),
    category: p?.category || '',
    image_url: p?.image_url || null,
    image,
    stock: typeof p?.stock === 'number' ? p.stock : Number(p?.stock || 0),
    featured,
    isFeatured: featured,
    brand: p?.brand || '',
    rating: typeof p?.rating === 'number' ? p.rating : 0,
    ratingCount: typeof p?.ratingCount === 'number' ? p.ratingCount : 0,
    tags: Array.isArray(p?.tags) ? p.tags : [],
    completeSetupItems: Array.isArray(p?.completeSetupItems) ? p.completeSetupItems : [],
  };
};

// Provider component
export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchApi('products/', { method: 'GET' });
      const list = Array.isArray(data?.products) ? data.products : [];
      setProducts(list.map(normalizeProduct));
      return list;
    } catch (e) {
      setError(e?.message || 'Failed to load products.');
      setProducts([]);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchProductById = useCallback(async (id) => {
    if (!id && id !== 0) return null;
    try {
      const data = await fetchApi(`products/${id}`, { method: 'GET' });
      return data?.product ? normalizeProduct(data.product) : null;
    } catch (e) {
      return null;
    }
  }, []);

  // Admin CRUD (uses fetchApi which auto-injects Bearer token)
  const addProduct = useCallback(async (productData) => {
    const payload = {
      name: productData?.name,
      description: productData?.description,
      price: productData?.price,
      category: productData?.category,
      image_url: productData?.image_url || productData?.image,
      stock: productData?.stock,
      featured: productData?.featured ?? productData?.isFeatured ?? false,
    };

    const data = await fetchApi('products/', { method: 'POST', body: payload });
    const created = data?.product ? normalizeProduct(data.product) : null;
    if (created) setProducts((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateProduct = useCallback(async (productId, updates) => {
    const payload = { ...updates };
    if ('image' in payload && !('image_url' in payload)) payload.image_url = payload.image;
    if ('isFeatured' in payload && !('featured' in payload)) payload.featured = payload.isFeatured;

    const data = await fetchApi(`products/${productId}`, { method: 'PUT', body: payload });
    const updated = data?.product ? normalizeProduct(data.product) : null;
    if (updated) {
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    }
    return updated;
  }, []);

  const deleteProduct = useCallback(async (productId) => {
    await fetchApi(`products/${productId}`, { method: 'DELETE' });
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    return true;
  }, []);

  const getProductById = useCallback((productId) => {
    return products.find((p) => String(p.id) === String(productId));
  }, [products]);

  const featuredProducts = useMemo(
    () => products.filter((p) => !!(p.featured ?? p.isFeatured)),
    [products]
  );

  // Initial fetch
  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const value = {
    products,
    featuredProducts,
    loading: isLoading,
    isLoading,
    error,
    fetchProducts,
    fetchProductById,
    addProduct,
    updateProduct,
    deleteProduct,
    getProductById,
    getFeaturedProducts: () => featuredProducts,
  };

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
};

// Custom hook to use ProductContext
export const useProducts = () => {
  const context = React.useContext(ProductContext);
  if (!context) {
    throw new Error('useProducts must be used within a ProductProvider');
  }
  return context;
};
