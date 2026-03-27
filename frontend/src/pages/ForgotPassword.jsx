import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope } from 'react-icons/fa';
import RevealSection from '../components/ui/RevealSection';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setTimeout(() => {
      setIsSubmitted(true);
    }, 1500);
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900 px-4">
        <RevealSection>
          <div className="bg-gray-800 rounded-xl shadow-2xl p-8 w-full max-w-md text-center">
            <div className="text-green-500 text-5xl mb-4">✓</div>
            <h1 className="text-2xl font-bold text-white mb-4">Check Your Email</h1>
            <p className="text-gray-400 mb-6">
              We've sent password reset instructions to {email}
            </p>
            <button
              onClick={() => setIsSubmitted(false)}
              className="w-full bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors mb-4"
            >
              Resend Instructions
            </button>
            <Link to="/login" className="text-primary-500 hover:text-primary-400">
              ← Back to Login
            </Link>
          </div>
        </RevealSection>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-900 px-4">
      <RevealSection>
        <div className="bg-gray-800 rounded-xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-primary-500 mb-2">Forgot Password?</h1>
            <p className="text-gray-400">Enter your email to reset your password</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-300 mb-1">
                Email
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full pl-10 pr-4 py-3 bg-gray-700 border border-gray-600 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-white placeholder-gray-400"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition-colors mb-4"
            >
              Send Reset Instructions
            </button>
          </form>

          <p className="text-center text-gray-400 text-sm">
            Remember your password?{' '}
            <Link to="/login" className="text-primary-500 hover:text-primary-400">
              Back to Login
            </Link>
          </p>
        </div>
      </RevealSection>
    </div>
  );
};

export default ForgotPassword;