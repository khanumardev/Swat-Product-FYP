import React, { useState, useEffect } from 'react';
import { FaUser, FaEnvelope, FaLock, FaEye, FaEyeSlash, FaGoogle, FaFacebookF, FaArrowLeft, FaCheck } from 'react-icons/fa';
import RevealSection from '../components/ui/RevealSection';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const Signup = ({ onNavigateToLogin, onSignupSuccess  }) => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isMounted, setIsMounted] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  // Mount animation
  useEffect(() => {
    setIsMounted(true);
    return () => setIsMounted(false);
  }, []);

  // Password visibility toggles
  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  const toggleConfirmPasswordVisibility = () => {
    setShowConfirmPassword(!showConfirmPassword);
  };

  // Form validation
  const validateForm = () => {
    const { name, email, password, confirmPassword } = formData;

    // Check empty fields
    if (!name || !email || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return false;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please enter a valid email address');
      return false;
    }

    // Password length validation
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return false;
    }

    // Password match validation
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return false;
    }

    // Terms agreement validation
    if (!agreeTerms) {
      setError('You must agree to the terms and conditions');
      return false;
    }

    setError('');
    return true;
  };

  // Handle input changes
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when user starts typing
    if (error) {
      setError('');
    }
  };

  // Form submission with animation
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      await register(formData.name, formData.email, formData.password);

      if (onSignupSuccess) {
        onSignupSuccess();
      }
      if (onNavigateToLogin) {
        onNavigateToLogin();
      }

      // Reset form
      setFormData({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
      });
      setAgreeTerms(false);
    } catch (e) {
      setError(e?.message || 'Signup failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // Social signup handlers
  const handleGoogleSignup = (e) => {
    e.preventDefault();
    showToast({ type: 'info', message: 'Please use Google login on the Login page.' });
  };

  const handleFacebookSignup = (e) => {
    e.preventDefault();
    showToast({ type: 'info', message: 'Facebook sign up coming soon!' });
  };

  // Login navigation handler
  const handleLoginRedirect = (e) => {
    e.preventDefault();
    if (onNavigateToLogin) {
      onNavigateToLogin();
    }
  };

  // Terms links handlers
  const handleTermsClick = (e, type) => {
    e.preventDefault();
    showToast({ type: 'info', message: `${type} page coming soon!` });
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4 animate-fade-in">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 right-1/4 w-64 h-64 bg-gradient-to-r from-orange-500/5 to-pink-500/5 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/4 left-1/4 w-64 h-64 bg-gradient-to-r from-green-500/5 to-cyan-500/5 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Signup Card with slide-up animation */}
      <RevealSection>
        <div className={`bg-gray-800/90 backdrop-blur-sm rounded-2xl shadow-2xl p-8 w-full max-w-md border border-gray-700/50 transform transition-all duration-700 ${isMounted ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'} hover-lift`}>
          
          {/* Header with animation */}
          <div className="text-center mb-8 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="flex justify-center mb-4 animate-bounce-slow">
              <div className="h-20 w-20 bg-gradient-to-br from-orange-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-2xl hover:scale-110 transition-transform duration-300">
                <span className="text-white text-3xl font-bold">SP</span>
              </div>
            </div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent mb-2 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              Create Your Account
            </h1>
            <p className="text-gray-400 animate-slide-up" style={{ animationDelay: '0.3s' }}>Join us to start shopping</p>
          </div>

          {/* Error Message with animation */}
          {error && (
            <div className={`mb-4 p-3 bg-red-900/30 border border-red-700 rounded-xl animate-slide-right ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '0.4s' }}>
              <p className="text-red-400 text-sm flex items-center">
                <FaCheck className="mr-2" />
                {error}
              </p>
            </div>
          )}

          {/* Signup Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Name Input with animation */}
            <div className={`relative animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '0.5s' }}>
              <FaUser className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Full Name"
                className="w-full pl-10 pr-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 hover:border-orange-500/50"
                required
              />
            </div>

            {/* Email Input with animation */}
            <div className={`relative animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '0.6s' }}>
              <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Email"
                className="w-full pl-10 pr-4 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 hover:border-orange-500/50"
                required
              />
            </div>

            {/* Password Input with animation */}
            <div className={`relative animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '0.7s' }}>
              <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                placeholder="Password"
                className="w-full pl-10 pr-10 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 hover:border-orange-500/50"
                required
              />
              <button
                type="button"
                onClick={togglePasswordVisibility}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-orange-500 transition-colors hover:scale-110"
              >
                {showPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            {/* Confirm Password Input with animation */}
            <div className={`relative animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '0.8s' }}>
              <FaLock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleInputChange}
                placeholder="Confirm Password"
                className="w-full pl-10 pr-10 py-3 bg-gray-700/50 border border-gray-600 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent transition-all duration-300 hover:border-orange-500/50"
                required
              />
              <button
                type="button"
                onClick={toggleConfirmPasswordVisibility}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-orange-500 transition-colors hover:scale-110"
              >
                {showConfirmPassword ? <FaEyeSlash /> : <FaEye />}
              </button>
            </div>

            {/* Terms Agreement with animation */}
            <div className={`flex items-start space-x-3 mt-6 animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '0.9s' }}>
              <input
                type="checkbox"
                id="agree-terms"
                checked={agreeTerms}
                onChange={(e) => setAgreeTerms(e.target.checked)}
                className="mt-1 w-4 h-4 text-orange-500 bg-gray-700 border-gray-600 rounded focus:ring-orange-500 transition-all hover:scale-110"
                required
              />
              <label htmlFor="agree-terms" className="text-sm text-gray-300">
                I agree to the{' '}
                <button
                  onClick={(e) => handleTermsClick(e, 'Terms of Service')}
                  className="text-orange-500 hover:text-orange-400 hover:underline transition-colors"
                >
                  Terms of Service
                </button>{' '}
                and{' '}
                <button
                  onClick={(e) => handleTermsClick(e, 'Privacy Policy')}
                  className="text-orange-500 hover:text-orange-400 hover:underline transition-colors"
                >
                  Privacy Policy
                </button>
              </label>
            </div>

            {/* Signup Button with animation */}
            <div className={`animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '1s' }}>
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full mt-4 bg-gradient-to-r from-orange-500 to-pink-500 text-white font-medium py-3 rounded-xl hover:from-orange-600 hover:to-pink-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 focus:ring-offset-gray-800 transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-[1.02] active:scale-95 ${isLoading ? 'opacity-90 cursor-not-allowed' : ''}`}
              >
                {isLoading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Creating Account...
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <FaCheck className="mr-2" />
                    Create Account
                  </div>
                )}
              </button>
            </div>
          </form>

          {/* Divider with animation */}
          <div className={`flex items-center my-6 animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '1.1s' }}>
            <div className="flex-grow border-t border-gray-700"></div>
            <span className="mx-4 text-sm text-gray-400">Or sign up with</span>
            <div className="flex-grow border-t border-gray-700"></div>
          </div>

          {/* Social Signup Buttons with animation */}
          <div className={`grid grid-cols-2 gap-3 mb-6 animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '1.2s' }}>
            <button
              onClick={handleGoogleSignup}
              className="flex items-center justify-center space-x-2 py-3 rounded-xl border border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-red-500 hover:text-red-400 transition-all duration-300 hover:scale-[1.02] active:scale-95 group"
            >
              <FaGoogle className="text-red-500 group-hover:scale-110 transition-transform" />
              <span>Google</span>
            </button>
            <button
              onClick={handleFacebookSignup}
              className="flex items-center justify-center space-x-2 py-3 rounded-xl border border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-blue-500 hover:text-blue-400 transition-all duration-300 hover:scale-[1.02] active:scale-95 group"
            >
              <FaFacebookF className="text-blue-500 group-hover:scale-110 transition-transform" />
              <span>Facebook</span>
            </button>
          </div>

          {/* Login Link with animation */}
          <div className={`text-center animate-slide-up ${isMounted ? 'opacity-100' : 'opacity-0'}`} style={{ animationDelay: '1.3s' }}>
            <p className="text-gray-400">
              Already have an account?{' '}
              <button
                onClick={handleLoginRedirect}
                className="text-orange-500 hover:text-orange-400 font-medium hover:underline transition-colors group inline-flex items-center hover:scale-105"
              >
                <FaArrowLeft className="mr-1 group-hover:-translate-x-1 transition-transform" />
                Login
              </button>
            </p>
          </div>
        </div>
      </RevealSection>

      {/* Floating elements */}
      <div className="fixed bottom-8 left-8 text-gray-500 text-sm animate-fade-in" style={{ animationDelay: '1.5s' }}>
        Join our community today
      </div>
      <div className="fixed bottom-8 right-8 text-gray-500 text-sm animate-fade-in" style={{ animationDelay: '1.7s' }}>
        Start your shopping journey
      </div>
    </div>
  );
};

export default Signup;