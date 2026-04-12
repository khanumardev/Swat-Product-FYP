import React, { useState } from 'react';
import { FaPlus, FaImage, FaUpload, FaLink } from 'react-icons/fa';
import { useProducts } from '../../../context/ProductContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { useToast } from '../../../context/ToastContext';

const AddProduct = () => {
  const { addProduct } = useProducts();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  
  // Image source type: 'url' or 'file'
  const [imageSourceType, setImageSourceType] = useState('url');
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  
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

  // Compress image before converting to base64
  const compressImage = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          // Set max dimensions (800x800)
          let width = img.width;
          let height = img.height;
          const maxSize = 800;
          
          if (width > height && width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          } else if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
          
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          
          // Compress as JPEG with 0.7 quality
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.7);
          resolve(compressedDataUrl);
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  };

  // Handle file selection
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        showToast({ type: 'error', message: 'File size must be less than 5MB' });
        return;
      }
      
      // Check file type
      if (!file.type.startsWith('image/')) {
        showToast({ type: 'error', message: 'Please select an image file' });
        return;
      }
      
      setSelectedFile(file);
      setIsUploading(true);
      
      try {
        // Compress and convert to base64
        const compressedBase64 = await compressImage(file);
        setImagePreview(compressedBase64);
        setFormData(prev => ({ ...prev, image: compressedBase64 }));
      } catch (error) {
        console.error('Image compression error:', error);
        showToast({ type: 'error', message: 'Failed to process image' });
      } finally {
        setIsUploading(false);
      }
    }
  };

  // Switch to URL input mode
  const switchToUrlMode = () => {
    setImageSourceType('url');
    setSelectedFile(null);
    setImagePreview('');
    setFormData(prev => ({ ...prev, image: '' }));
  };

  // Switch to File upload mode
  const switchToFileMode = () => {
    setImageSourceType('file');
    setFormData(prev => ({ ...prev, image: '' }));
    setImagePreview('');
    setSelectedFile(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate image based on source type
    if (imageSourceType === 'url' && !formData.image) {
      setMessage('Please enter an image URL or upload a file');
      return;
    }
    if (imageSourceType === 'file' && !formData.image && !imagePreview) {
      setMessage('Please select an image file or enter a URL');
      return;
    }

    if (!formData.name || !formData.price || !formData.stock) {
      setMessage('Please fill in all required fields');
      return;
    }

    const purposeString = formData.tags.join(', ');
    
    try {
      await addProduct({
        ...formData,
        purpose: purposeString
      });
      
      setMessage('Product added successfully!');
      showToast({ type: 'success', message: 'Product added successfully!' });
      setTimeout(() => setMessage(''), 3000);
      
      // Reset form
      setFormData(initialFormState);
      setSelectedFile(null);
      setImagePreview('');
      setImageSourceType('url');
      
    } catch (error) {
      console.error('Add product error:', error);
      setMessage('Error adding product. Please try again.');
      showToast({ type: 'error', message: error?.message || 'Error adding product' });
    }
  };

  const handleDiscard = async () => {
    const isDirty = formData.name || formData.price || formData.image || formData.description || selectedFile;

    if (!isDirty) {
      setFormData(initialFormState);
      setSelectedFile(null);
      setImagePreview('');
      setImageSourceType('url');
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
      setSelectedFile(null);
      setImagePreview('');
      setImageSourceType('url');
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

          {/* Image Upload Section - Toggle between URL and File */}
          <div>
            <label className="block text-sm font-semibold text-gray-300 mb-3">Product Image *</label>
            
            {/* Toggle Buttons */}
            <div className="flex gap-3 mb-4">
              <button
                type="button"
                onClick={switchToUrlMode}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  imageSourceType === 'url'
                    ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <FaLink />
                Image URL
              </button>
              <button
                type="button"
                onClick={switchToFileMode}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                  imageSourceType === 'file'
                    ? 'bg-gradient-to-r from-orange-500 to-pink-500 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                <FaUpload />
                Upload File
              </button>
            </div>

            {/* URL Input */}
            {imageSourceType === 'url' && (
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
            )}

            {/* File Upload */}
            {imageSourceType === 'file' && (
              <div className="space-y-3">
                <div className="flex gap-2 items-center">
                  <label className="flex-1 cursor-pointer">
                    <div className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition flex items-center justify-between">
                      <span>{selectedFile ? selectedFile.name : 'Choose an image file'}</span>
                      <FaUpload className="text-orange-400" />
                    </div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>
                {isUploading && (
                  <div className="text-center py-4">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto"></div>
                    <p className="text-gray-400 mt-2">Processing image...</p>
                  </div>
                )}
                {imagePreview && !isUploading && (
                  <div className="flex justify-center">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-32 h-32 rounded-lg object-cover border border-gray-600"
                    />
                  </div>
                )}
                <p className="text-gray-500 text-xs">
                  Supported formats: JPG, PNG, GIF, WEBP. Max size: 5MB
                </p>
              </div>
            )}
          </div>

          {/* Brand */}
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

          {/* Description */}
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

          {/* Tags */}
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

          {/* Action Buttons */}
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
              disabled={isUploading}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-500 text-white rounded-lg font-semibold hover:from-orange-600 hover:to-pink-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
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