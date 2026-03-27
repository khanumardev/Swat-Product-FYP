import React from 'react';
import { FaStar } from 'react-icons/fa';
import { useProducts } from '../../../context/ProductContext';

const FeaturedProducts = () => {
  const { products, toggleFeatured } = useProducts();
  const featuredProducts = products.filter(p => p.isFeatured);

  return (
    <div className="w-full max-w-4xl">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Featured Products</h2>
        <p className="text-gray-400">Manage products shown on the home page</p>
        <div className="mt-4 flex items-center gap-4">
          <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 border border-yellow-500/50 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Featured Count</p>
            <p className="text-3xl font-bold text-yellow-400">{featuredProducts.length}</p>
          </div>
        </div>
      </div>

      {/* Featured Products Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {products.map(product => (
          <div
            key={product.id}
            className={`rounded-2xl border-2 overflow-hidden transition-all cursor-pointer group ${
              product.isFeatured
                ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border-yellow-500'
                : 'bg-gray-800/50 border-gray-700/50 hover:border-yellow-500/50'
            }`}
            onClick={() => toggleFeatured(product.id)}
          >
            <div className="relative h-48 overflow-hidden">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />
              {product.isFeatured && (
                <div className="absolute inset-0 bg-yellow-500/20 flex items-center justify-center">
                  <FaStar className="text-5xl text-yellow-400" />
                </div>
              )}
            </div>

            <div className="p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-white">{product.name}</h3>
                  <p className="text-gray-400 text-sm">{product.category}</p>
                </div>
                <button
                  className={`p-3 rounded-lg transition-all ${
                    product.isFeatured
                      ? 'bg-yellow-500 text-white scale-110'
                      : 'bg-gray-700 text-gray-400 hover:bg-yellow-500/20 hover:text-yellow-400'
                  }`}
                  title={product.isFeatured ? 'Remove from featured' : 'Add to featured'}
                >
                  <FaStar />
                </button>
              </div>

              <p className="text-orange-400 font-bold text-lg mb-3">Rs. {product.price.toLocaleString()}</p>
              <p className="text-gray-300 text-sm line-clamp-2 mb-4">{product.description}</p>

              <div className="flex justify-between items-center text-sm">
                <span className={`font-medium ${product.stock > 0 ? 'text-green-400' : 'text-red-400'}`}>
                  Stock: {product.stock}
                </span>
                <span className="text-gray-400">{product.completeSetupItems.length} related items</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && (
        <div className="text-center py-12">
          <FaStar className="text-6xl text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No products available</p>
        </div>
      )}
    </div>
  );
};

export default FeaturedProducts;
