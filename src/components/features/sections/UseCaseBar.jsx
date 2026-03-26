import React from 'react';

const UseCaseBar = ({ useCases, activeUseCase, onUseCaseClick }) => {
  return (
    <section className="bg-gradient-to-r from-gray-800 to-gray-900 py-4 animate-slide-in-left">
      <div className="container mx-auto px-4">
        <h2 className="text-lg font-semibold text-orange-400 mb-3">Shop by Purpose</h2>
        <div className="flex flex-wrap gap-2">
          {useCases.map(useCase => (
            <button
              key={useCase.id}
              onClick={() => onUseCaseClick(useCase.id)}
              className={`px-4 py-2 rounded-lg transition-all duration-300 flex items-center gap-2 ${activeUseCase === useCase.id ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg scale-105' : 'bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white'}`}
            >
              <span className="text-lg">{useCase.icon}</span>
              <span>{useCase.label}</span>
            </button>
          ))}
          {activeUseCase && (
            <button
              onClick={() => onUseCaseClick(null)}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-500 text-gray-300 hover:text-white rounded-lg transition-all duration-300"
            >
              Clear Filter
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default UseCaseBar;