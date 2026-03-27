import React, { useState } from 'react';
import { FaSearch } from 'react-icons/fa';

const SearchSection = ({ onSearch }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = () => {
    onSearch(searchTerm);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <section className="bg-gray-800 py-6 animate-slide-up" style={{ animationDelay: '0.6s' }}>
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <div className="flex">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Search for products..."
              className="flex-grow px-6 py-3 bg-gray-700 border border-gray-600 rounded-l-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
            />
            <button
              onClick={handleSearch}
              className="bg-gradient-to-r from-orange-500 to-pink-500 text-white px-6 rounded-r-lg hover:from-orange-600 hover:to-pink-600 transition-all duration-300 flex items-center justify-center"
            >
              <FaSearch />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default SearchSection;