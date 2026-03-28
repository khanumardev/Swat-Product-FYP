import React, { useState, useEffect } from 'react';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import Hero from '../components/features/sections/Hero';
import SearchSection from '../components/features/sections/SearchSection';
import CategoriesCarousel from '../components/features/products/CategoriesCarousel';
import ProductGrid from '../components/features/products/ProductGrid';
import FeaturedProducts from '../components/features/products/FeaturedProducts';
import Newsletter from '../components/features/sections/Newsletter';
import Chatbot from '../components/features/chatbot/Chatbot';
import UseCaseBar from '../components/features/sections/UseCaseBar';
import AIRecommendations from '../components/features/sections/AIRecommendations';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';
import { CATEGORIES, USE_CASES } from '../data';
import { useProducts } from '../context/ProductContext';

const Home = ({ 
  onLogout, 
  onNavigateToProfile, 
  onNavigateToHistory, 
  onNavigateToWishlist, 
  onNavigateToCart,
  onNavigateToAbout,
  onNavigateToProductDetails,
  wishlist,
  onAddToWishlist,
  onRemoveFromWishlist,
  cartCount,
  wishlistCount
}) => {
  const { products, featuredProducts, isLoading, error, fetchProducts } = useProducts();
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeUseCase, setActiveUseCase] = useState(null);
  const [selectedCarouselCategory, setSelectedCarouselCategory] = useState(null);
  const [isMounted, setIsMounted] = useState(false);

  // Use products from ProductContext
  const categories = CATEGORIES;
  const useCases = USE_CASES;

  // Server-side category + purpose filters (combined with GET /api/products)
  useEffect(() => {
    const categoryFilter = selectedCarouselCategory || activeCategory;
    const cat = categoryFilter === 'all' ? undefined : categoryFilter;
    const purposeLabel = activeUseCase
      ? useCases.find((u) => u.id === activeUseCase)?.label
      : undefined;
    fetchProducts({ category: cat, purpose: purposeLabel });
  }, [activeCategory, selectedCarouselCategory, activeUseCase, fetchProducts, useCases]);

  // Mount animation
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleSearch = (term) => {
    setSearchTerm(term);
  };

  const handleUseCaseClick = (useCaseId) => {
    if (useCaseId === null || useCaseId === undefined) {
      setActiveUseCase(null);
      return;
    }
    if (activeUseCase === useCaseId) {
      setActiveUseCase(null);
    } else {
      setActiveUseCase(useCaseId);
    }
  };

  const handleCarouselCategorySelect = (category) => {
    if (category === 'all') {
      setSelectedCarouselCategory(null);
      setActiveCategory('all');
    } else {
      setSelectedCarouselCategory(category);
      setActiveCategory(category);
    }
  };

  // Client-side search only (category + purpose come from API)
  const getFilteredProducts = () => {
    return products.filter(product => {
      const matchesSearch = searchTerm === '' || 
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (product.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (product.brand || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (product.purpose || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      return matchesSearch;
    });
  };

  const filteredProducts = getFilteredProducts();

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-orange-500/5 to-pink-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-purple-500/5 to-blue-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
        <div className="absolute top-3/4 left-1/2 w-64 h-64 bg-gradient-to-r from-green-500/5 to-cyan-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Header */}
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
      
      {/* Hero Section */}
      <RevealSection className="stagger-1">
        <section>
          <Hero />
        </section>
      </RevealSection>
      
      {/* Search Section */}
      <RevealSection className="stagger-2">
        <section>
          <SearchSection onSearch={handleSearch} />
        </section>
      </RevealSection>
  
      {/* AI Recommendations Section */}
      <RevealSection className="bg-gray-800/20 stagger-3">
        <section>
          <AIRecommendations 
            products={(products || []).filter(p => p.rating >= 4).sort(() => 0.5 - Math.random()).slice(0, 4)}
            onAddToWishlist={onAddToWishlist}
            onProductSelectForSetup={onNavigateToProductDetails}
          />
        </section>
      </RevealSection>
      
      {/* Categories Carousel */}
      <RevealSection className="py-16 stagger-4">
        <section>
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold mb-4 relative">
                <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent animate-gradient">
                  Shop by Category
                </span>
                <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-24 h-1 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full"></div>
              </h2>
              <p className="text-gray-400 text-lg">Browse our curated collections</p>
            </div>
            <CategoriesCarousel 
              categories={categories} 
              onCategorySelect={handleCarouselCategorySelect}
            />
          </div>
        </section>
      </RevealSection>
      
      {/* Use Case Bar - Moved below Categories */}
      <RevealSection className="stagger-5">
        <section>
          <UseCaseBar 
            useCases={useCases}
            activeUseCase={activeUseCase}
            onUseCaseClick={handleUseCaseClick}
          />
        </section>
      </RevealSection>

      {/* Products Grid */}
      <RevealSection className="py-16 stagger-6">
        <section id="our-products">
          <div className="container mx-auto px-4">
            {isLoading && (
              <div className="py-12 flex items-center justify-center">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
                  <p className="text-gray-400">Loading products...</p>
                </div>
              </div>
            )}
            {!isLoading && error && (
              <div className="mb-6 p-4 bg-red-900/20 border border-red-700/40 rounded-xl">
                <p className="text-red-300">{error}</p>
              </div>
            )}
            <ProductGrid 
              products={filteredProducts}
              activeCategory={activeCategory}
              onCategoryChange={setActiveCategory}
              onAddToWishlist={onAddToWishlist}
              onProductSelectForSetup={onNavigateToProductDetails}
              wishlistItems={wishlist}
              onRemoveFromWishlist={onRemoveFromWishlist}
              onUpdateCartQuantity={() => {}}
            />
          </div>
        </section>
      </RevealSection>
      
      {/* Featured Products */}
      <RevealSection className="py-16 bg-gradient-to-b from-gray-800/50 to-gray-900/50 stagger-7">
        <section>
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-bold mb-4">
                <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
                  Featured Products
                </span>
              </h2>
              <p className="text-gray-400 text-lg">Handpicked just for you</p>
            </div>
            <FeaturedProducts 
              products={(featuredProducts || []).slice(0, 4)}
              onAddToWishlist={onAddToWishlist}
              onProductSelectForSetup={onNavigateToProductDetails}
              wishlistItems={wishlist}
            />
          </div>
        </section>
      </RevealSection>
      
      {/* Newsletter */}
      <RevealSection className="py-16 stagger-8">
        <section>
          <div className="container mx-auto px-4">
            <Newsletter />
          </div>
        </section>
      </RevealSection>
      
      {/* Footer */}
      <RevealSection className="stagger-9">
        <section>
          <Footer />
        </section>
      </RevealSection>
      
      {/* Floating Chatbot */}
      <Chatbot />
      
      {/* Scroll to Top Button */}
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

export default Home;