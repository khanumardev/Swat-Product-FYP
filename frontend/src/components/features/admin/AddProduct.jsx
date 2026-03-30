import React, { useState } from 'react';
import { FaPlus, FaImage } from 'react-icons/fa';
import { useProducts } from '../../../context/ProductContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { useToast } from '../../../context/ToastContext';

const AddProduct = () => {
  const { addProduct } = useProducts();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const initialFormState = {
    name: '',
    price: '',
    stock: '',
    category: 'electronics',
    image: '',
    brand: '',
    description: '',
    tags: []
  };
  const [formData, setFormData] = useState(initialFormState);
  const [message, setMessage] = useState('');

  const categories = ['electronics', 'clothing', 'accessories', 'home', 'stationery'];
  const availableTags = ['gaming', 'office', 'student', 'programmer', 'traveling', 'videoEditing'];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleTagChange = (tag) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.includes(tag)
        ? prev.tags.filter(t => t !== tag)
        : [...prev.tags, tag]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Validation
    if (!formData.name || !formData.price || !formData.stock || !formData.image) {
      setMessage('Please fill in all required fields');
      return;
    }

    // Convert tags array to comma-separated string for purpose field
    const purposeString = formData.tags.join(', ');

    try {
      addProduct({
        ...formData,
        purpose: purposeString  // Add purpose field for Shop by Purpose
      });
      setMessage('Product added successfully!');
      setTimeout(() => setMessage(''), 3000);
      setFormData({
        name: '',
        price: '',
        stock: '',
        category: 'electronics',
        image: '',
        brand: '',
        description: '',
        tags: []
      });
    } catch (error) {
      setMessage('Error adding product. Please try again.');
    }
  };

  const handleDiscard = async () => {
    // Only confirm if some data is entered
    const isDirty = formData.name || formData.price || formData.image || formData.description;
    
    if (!isDirty) {
      setFormData(initialFormState);
      return;
    }

    const userConfirmed = await confirm({
      title: 'Discard Changes',
      message: 'Are you sure you want to discard all changes? This form will be cleared.',
      confirmText: 'Yes, Discard',
      type: 'warning'
    });

    if (userConfirmed) {
      setFormData(initialFormState);
      showToast({ type: 'info', message: 'Form cleared' });
    }
  };

  return (
    <div className="w-full max-w-4xl">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Add New Product</h2>
        <p className="text-gray-400">Create a new product in your inventory</p>
      </div>

      <div className="bg-gray-800/50 rounded-2xl border border-gray-700/50 p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Success/Error Message */}
          {message && (
            <div className={`p-4 rounded-lg ${message.includes('successfully') ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'bg-red-500/20 text-red-400 border border-red-500/50'}`}>
              {message}
            </div>
          )}

          {/* Product Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">Product Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition"
              placeholder="Enter product name"
            />
          </div>

          {/* Price and Stock Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">Price (Rs.) *</label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition"
                placeholder="0"
                step="0.01"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">Stock *</label>
              <input
                type="number"
                name="stock"
                value={formData.stock}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition"
                placeholder="0"
              />
            </div>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-orange-500 transition"
            >
              {categories.map(cat => (
                <option key={cat} value={cat} className="bg-gray-800">{cat}</option>
              ))}
            </select>
          </div>

          {/* Image URL */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">Image URL *</label>
            <div className="flex gap-2">
              <input
                type="text"
                name="image"
                value={formData.image}
                onChange={handleChange}
                className="flex-1 px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition"
                placeholder="https://example.com/image.jpg"
              />
              {formData.image && (
                <img
                  src={formData.image}
                  alt="Preview"
                  className="w-16 h-16 rounded object-cover border border-gray-600"
                  onError={(e) => { e.target.src = 'https://via.placeholder.com/100'; }}
                />
              )}
            </div>
          </div>

          {/* Brand and Description */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-gray-300 mb-2">Brand</label>
              <input
                type="text"
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition"
                placeholder="Brand name"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-2">Description</label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition resize-none"
              placeholder="Product description..."
            />
          </div>

          {/* Tags - Shop by Purpose */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-3">Shop by Purpose (Tags)</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {availableTags.map(tag => (
                <label key={tag} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.tags.includes(tag)}
                    onChange={() => handleTagChange(tag)}
                    className="w-4 h-4 accent-orange-500"
                  />
                  <span className="text-gray-300 capitalize">{tag}</span>
                </label>
              ))}
            </div>
            <p className="text-gray-500 text-xs mt-2">
              Selected: {formData.tags.length > 0 ? formData.tags.join(', ') : 'None'}
            </p>
          </div>

          {/* Submit Button */}
          <div className="flex gap-4 pt-6 border-t border-gray-700">
            <button
              type="button"
              onClick={handleDiscard}
              className="px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-all"
            >
              Discard Changes
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg font-semibold hover:from-orange-600 hover:to-pink-600 transition-all flex items-center justify-center gap-2"
            >
              <FaPlus />
              Add Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProduct;