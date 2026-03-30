import React, { useState } from 'react';
import { FaUserShield, FaLock, FaEye, FaEyeSlash, FaArrowRight } from 'react-icons/fa';
import RevealSection from '../components/ui/RevealSection';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Storage } from '../utils/storage';

const AdminLogin = ({ onLoginSuccess, onBackToLogin }) => {
  const { login, user } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    identifier: 'admin@example.com',  // Changed from 'username' to 'identifier'
    password: 'admin123'
  });
  const [errors, setErrors] = useState({
    identifier: '',
    password: ''
  });

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    let isValid = true;
    const newErrors = { identifier: '', password: '' };

    if (!formData.identifier) {
      newErrors.identifier = 'Email or Username is required';
      isValid = false;
    }

    if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    if (!isValid) {
      setErrors(newErrors);
      setIsLoading(false);
      return;
    }

    try {
      // Use identifier (can be email OR username)
      await login(formData.identifier, formData.password);
      
      // user may not be updated synchronously; check via localStorage auth flag + admin flag from token hydration
      const isAdmin = (user && user.is_admin) || false;
      if (!isAdmin) {
        Storage.setAdmin(false);
        showToast({ type: 'error', message: "This account is not an admin." });
        setIsLoading(false);
        return;
      }
      Storage.setAdmin(true);
      if (onLoginSuccess) onLoginSuccess(true);
    } catch (e) {
      showToast({ type: 'error', message: e?.message || "Invalid Email/Username or Password" });
      setIsLoading(false);
      return;
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-gradient-to-r from-orange-500/5 to-pink-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-full blur-3xl"></div>
      </div>

      <RevealSection>
        <div className="bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-2xl p-8 w-full max-w-md border border-gray-700/50">
          
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 bg-gradient-to-br from-orange-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <FaUserShield className="text-white text-3xl" />
              </div>
            </div>
            <h1 className="text-2xl font-bold text-orange-500 mb-2">Admin Portal</h1>
            <p className="text-gray-400">Please enter your admin credentials.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Email or Username
              </label>
              <div className="relative">
                <FaUserShield className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  name="identifier"
                  value={formData.identifier}
                  onChange={handleInputChange}
                  placeholder="admin@example.com or admin"
                  className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  required
                />
              </div>
              {errors.identifier && (
                <p className="mt-1 text-sm text-red-400">{errors.identifier}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Admin password
              </label>
              <div className="relative">
                <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Admin password"
                  className="w-full pl-10 pr-10 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  required
                />
                <button
                  type="button"
                  onClick={togglePasswordVisibility}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-orange-500"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-400">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-medium py-3 rounded-lg hover:from-orange-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 mt-6"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Logging in...
                </div>
              ) : (
                <div className="flex items-center justify-center">
                  <span>Access Dashboard</span>
                  <FaArrowRight className="ml-2" />
                </div>
              )}
            </button>
          </form>
          
          <div className="text-center mt-6">
            <button
              onClick={onBackToLogin}
              className="text-gray-400 hover:text-white text-sm transition-colors"
            >
              Not an admin? Back to User Login
            </button>
          </div>
        </div>
      </RevealSection>
    </div>
  );
};

export default AdminLogin;