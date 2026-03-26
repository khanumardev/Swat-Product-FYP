import React, { createContext, useState, useEffect, useCallback } from 'react';
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/data';

// Create the context
export const ProductContext = createContext();

// Storage key for products
const PRODUCTS_STORAGE_KEY = 'products';

// Helper function to transform old product structure to new one
const transformProductStructure = (oldProduct) => {
  return {
    id: oldProduct.id,
    name: oldProduct.name,
    price: oldProduct.price,
    stock: oldProduct.stock || 999, // Default stock if not present
    image: oldProduct.image,
    category: oldProduct.category,
    brand: oldProduct.brand || '',
    description: oldProduct.description || '',
    rating: oldProduct.rating || 0,
    ratingCount: oldProduct.ratingCount || 0,
    tags: oldProduct.tags || [],
    isFeatured: oldProduct.isFeatured || false,
    completeSetupItems: oldProduct.accessories && oldProduct.accessories.length > 0
      ? oldProduct.accessories.map(accessoryId => {
          const relatedProduct = DEFAULT_PRODUCTS.find(p => p.id === accessoryId);
          return relatedProduct ? {
            id: relatedProduct.id,
            name: relatedProduct.name,
            price: relatedProduct.price,
            stock: relatedProduct.stock || 999,
            image: relatedProduct.image,
            category: relatedProduct.category,
            brand: relatedProduct.brand || '',
            description: relatedProduct.description || '',
            rating: relatedProduct.rating || 0,
            ratingCount: relatedProduct.ratingCount || 0,
            tags: relatedProduct.tags || []
          } : null;
        }).filter(Boolean)
      : []
  };
};

// Provider component
export const ProductProvider = ({ children }) => {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load products from localStorage or use default
  useEffect(() => {
    const loadProducts = () => {
      try {
        const storedProducts = localStorage.getItem(PRODUCTS_STORAGE_KEY);
        if (storedProducts) {
          setProducts(JSON.parse(storedProducts));
        } else {
          // Transform and use default products
          const transformedProducts = DEFAULT_PRODUCTS.map(transformProductStructure);
          setProducts(transformedProducts);
          localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(transformedProducts));
        }
      } catch (error) {
        console.error('Error loading products:', error);
        const transformedProducts = DEFAULT_PRODUCTS.map(transformProductStructure);
        setProducts(transformedProducts);
      }
      setIsLoading(false);
    };

    loadProducts();
  }, []);

  // Save products to localStorage whenever they change
  useEffect(() => {
    if (!isLoading && products.length > 0) {
      localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
    }
  }, [products, isLoading]);

  // Add new product
  const addProduct = useCallback((productData) => {
    const newProduct = {
      id: `product-${Date.now()}`,
      name: productData.name,
      price: parseFloat(productData.price),
      stock: parseInt(productData.stock),
      image: productData.image,
      category: productData.category,
      brand: productData.brand || '',
      description: productData.description || '',
      rating: 0,
      ratingCount: 0,
      tags: productData.tags || [],
      isFeatured: false,
      completeSetupItems: []
    };
    setProducts(prev => [...prev, newProduct]);
    return newProduct;
  }, []);

  // Update product
  const updateProduct = useCallback((productId, updates) => {
    setProducts(prev =>
      prev.map(product =>
        product.id === productId ? { ...product, ...updates } : product
      )
    );
  }, []);

  // Add complete setup item (related product)
  const addCompleteSetupItem = useCallback((mainProductId, relatedProductData) => {
    setProducts(prev =>
      prev.map(product => {
        if (product.id === mainProductId) {
          const newItem = {
            id: relatedProductData.id,
            name: relatedProductData.name,
            price: relatedProductData.price,
            stock: relatedProductData.stock,
            image: relatedProductData.image,
            category: relatedProductData.category
          };
          return {
            ...product,
            completeSetupItems: [...(product.completeSetupItems || []), newItem]
          };
        }
        return product;
      })
    );
  }, []);

  // Remove complete setup item
  const removeCompleteSetupItem = useCallback((mainProductId, relatedProductId) => {
    setProducts(prev =>
      prev.map(product => {
        if (product.id === mainProductId) {
          return {
            ...product,
            completeSetupItems: product.completeSetupItems.filter(
              item => item.id !== relatedProductId
            )
          };
        }
        return product;
      })
    );
  }, []);

  // Toggle featured status
  const toggleFeatured = useCallback((productId) => {
    setProducts(prev =>
      prev.map(product =>
        product.id === productId
          ? { ...product, isFeatured: !product.isFeatured }
          : product
      )
    );
  }, []);

  // Delete product
  const deleteProduct = useCallback((productId) => {
    setProducts(prev => prev.filter(product => product.id !== productId));
  }, []);

  // Get product by ID
  const getProductById = useCallback((productId) => {
    return products.find(p => p.id === productId);
  }, [products]);

  // Get featured products
  const getFeaturedProducts = useCallback(() => {
    return products.filter(p => p.isFeatured);
  }, [products]);

  const value = {
    products,
    isLoading,
    addProduct,
    updateProduct,
    addCompleteSetupItem,
    removeCompleteSetupItem,
    toggleFeatured,
    deleteProduct,
    getProductById,
    getFeaturedProducts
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
