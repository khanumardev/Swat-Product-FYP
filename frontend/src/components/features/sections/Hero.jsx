import React from 'react';

const Hero = () => {
  return (
    <section className="relative bg-gradient-to-r from-orange-500 to-pink-500 py-16 md:py-20 overflow-hidden">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-64 h-64 bg-white rounded-full -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-white rounded-full translate-x-1/2 translate-y-1/2"></div>
      </div>
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-4 animate-slide-up">
            Discover the Best Deals
          </h2>
          <p className="text-xl md:text-2xl mb-8 opacity-90 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            Shop the latest trends in electronics, fashion, and more.
          </p>
          <a 
            href="#our-products"
            className="inline-block bg-gray-900 hover:bg-gray-800 text-white px-8 py-3 rounded-lg text-lg font-semibold transition-all duration-300 hover:scale-105 shadow-2xl hover:shadow-3xl animate-slide-up"
            style={{ animationDelay: '0.4s' }}
          >
            Shop Now
          </a>
        </div>
      </div>
    </section>
  );
};

export default Hero;