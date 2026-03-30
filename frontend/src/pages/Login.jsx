import React, { useState, useEffect } from 'react';
import { FaEnvelope, FaLock, FaEye, FaEyeSlash, FaGoogle, FaFacebookF, FaArrowRight } from 'react-icons/fa';
import RevealSection from '../components/ui/RevealSection';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Login = ({ onNavigateToSignup, onLoginSuccess, onNavigateToForgotPassword }) => {
  const { login, googleLogin } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: 'Umarkhan@gmail.com',
    password: 'barabandai'
  });
  const [errors, setErrors] = useState({
    email: '',
    password: ''
  });
  const [isMounted, setIsMounted] = useState(false);

  // Mount animation
  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  // Load remembered email from localStorage
  useEffect(() => {
    const remembered = localStorage.getItem('rememberMe') === 'true';
    const savedEmail = localStorage.getItem('email') || '';
    
    if (remembered && savedEmail) {
      setFormData(prev => ({ ...prev, email: savedEmail }));
      setRememberMe(true);
    }
  }, []);

  // Password visibility toggle
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  // Email validation
  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Password validation
  const validatePassword = (password) => {
    return password.length >= 6;
  };

  // Real-time validation on input change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    // Final validation
    let isValid = true;
    const newErrors = { email: '', password: '' };

    if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
      isValid = false;
    }

    if (!validatePassword(formData.password)) {
      newErrors.password = 'Password must be at least 6 characters';
      isValid = false;
    }

    if (!isValid) {
      setErrors(newErrors);
      setIsLoading(false);
      return;
    }

    // Handle "Remember Me" functionality
    if (rememberMe) {
      localStorage.setItem('rememberMe', 'true');
      localStorage.setItem('email', formData.email);
    } else {
      localStorage.removeItem('rememberMe');
      localStorage.removeItem('email');
    }

    // Mock authentication (replace with actual API call)
    if (formData.email === "admin@gmail.com" && formData.password === "BandaiAdmin2003") {
      // Admin login
      if (onLoginSuccess) {
        onLoginSuccess(true); // Pass isAdmin = true
      }
    } else {
      try {
        await login(formData.email, formData.password);
        if (onLoginSuccess) {
          onLoginSuccess(false); // Pass isAdmin = false
        }
      } catch (e) {
        showToast({ type: 'error', message: e?.message || "Invalid Email or Password" });
        setIsLoading(false);
        return;
      }
    }
    setIsLoading(false);
  };

  // Social login handlers
  const handleGoogleLogin = (e) => {
    e.preventDefault();
    setIsLoading(true);
    googleLogin("mock_google_token_for_testing")
      .then(() => {
        if (onLoginSuccess) onLoginSuccess(false);
      })
      .catch((e) => {
        showToast({ type: 'error', message: e?.message || "Google login failed" });
      })
      .finally(() => setIsLoading(false));
  };

  const handleFacebookLogin = (e) => {
    e.preventDefault();
    showToast({ type: 'info', message: 'Facebook login coming soon!' });
  };

  // Forgot password handler - Navigate to Forgot Password page
  const handleForgotPassword = (e) => {
    e.preventDefault();
    if (onNavigateToForgotPassword) {
      onNavigateToForgotPassword();
    }
  };

  // Create account handler
  const handleCreateAccount = (e) => {
    e.preventDefault();
    if (onNavigateToSignup) {
      onNavigateToSignup();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center p-4">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-gradient-to-r from-orange-500/5 to-pink-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-full blur-3xl"></div>
      </div>

      {/* Login Card */}
      <RevealSection>
        <div className="bg-gray-800/80 backdrop-blur-sm rounded-2xl shadow-2xl p-8 w-full max-w-md border border-gray-700/50">
          
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="h-16 w-16 bg-gradient-to-br from-orange-500 to-pink-500 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white text-2xl font-bold">SP</span>
              </div>
            </div>
            <h1 className="text-2xl font-bold text-orange-500 mb-2">Welcome Back</h1>
            <p className="text-gray-400">Please enter your details.</p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Email Input */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Email
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="Email"
                  className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  required
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-red-400">{errors.email}</p>
              )}
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Password
              </label>
              <div className="relative">
                <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Password"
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

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-orange-500 bg-gray-700 border-gray-600 rounded focus:ring-orange-500"
                />
                <span className="text-gray-300">Remember me</span>
              </label>
              <button
                onClick={handleForgotPassword}
                className="text-orange-500 hover:text-orange-400 hover:underline"
              >
                Forgot password?
              </button>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-orange-500 to-pink-500 text-white font-medium py-3 rounded-lg hover:from-orange-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
            >
              {isLoading ? (
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Logging in...
                </div>
              ) : (
                <div className="flex items-center justify-center">
                  <span>Login</span>
                  <FaArrowRight className="ml-2" />
                </div>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center my-6">
            <div className="flex-grow border-t border-gray-700"></div>
            <span className="mx-4 text-sm text-gray-400">Or login with</span>
            <div className="flex-grow border-t border-gray-700"></div>
          </div>

          {/* Social Login Buttons */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              onClick={handleGoogleLogin}
              className="flex items-center justify-center space-x-2 py-3 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-red-500 hover:text-red-400 transition-all duration-200"
            >
              <FaGoogle className="text-red-500" />
              <span>Google</span>
            </button>
            <button
              onClick={handleFacebookLogin}
              className="flex items-center justify-center space-x-2 py-3 rounded-lg border border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-blue-500 hover:text-blue-400 transition-all duration-200"
            >
              <FaFacebookF className="text-blue-500" />
              <span>Facebook</span>
            </button>
          </div>

          {/* Create Account Link */}
          <div className="text-center">
            <p className="text-gray-400">
              Don't have an account?{' '}
              <button
                onClick={handleCreateAccount}
                className="text-orange-500 hover:text-orange-400 font-medium hover:underline transition-colors"
              >
                Create Account
              </button>
            </p>
          </div>
        </div>
      </RevealSection>
    </div>
  );
};

export default Login;