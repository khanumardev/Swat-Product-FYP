import React, { useEffect } from 'react';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaExclamationTriangle, FaTimes } from 'react-icons/fa';

const Alert = ({ type = 'info', message, duration = 3000, onClose }) => {
    useEffect(() => {
        if (duration && onClose) {
            const timer = setTimeout(() => {
                onClose();
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [duration, onClose]);

    const config = {
        success: {
            icon: <FaCheckCircle className="text-xl" />,
            bg: 'bg-gradient-to-r from-emerald-500 to-teal-600',
            border: 'border-emerald-400/20'
        },
        error: {
            icon: <FaExclamationCircle className="text-xl" />,
            bg: 'bg-gradient-to-r from-rose-500 to-red-600',
            border: 'border-rose-400/20'
        },
        warning: {
            icon: <FaExclamationTriangle className="text-xl" />,
            bg: 'bg-gradient-to-r from-amber-400 to-orange-500',
            border: 'border-amber-400/20'
        },
        info: {
            icon: <FaInfoCircle className="text-xl" />,
            bg: 'bg-gradient-to-r from-blue-500 to-indigo-600',
            border: 'border-blue-400/20'
        }
    };

    const { icon, bg, border } = config[type] || config.info;

    return (
        <div 
            className={`${bg} ${border} w-full p-4 rounded-xl shadow-lg border flex items-start gap-3 text-white animate-fade-in transform transition-all duration-300 hover:scale-[1.01]`}
            role="alert"
        >
            <div className="shrink-0 mt-0.5">
                {icon}
            </div>
            <div className="flex-1 text-sm font-medium">
                {message}
            </div>
            {onClose && (
                <button 
                    onClick={onClose}
                    className="shrink-0 text-white/70 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
                >
                    <FaTimes />
                </button>
            )}
        </div>
    );
};

export default Alert;
