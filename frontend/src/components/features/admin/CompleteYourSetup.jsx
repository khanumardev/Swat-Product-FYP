import React, { useState } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import { useProducts } from '../../../context/ProductContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { useToast } from '../../../context/ToastContext';

const CompleteYourSetup = () => {
  const { products, addCompleteSetupItem, removeCompleteSetupItem, fetchProducts } = useProducts();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const [selectedMainProduct, setSelectedMainProduct] = useState(null);
  const [formData, setFormData] = useState({
    relatedProductId: ''
  });
  const [message, setMessage] = useState('');

  const mainProduct = selectedMainProduct ? products.find(p => p.id === selectedMainProduct) : null;
  const currentSetupItems = mainProduct?.completeSetupItems || [];

  const handleSelectMainProduct = (productId) => {
    setSelectedMainProduct(productId);
    setFormData({ relatedProductId: '' });
    setMessage('');
  };

  const handleAddRelated = async (e) => {
    e.preventDefault();
  
    if (!selectedMainProduct) {
      setMessage('Please select a main product first');
      return;
    }
  
    if (!formData.relatedProductId) {
      setMessage('Please select a related product');
      return;
    }
  
    const relatedProduct = products.find(p => p.id === parseInt(formData.relatedProductId));
    if (!relatedProduct) {
      setMessage('Invalid product selected');
      return;
    }
  
    // Check if already added
    if (currentSetupItems.some(item => item.id === relatedProduct.id)) {
      setMessage('This product is already in the setup');
      return;
    }
  
    console.log('Adding setup item:', {
      mainProductId: selectedMainProduct,
      mainProductName: mainProduct?.name,
      setupItem: {
        id: relatedProduct.id,
        name: relatedProduct.name,
        price: relatedProduct.price
      }
    });
  
    try {
      await addCompleteSetupItem(selectedMainProduct, {
        id: relatedProduct.id,
        name: relatedProduct.name,
        price: relatedProduct.price,
        stock: relatedProduct.stock,
        image: relatedProduct.image_url || 'https://via.placeholder.com/100',
        category: relatedProduct.category
      });
      
      // Refresh the product list
      await fetchProducts();
      
      // Log the current product state after adding
      const updatedProduct = products.find(p => p.id === selectedMainProduct);
      console.log('After adding - Product setup items:', updatedProduct?.completeSetupItems);
      
      setMessage('Product added to setup!');
      setFormData({ relatedProductId: '' });
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      console.error('Error adding setup item:', error);
      setMessage(error?.message || 'Error adding product to setup');
    }
  };

  const handleRemoveRelated = async (item) => {
    const userConfirmed = await confirm({
      title: 'Remove Setup Item',
      message: `Are you sure you want to remove "${item.name}" from this setup?`,
      confirmText: 'Yes, Remove',
      type: 'danger'
    });

    if (!userConfirmed) return;

    try {
      await removeCompleteSetupItem(selectedMainProduct, item.id);
      await fetchProducts();
      showToast({ type: 'success', message: 'Item removed from setup' });
    } catch (error) {
      showToast({ type: 'error', message: 'Error removing item' });
    }
  };

  const availableRelatedProducts = products.filter(p => p.id !== selectedMainProduct);

  return (
    <div className="w-full max-w-6xl">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Complete Your Setup</h2>
        <p className="text-gray-400">Manage related products for each item</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Step 1: Select Main Product */}
        <div className="lg:col-span-2">
          <div className="bg-gray-800/50 rounded-2xl border border-gray-700/50 p-6">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white text-sm font-bold">1</span>
              Select Main Product
            </h3>

            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {products.map(product => (
                <button
                  key={product.id}
                  onClick={() => handleSelectMainProduct(product.id)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all flex items-center gap-4 ${
                    selectedMainProduct === product.id
                      ? 'bg-orange-500/20 border-orange-500'
                      : 'bg-gray-700/50 border-gray-600 hover:border-orange-500/50'
                  }`}
                >
                  <img
                    src={product.image_url || 'https://via.placeholder.com/100'}
                    alt={product.name}
                    className="w-12 h-12 rounded object-cover"
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/100'; }}
                  />
                  <div className="flex-1">
                    <p className="text-white font-semibold">{product.name}</p>
                    <p className="text-gray-400 text-sm">{product.category}</p>
                  </div>
                  <span className="text-orange-400 font-bold">Rs. {product.price.toLocaleString()}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 2: Add Related Products */}
        <div>
          <div className="bg-gray-800/50 rounded-2xl border border-gray-700/50 p-6 sticky top-6">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-8 h-8 bg-pink-500 rounded-full flex items-center justify-center text-white text-sm font-bold">2</span>
              Add Related
            </h3>

            {mainProduct ? (
              <div className="space-y-4">
                {message && (
                  <div className={`p-3 rounded-lg text-sm ${message.includes('Error') || message.includes('already') ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
                    {message}
                  </div>
                )}

                <div>
                  <label className="block text-sm text-gray-300 mb-2">Product:</label>
                  <select
                    value={formData.relatedProductId}
                    onChange={(e) => setFormData({ relatedProductId: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-orange-500"
                  >
                    <option value="">Select a product...</option>
                    {availableRelatedProducts.map(product => (
                      <option key={product.id} value={product.id} className="bg-gray-800">
                        {product.name} - Rs. {product.price}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  onClick={handleAddRelated}
                  className="w-full px-4 py-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg font-semibold hover:from-orange-600 hover:to-pink-600 transition-all flex items-center justify-center gap-2"
                >
                  <FaPlus />
                  Add
                </button>
              </div>
            ) : (
              <p className="text-gray-400 text-center py-8">Select a main product to begin</p>
            )}
          </div>
        </div>
      </div>

      {/* Current Setup Items */}
      {mainProduct && (
        <div className="mt-8">
          <div className="bg-gray-800/50 rounded-2xl border border-gray-700/50 p-6">
            <h3 className="text-xl font-bold text-white mb-4">
              {mainProduct.name}'s Setup Items ({currentSetupItems.length})
            </h3>

            {currentSetupItems.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {currentSetupItems.map(item => (
                  <div
                    key={item.id}
                    className="bg-gray-700/50 rounded-lg p-4 border border-gray-600 hover:border-orange-500/50 transition-all"
                  >
                    <div className="flex gap-3 mb-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 rounded object-cover"
                        onError={(e) => { e.target.src = 'https://via.placeholder.com/100'; }}
                      />
                      <div className="flex-1">
                        <p className="text-white font-semibold">{item.name}</p>
                        <p className="text-gray-400 text-sm">{item.category}</p>
                        <p className="text-orange-400 font-bold">Rs. {item.price.toLocaleString()}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleRemoveRelated(item)}
                      className="w-full px-3 py-2 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 transition-colors text-sm font-medium flex items-center justify-center gap-2"
                    >
                      <FaTrash className="text-xs" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-400 text-center py-8">No setup items added yet</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompleteYourSetup;
