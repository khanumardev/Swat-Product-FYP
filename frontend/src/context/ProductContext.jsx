import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { fetchApi } from '../utils/api';

// Create the context
export const ProductContext = createContext();

const normalizeProduct = (p) => {
  // Backend fields: image_url, featured, purpose, complete_setup_items
  // Frontend components expect: image, isFeatured, completeSetupItems
  const featured = !!(p?.featured ?? p?.isFeatured);
  const image = p?.image || p?.image_url || 'https://via.placeholder.com/600x600?text=Product';

  return {
    ...p,
    id: p?.id,
    name: p?.name || '',
    description: p?.description || '',
    price: typeof p?.price === 'number' ? p.price : Number(p?.price || 0),
    category: p?.category || '',
    purpose: p?.purpose || '',
    image_url: p?.image_url || null,
    image,
    stock: typeof p?.stock === 'number' ? p.stock : Number(p?.stock || 0),
    featured,
    isFeatured: featured,
    brand: p?.brand || '',
    rating: typeof p?.rating === 'number' ? p.rating : 0,
    ratingCount: typeof p?.ratingCount === 'number' ? p.ratingCount : 0,
    tags: Array.isArray(p?.tags) ? p.tags : [],
    // FIXED: Map backend field 'complete_setup_items' to frontend 'completeSetupItems'
    completeSetupItems: Array.isArray(p?.complete_setup_items) ? p.complete_setup_items : [],
  };
};

function buildProductsPath(opts = {}) {
  const { category, purpose } = opts;
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  if (purpose) params.set('purpose', purpose);
  const qs = params.toString();
  return qs ? `products/?${qs}` : 'products/';
}

// Provider component
export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPurpose, setSelectedPurpose] = useState(null);

  const fetchProducts = useCallback(async (opts = {}) => {
    const params = opts && typeof opts === 'object' ? opts : {};
    if (Object.prototype.hasOwnProperty.call(params, 'purpose')) {
      setSelectedPurpose(params.purpose || null);
    }

    setIsLoading(true);
    setError('');
    try {
      const path = buildProductsPath(params);
      const data = await fetchApi(path, { method: 'GET' });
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

  const fetchProductsByPurpose = useCallback(
    async (purpose, extra = {}) => {
      setSelectedPurpose(purpose || null);
      return fetchProducts({ ...extra, purpose: purpose || undefined });
    },
    [fetchProducts]
  );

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
      purpose: productData?.purpose,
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
    
    // FIXED: Map frontend field to backend field name when sending to server
    if ('completeSetupItems' in payload) {
      payload.complete_setup_items = payload.completeSetupItems;
      delete payload.completeSetupItems;
    }

    const data = await fetchApi(`products/${productId}`, { method: 'PUT', body: payload });
    const updated = data?.product ? normalizeProduct(data.product) : null;
    if (updated) {
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    }
    return updated;
  }, []);

 const deleteProduct = useCallback(async (productId) => {
  try {
    await fetchApi(`products/${productId}`, { method: 'DELETE' });
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    return true;
  } catch (error) {
    console.error('Delete error:', error);
    throw new Error(error?.message || 'Could not delete product');
  }
}, []);

const toggleFeatured = useCallback(async (productId) => {
  console.log('🔄 Toggling featured for product:', productId);
  
  const product = products.find(p => p.id === productId);
  if (!product) {
    console.error('❌ Product not found:', productId);
    throw new Error('Product not found');
  }
  
  const newFeaturedStatus = !product.isFeatured;
  console.log('📝 New featured status:', newFeaturedStatus);
  
  try {
    const updated = await updateProduct(productId, { featured: newFeaturedStatus });
    console.log('✅ Update response:', updated);
    
    if (updated) {
      await fetchProducts();
      console.log('🔄 Products refreshed');
    }
    
    return updated;
  } catch (error) {
    console.error('❌ Toggle featured error:', error);
    throw error;
  }
}, [products, updateProduct, fetchProducts]);

  const getProductById = useCallback((productId) => {
    return products.find((p) => String(p.id) === String(productId));
  }, [products]);

  // Add Complete Setup Item to a product
  const addCompleteSetupItem = useCallback(async (productId, setupItem) => {
    // Get current product
    const product = products.find(p => p.id === productId);
    if (!product) {
      throw new Error('Product not found');
    }

    // Get current setup items
    const currentItems = product.completeSetupItems || [];
    
    // Check if already exists
    if (currentItems.some(item => item.id === setupItem.id)) {
      throw new Error('Item already in setup');
    }

    // Add new item
    const updatedItems = [...currentItems, setupItem];
    
    // FIXED: Send to backend using the correct field name 'complete_setup_items'
    await updateProduct(productId, { complete_setup_items: updatedItems });

    // Ensure state is refreshed
    await fetchProducts();

    return true;
  }, [products, updateProduct, fetchProducts]);

  // Remove Complete Setup Item from a product
  const removeCompleteSetupItem = useCallback(async (productId, setupItemId) => {
    const product = products.find(p => p.id === productId);
    if (!product) {
      throw new Error('Product not found');
    }

    const currentItems = product.completeSetupItems || [];
    const updatedItems = currentItems.filter(item => item.id !== setupItemId);

    // FIXED: Send to backend using the correct field name 'complete_setup_items'
    await updateProduct(productId, { complete_setup_items: updatedItems });

    // Ensure state is refreshed
    await fetchProducts();

    return true;
  }, [products, updateProduct, fetchProducts]);

  const featuredProducts = useMemo(
    () => products.filter((p) => !!(p.featured ?? p.isFeatured)),
    [products]
  );

  const filteredByPurpose = useMemo(() => {
    if (!selectedPurpose) return products;
    const needle = selectedPurpose.toLowerCase();
    return products.filter((p) => (p.purpose || '').toLowerCase().includes(needle));
  }, [products, selectedPurpose]);

  // Initial load (Admin and other routes need products without visiting Home)
  useEffect(() => {
    fetchProducts({});
  }, [fetchProducts]);

  const value = {
    products,
    featuredProducts,
    filteredByPurpose,
    selectedPurpose,
    loading: isLoading,
    isLoading,
    error,
    fetchProducts,
    fetchProductsByPurpose,
    fetchProductById,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleFeatured,
    getProductById,
    getFeaturedProducts: () => featuredProducts,
    addCompleteSetupItem,
    removeCompleteSetupItem,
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
