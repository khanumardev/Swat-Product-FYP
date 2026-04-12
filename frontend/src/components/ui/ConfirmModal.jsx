import React, { useEffect, useState } from 'react';
import { FaExclamationTriangle, FaInfoCircle, FaTrash, FaTimesCircle, FaHeart, FaShoppingCart } from 'react-icons/fa';

const ConfirmModal = ({
    isOpen,
    title = "Confirm Action",
    message = "Are you sure you want to proceed?",
    confirmText = "Confirm",
    cancelText = "Cancel",
    thirdOption = false,
    thirdOptionText = "Third Option",
    onConfirm,
    onCancel,
    onThirdOption,
    type = "danger",
    isLoading = false
}) => {
    const [isAnimating, setIsAnimating] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setIsAnimating(true);
            document.body.style.overflow = 'hidden';

            const handleKeyDown = (e) => {
                if (e.key === 'Escape') onCancel();
                if (e.key === 'Enter' && !isLoading && !thirdOption) onConfirm();
            };

            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        } else {
            const timer = setTimeout(() => setIsAnimating(false), 300);
            document.body.style.overflow = 'unset';
            return () => clearTimeout(timer);
        }
    }, [isOpen, onCancel, onConfirm, isLoading, thirdOption]);

    if (!isOpen && !isAnimating) return null;

    const getIcon = () => {
        if (type === 'danger') return <FaTrash className="text-red-400 text-3xl" />;
        if (type === 'warning') return <FaExclamationTriangle className="text-amber-400 text-3xl" />;
        if (type === 'cart-wishlist') return <FaShoppingCart className="text-orange-400 text-3xl" />;
        return <FaInfoCircle className="text-blue-400 text-3xl" />;
    };

    const getButtonStyles = (buttonType) => {
        if (buttonType === 'confirm') {
            if (type === 'danger') return 'bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 shadow-red-500/20';
            if (type === 'warning') return 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/20';
            return 'bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 shadow-orange-500/20';
        }
        if (buttonType === 'third') {
            return 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 shadow-blue-500/20';
        }
        return '';
    };

    const config = {
        danger: {
            border: 'border-red-500/20',
            glow: 'from-red-500/5 to-rose-500/5'
        },
        warning: {
            border: 'border-amber-500/20',
            glow: 'from-amber-500/5 to-orange-500/5'
        },
        'cart-wishlist': {
            border: 'border-orange-500/20',
            glow: 'from-orange-500/5 to-pink-500/5'
        },
        info: {
            border: 'border-blue-500/20',
            glow: 'from-blue-500/5 to-indigo-500/5'
        }
    };

    const { border, glow } = config[type] || config.info;

    return (
        <div
            className={`fixed inset-0 z-[10000] flex items-center justify-center p-4 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
        >
            <div
                className="absolute inset-0 bg-gray-950/80 backdrop-blur-sm"
                onClick={!isLoading ? onCancel : undefined}
            />

            <div
                className={`relative w-full max-w-md bg-gray-900 rounded-3xl border ${border} p-8 shadow-2xl transition-all duration-300 transform ${isOpen ? 'scale-100 translate-y-0' : 'scale-95 translate-y-4'}`}
                onClick={(e) => e.stopPropagation()}
            >
                <div className={`absolute -inset-0.5 bg-gradient-to-br ${glow} rounded-3xl blur-2xl opacity-50 pointer-events-none`} />

                <div className="relative text-center">
                    <div className="flex justify-center mb-6">
                        <div className={`p-4 rounded-2xl bg-gray-800/50 border ${border} flex items-center justify-center animate-bounce-slow`}>
                            {getIcon()}
                        </div>
                    </div>

                    <h3 className="text-2xl font-bold text-white mb-3">{title}</h3>
                    <p className="text-gray-400 mb-8 leading-relaxed">
                        {message}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <button
                            onClick={onCancel}
                            disabled={isLoading}
                            className="flex-1 px-6 py-3.5 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-semibold transition-all duration-300 disabled:opacity-50"
                        >
                            {cancelText}
                        </button>
                        
                        <button
                            onClick={onConfirm}
                            disabled={isLoading}
                            className={`flex-1 px-6 py-3.5 rounded-xl ${getButtonStyles('confirm')} text-white font-semibold transition-all duration-300 shadow-lg hover:scale-[1.02] active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2`}
                        >
                            {isLoading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    <span>Processing...</span>
                                </>
                            ) : (
                                confirmText
                            )}
                        </button>
                        
                        {thirdOption && (
                            <button
                                onClick={onThirdOption}
                                disabled={isLoading}
                                className={`flex-1 px-6 py-3.5 rounded-xl ${getButtonStyles('third')} text-white font-semibold transition-all duration-300 shadow-lg hover:scale-[1.02] active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2`}
                            >
                                {thirdOptionText}
                            </button>
                        )}
                    </div>
                </div>

                <button
                    onClick={onCancel}
                    disabled={isLoading}
                    className="absolute top-4 right-4 p-2 text-gray-500 hover:text-white transition-colors rounded-lg hover:bg-gray-800"
                >
                    <FaTimesCircle className="text-xl" />
                </button>
            </div>
        </div>
    );
};

export default ConfirmModal;
