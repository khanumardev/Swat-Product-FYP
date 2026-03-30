import React, { useState, useEffect } from 'react';
import { FaSave, FaLock, FaUser, FaEye, FaEyeSlash } from 'react-icons/fa';
import { fetchApi } from "../utils/api";

const AdminSettings = ({ onLogout }) => {
  // Profile State
  const [username, setUsername] = useState('');
  const [originalUsername, setOriginalUsername] = useState('');
  
  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // UI States
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  
  // Show/hide password states
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const data = await fetchApi('admin/settings', { method: 'GET' });
      if (data) {
        setUsername(data.username || '');
        setOriginalUsername(data.username || '');
      }
    } catch (err) {
      setError(err?.message || 'Failed to fetch admin settings');
    }
  };

  const handleSaveAll = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    
    // Track what needs to be updated
    const hasUsernameChanged = username.trim() !== originalUsername;
    const isPasswordUpdateRequested = currentPassword || newPassword || confirmPassword;
    
    // Validate username
    if (hasUsernameChanged && !username.trim()) {
      setError('Username cannot be empty');
      return;
    }
    
    // Validate password if requested
    if (isPasswordUpdateRequested) {
      if (!currentPassword || !newPassword || !confirmPassword) {
        setError('All password fields are required to change password');
        return;
      }
      
      if (newPassword !== confirmPassword) {
        setError('New passwords do not match');
        return;
      }
      
      if (newPassword.length < 6) {
        setError('New password must be at least 6 characters');
        return;
      }
    }
    
    // If nothing to update
    if (!hasUsernameChanged && !isPasswordUpdateRequested) {
      setError('No changes to save');
      return;
    }
    
    setLoading(true);
    
    try {
      // First update username if changed
      if (hasUsernameChanged) {
        await fetchApi('admin/settings', {
          method: 'PUT',
          body: { username: username.trim() }
        });
        setOriginalUsername(username.trim());
        setMessage('Username updated successfully!');
      }
      
      // Then update password if requested
      if (isPasswordUpdateRequested) {
        await fetchApi('admin/change-password', {
          method: 'PUT',
          body: { 
            current_password: currentPassword, 
            new_password: newPassword 
          }
        });
        
        // Clear password fields after successful change
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        
        setMessage('Password changed successfully! Logging out...');
        
        // Logout after 2 seconds
        setTimeout(() => {
          if (onLogout) onLogout();
        }, 2000);
        return;
      }
      
      // If only username changed, show success message and clear after 3 seconds
      if (hasUsernameChanged && !isPasswordUpdateRequested) {
        setTimeout(() => setMessage(''), 3000);
      }
      
    } catch (err) {
      setError(err?.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto space-y-8">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white mb-2">Admin Settings</h2>
        <p className="text-gray-400">Manage your admin profile and security</p>
      </div>

      {/* Single Card for all settings */}
      <div className="bg-gray-800/50 rounded-2xl border border-gray-700/50 p-8 shadow-xl">
        <div className="flex items-center gap-3 mb-8 pb-4 border-b border-gray-700">
          <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-xl">
            <FaUser className="text-orange-400 text-2xl" />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-white">Admin Profile</h3>
            <p className="text-gray-400 text-sm">Update your username and/or password</p>
          </div>
        </div>

        {/* Messages */}
        {message && (
          <div className="mb-4 p-3 bg-green-500/20 border border-green-500/30 text-green-400 rounded-lg text-sm">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 bg-red-500/20 border border-red-500/30 text-red-400 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSaveAll} className="space-y-6">
          {/* Username Field */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-orange-500 transition-colors"
              placeholder="Enter admin username"
            />
            <p className="text-gray-500 text-xs mt-1">
              {originalUsername !== username ? '⚠️ Username changed - click Save to apply' : 'Leave as is to keep current username'}
            </p>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-700"></div>
            </div>
            <div className="relative flex justify-center">
              <span className="px-4 bg-gray-800/50 text-gray-500 text-sm">Change Password (Optional)</span>
            </div>
          </div>

          {/* Current Password */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-orange-500 transition-colors pr-12"
                placeholder="Enter current password (required to change password)"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white transition"
              >
                {showCurrentPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              New Password
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-orange-500 transition-colors pr-12"
                placeholder="Enter new password (min 6 characters)"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white transition"
              >
                {showNewPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-700/50 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-orange-500 transition-colors pr-12"
                placeholder="Confirm new password"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-white transition"
              >
                {showConfirmPassword ? <FaEyeSlash size={20} /> : <FaEye size={20} />}
              </button>
            </div>
            <p className="text-gray-500 text-xs mt-1">Leave password fields empty to keep current password</p>
          </div>

          {/* Single Save Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white disabled:opacity-50"
          >
            <FaSave />
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default AdminSettings;