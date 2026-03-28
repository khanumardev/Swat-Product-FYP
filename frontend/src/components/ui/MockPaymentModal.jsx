import React, { useState } from 'react';
import { FaWallet, FaTimes, FaSpinner } from 'react-icons/fa';

const MockPaymentModal = ({ isOpen, onClose, onSuccess, amount, method }) => {
  const [processing, setProcessing] = useState(false);

  if (!isOpen) return null;

  const handlePay = async () => {
    setProcessing(true);
    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    setProcessing(false);
    onSuccess();
    onClose();
  };

  const getMethodIcon = () => {
    if (method === 'easypaisa') {
      return (
        <div className="w-20 h-20 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-white font-bold text-2xl">EP</span>
        </div>
      );
    }
    if (method === 'jazzcash') {
      return (
        <div className="w-20 h-20 bg-orange-500 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-white font-bold text-2xl">JC</span>
        </div>
      );
    }
    return <FaWallet className="text-5xl text-orange-400 mx-auto mb-4" />;
  };

  const getMethodName = () => {
    if (method === 'easypaisa') return 'EasyPaisa';
    if (method === 'jazzcash') return 'JazzCash';
    return 'Payment';
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl max-w-md w-full p-6 border border-gray-700 shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-2xl font-bold text-white">Mock Payment</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition"
            disabled={processing}
          >
            <FaTimes />
          </button>
        </div>

        {getMethodIcon()}

        <div className="text-center mb-6">
          <p className="text-gray-300 mb-2">Pay with {getMethodName()}</p>
          <p className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
            Rs. {amount.toLocaleString()}
          </p>
          <p className="text-gray-500 text-sm mt-2">
            This is a mock payment for testing purposes.
          </p>
        </div>

        <div className="space-y-3">
          <div className="bg-gray-700/50 rounded-lg p-3">
            <p className="text-gray-300 text-sm">Demo Account Details:</p>
            <p className="text-white font-mono text-sm">Account: test@demo.com</p>
            <p className="text-white font-mono text-sm">PIN: 1234</p>
          </div>

          <button
            onClick={handlePay}
            disabled={processing}
            className="w-full py-3 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white rounded-xl font-bold transition-all duration-300 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {processing ? (
              <>
                <FaSpinner className="animate-spin" />
                Processing...
              </>
            ) : (
              `Pay Rs. ${amount.toLocaleString()}`
            )}
          </button>

          <button
            onClick={onClose}
            disabled={processing}
            className="w-full py-2 text-gray-400 hover:text-white transition"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default MockPaymentModal;