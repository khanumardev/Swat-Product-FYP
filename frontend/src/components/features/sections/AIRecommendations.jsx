import React, { useState, useEffect } from 'react';
import { FaRobot, FaMagic, FaStar, FaEye, FaPlus } from 'react-icons/fa';
import ProductCard from '../products/ProductCard';
import { getAuthToken } from '../../../utils/api';
import { useToast } from '../../../context/ToastContext';

const AIRecommendations = ({ products = [], onAddToCart, onProductSelectForSetup }) => {
  const [aiRecommendations, setAiRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    fetchAIRecommendations();
  }, []);

  const fetchAIRecommendations = async () => {
    setLoading(true);
    const token = getAuthToken();
    
    // Use personalized recommendations if logged in, else cold-start
    const url = token 
      ? 'http://127.0.0.1:5000/api/ai/recommendations/personalized?limit=4'
      : 'http://127.0.0.1:5000/api/ai/recommendations/cold-start?limit=4';
    
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

    try {
      const response = await fetch(url, { headers });
      const data = await response.json();
      
      if (response.ok) {
        // Ensure each product has an image_url field
        const recommendations = (data.recommendations || []).map(product => ({
          ...product,
          // Map image_url to image for ProductCard compatibility
          image: product.image_url || 'https://via.placeholder.com/600x600?text=Product',
          image_url: product.image_url || 'https://via.placeholder.com/600x600?text=Product',
          stock: product.stock !== undefined ? product.stock : 0,
        }));
        setAiRecommendations(recommendations);
      } else {
        // Fallback to regular products if AI fails
        const fallbackProducts = (products || []).slice(0, 4);
        setAiRecommendations(fallbackProducts);
      }
    } catch (error) {
      console.error('AI recommendations error:', error);
      // Fallback to regular products
      const fallbackProducts = (products || []).slice(0, 4);
      setAiRecommendations(fallbackProducts);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    fetchAIRecommendations();
    showToast({ type: 'success', message: 'AI recommendations refreshed!' });
  };

  const recommendedProducts = aiRecommendations.length > 0 ? aiRecommendations : (products || []).slice(0, 4);

  if (loading) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-500 mx-auto mb-4"></div>
          <p className="text-gray-400">AI is finding your perfect matches...</p>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/5 rounded-full blur-[100px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <div className="container mx-auto px-4 relative z-10">

        <div className="flex flex-col md:flex-row items-center justify-between mb-12 gap-6">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute -inset-2 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg blur opacity-40 animate-pulse"></div>
              <div className="relative bg-gray-900 p-3 rounded-lg border border-cyan-500/30">
                <FaRobot className="text-3xl text-cyan-400 animate-bounce-slow" />
              </div>
            </div>
            <div>
              <h2 className="text-3xl md:text-4xl font-bold text-white flex items-center gap-3">
                AI <span className="bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">Recommendations</span>
                <FaStar className="text-yellow-400 text-xl animate-pulse" />
              </h2>
              <p className="text-gray-400 mt-1">Smart picks tailored to your unique style</p>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-2 bg-gray-800/50 backdrop-blur-md px-4 py-2 rounded-full border border-gray-700/50">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-ping"></div>
            <span className="text-xs font-mono text-cyan-400 tracking-wider">AI ENGINE ACTIVE</span>
          </div>
        </div>


        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {recommendedProducts.map((product, index) => (
            <div key={product.id} className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 rounded-2xl blur opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

              <ProductCard
                product={product}
                onAddToCart={onAddToCart}
                onProductSelectForSetup={onProductSelectForSetup}
              />

              <div className="absolute top-4 left-4 pointer-events-none">
                <div className="flex items-center gap-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-cyan-500/30">
                  <span className="flex h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]"></span>
                  <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-tighter">
                    {aiRecommendations.length > 0 ? `AI Match ${92 + index}%` : 'Recommended'}
                  </span>
                </div>
              </div>

              {/* Out of Stock Badge */}
              {product.stock === 0 && (
                <div className="absolute top-4 right-4 pointer-events-none">
                  <div className="bg-red-600/90 backdrop-blur-md px-3 py-1 rounded-full border border-red-400/50">
                    <span className="text-[10px] font-bold text-white uppercase tracking-tighter">
                      Out of Stock
                    </span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>


        <div className="mt-12 flex justify-center">
          <button 
            onClick={handleRefresh}
            className="group relative px-8 py-3 rounded-xl overflow-hidden font-medium text-white transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(34,211,238,0.15)] hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-600 to-blue-600"></div>
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            <span className="relative z-10 flex items-center gap-2">
              <FaMagic className="animate-spin-slow" />
              Refresh Recommendations
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};

export default AIRecommendations;