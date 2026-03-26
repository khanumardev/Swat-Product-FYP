import React, { useState, useEffect, useCallback } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

const CategoriesCarousel = ({ categories, onCategorySelect }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [visibleCount, setVisibleCount] = useState(4);
  const [selectedCategory, setSelectedCategory] = useState(null);

  const updateVisibleCount = useCallback(() => {
    if (window.innerWidth < 640) setVisibleCount(1);
    else if (window.innerWidth < 768) setVisibleCount(2);
    else if (window.innerWidth < 1024) setVisibleCount(3);
    else setVisibleCount(4);
  }, []);

  useEffect(() => {
    updateVisibleCount();
    window.addEventListener('resize', updateVisibleCount);
    return () => window.removeEventListener('resize', updateVisibleCount);
  }, [updateVisibleCount]);

  const totalSlides = Math.ceil(categories.length / visibleCount);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  };

  const handleCategoryClick = (categoryName) => {
    setSelectedCategory(categoryName);
    if (onCategorySelect) {
      onCategorySelect(categoryName.toLowerCase());
    }
  };

  return (
    <section className="py-12 bg-gray-800/50 animate-slide-in-right">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          {selectedCategory && (
            <button
              onClick={() => {
                setSelectedCategory(null);
                if (onCategorySelect) onCategorySelect('all');
              }}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition"
            >
              Clear Category
            </button>
          )}
        </div>
        
        <div className="relative">
          <button
            onClick={prevSlide}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 bg-gradient-to-r from-orange-500 to-pink-500 text-white w-10 h-10 rounded-full flex items-center justify-center z-10 hover:scale-110 transition-all duration-300 shadow-lg"
          >
            <FaChevronLeft />
          </button>
          
          <div className="overflow-hidden">
            <div 
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${currentSlide * 100}%)` }}
            >
              {categories.map((category, index) => (
                <div 
                  key={category.id}
                  className="w-full flex-shrink-0 px-2"
                  style={{ width: `${100 / visibleCount}%` }}
                >
                  <button
                    onClick={() => handleCategoryClick(category.name)}
                    className={`w-full bg-gray-700 rounded-xl overflow-hidden transition-all duration-300 shadow-lg hover:shadow-2xl group cursor-pointer ${selectedCategory === category.name ? 'ring-2 ring-orange-500 scale-105' : 'hover:scale-105'}`}
                  >
                    <div className="h-48 overflow-hidden">
                      <img 
                        src={category.image} 
                        alt={category.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-4">
                      <h3 className="text-lg font-semibold text-orange-400 mb-1">{category.name}</h3>
                      <p className="text-gray-300 text-sm">{category.description}</p>
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
          
          <button
            onClick={nextSlide}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 bg-gradient-to-r from-orange-500 to-pink-500 text-white w-10 h-10 rounded-full flex items-center justify-center z-10 hover:scale-110 transition-all duration-300 shadow-lg"
          >
            <FaChevronRight />
          </button>
        </div>
        
        <div className="flex justify-center mt-6 gap-2">
          {Array.from({ length: totalSlides }).map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-3 h-3 rounded-full transition-all ${index === currentSlide ? 'bg-orange-500 scale-125' : 'bg-gray-600 hover:bg-gray-500'}`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default CategoriesCarousel;