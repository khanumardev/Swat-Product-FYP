import React, { useState } from 'react';
import { FaEdit, FaTrash, FaEye, FaStar } from 'react-icons/fa';
import { useToast } from '../../../context/ToastContext';
import { useConfirm } from '../../../context/ConfirmContext';
import { useProducts } from '../../../context/ProductContext';

const Dashboard = () => {
  const { showToast } = useToast();
  const { confirm } = useConfirm();
  const { products, updateProduct, deleteProduct, toggleFeatured } = useProducts();
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [deletingId, setDeletingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const handleEdit = (product) => {
    setEditingId(product.id);
    setEditData({ ...product });
  };

  const handleSave = async () => {
    if (editingId) {
      try {
        await updateProduct(editingId, editData);
        setEditingId(null);
        setEditData({});
      } catch (error) {
        showToast({ type: 'error', message: error?.message || 'Failed to update product' });
      }
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditData({});
  };

  const handleChange = (field, value) => {
    setEditData(prev => ({
      ...prev,
      [field]: field === 'price' || field === 'stock' ? (field === 'price' ? parseFloat(value) : parseInt(value)) : value
    }));
  };

  const handleDelete = async (productId) => {
  if (deletingId) return;
  
  const userConfirmed = await confirm({
    title: 'Delete Product',
    message: 'Are you sure you want to delete this product? This action cannot be undone.',
    confirmText: 'Yes, Delete',
    type: 'danger'
  });
  
  if (!userConfirmed) return;
  
  setDeletingId(productId);
  try {
    await deleteProduct(productId);
    // Products will be automatically updated via context
  } catch (error) {
    showToast({ type: 'error', message: error?.message || 'Could not delete product' });
  } finally {
    setDeletingId(null);
  }
};

  const handleToggleFeatured = async (productId) => {
    if (togglingId) return;
    
    setTogglingId(productId);
    try {
      await toggleFeatured(productId);
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Could not update featured status' });
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="w-full">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Dashboard</h2>
        <p className="text-gray-400">Manage all products in your inventory</p>
        <div className="mt-4 flex items-center gap-4">
          <div className="bg-gradient-to-r from-orange-500/20 to-pink-500/20 border border-orange-500/50 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Total Products</p>
            <p className="text-3xl font-bold text-orange-400">{products.length}</p>
          </div>
          <div className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 border border-blue-500/50 rounded-lg p-4">
            <p className="text-gray-400 text-sm">Featured Products</p>
            <p className="text-3xl font-bold text-blue-400">{products.filter(p => p.isFeatured).length}</p>
          </div>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-gray-800/50 rounded-2xl border border-gray-700/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700 bg-gray-800/80">
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Product</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Category</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Price</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Stock</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Featured</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-300">Actions</th>
               </tr>
            </thead>
            <tbody>
              {products.map(product => (
                <tr
                  key={product.id}
                  className="border-b border-gray-700/50 hover:bg-gray-700/30 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-10 h-10 rounded object-cover"
                        onError={(e) => { e.target.src = 'https://via.placeholder.com/100'; }}
                      />
                      <div>
                        <p className="text-white font-medium">{product.name}</p>
                        <p className="text-gray-400 text-sm">{product.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-400">{product.category}</td>
                  <td className="px-6 py-4">
                    {editingId === product.id ? (
                      <input
                        type="number"
                        value={editData.price}
                        onChange={(e) => handleChange('price', e.target.value)}
                        className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white"
                        step="0.01"
                      />
                    ) : (
                      <span className="text-orange-400 font-semibold">Rs. {product.price.toLocaleString()}</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {editingId === product.id ? (
                      <input
                        type="number"
                        value={editData.stock}
                        onChange={(e) => handleChange('stock', e.target.value)}
                        className="w-20 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white"
                      />
                    ) : (
                      <span className={product.stock > 0 ? 'text-green-400' : 'text-red-400'}>
                        {product.stock}
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={() => handleToggleFeatured(product.id)}
                      disabled={togglingId === product.id}
                      className={`p-2 rounded transition-colors ${
                        product.isFeatured
                          ? 'bg-yellow-500/20 text-yellow-400'
                          : 'bg-gray-700 text-gray-400 hover:bg-yellow-500/20 hover:text-yellow-400'
                      } ${togglingId === product.id ? 'opacity-50 cursor-wait' : ''}`}
                      title={product.isFeatured ? 'Remove from featured' : 'Mark as featured'}
                    >
                      {togglingId === product.id ? (
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-yellow-400 border-t-transparent" />
                      ) : (
                        <FaStar />
                      )}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {editingId === product.id ? (
                        <>
                          <button
                            onClick={handleSave}
                            className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 transition-colors"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancel}
                            className="px-3 py-1 bg-gray-600 text-white rounded text-sm hover:bg-gray-700 transition-colors"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleEdit(product)}
                            className="p-2 bg-blue-500/20 text-blue-400 rounded hover:bg-blue-500/30 transition-colors"
                            title="Edit"
                          >
                            <FaEdit />
                          </button>
                          <button
                            onClick={() => handleDelete(product.id)}
                            disabled={deletingId === product.id}
                            className={`p-2 bg-red-500/20 text-red-400 rounded hover:bg-red-500/30 transition-colors ${deletingId === product.id ? 'opacity-50 cursor-wait' : ''}`}
                            title="Delete"
                          >
                            {deletingId === product.id ? (
                              <div className="animate-spin rounded-full h-4 w-4 border-2 border-red-400 border-t-transparent" />
                            ) : (
                              <FaTrash />
                            )}
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {products.length === 0 && (
        <div className="text-center py-12">
          <FaEye className="text-6xl text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No products found</p>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
