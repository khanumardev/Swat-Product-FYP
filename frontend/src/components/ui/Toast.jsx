import React from 'react';
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaExclamationTriangle, FaTimes } from 'react-icons/fa';

const Toast = ({ toast, onRemove }) => {
    const { id, type, message } = toast;

    const config = {
        success: {
            icon: <FaCheckCircle className="text-xl" />,
            bg: 'bg-gradient-to-r from-emerald-500 to-teal-600',
            border: 'border-emerald-400/20 shadow-emerald-500/20'
        },
        error: {
            icon: <FaExclamationCircle className="text-xl" />,
            bg: 'bg-gradient-to-r from-rose-500 to-red-600',
            border: 'border-rose-400/20 shadow-rose-500/20'
        },
        warning: {
            icon: <FaExclamationTriangle className="text-xl" />,
            bg: 'bg-gradient-to-r from-amber-400 to-orange-500',
            border: 'border-amber-400/20 shadow-amber-500/20'
        },
        info: {
            icon: <FaInfoCircle className="text-xl" />,
            bg: 'bg-gradient-to-r from-blue-500 to-indigo-600',
            border: 'border-blue-400/20 shadow-blue-500/20'
        }
    };

    const { icon, bg, border } = config[type] || config.info;

    return (
        <div 
            className={`${bg} ${border} pointer-events-auto min-w-[300px] max-w-md p-4 rounded-xl shadow-2xl border flex items-start gap-4 text-white animate-slide-right transform transition-all duration-300 hover:scale-[1.02] active:scale-95`}
            role="alert"
        >
            <div className="shrink-0 mt-0.5">
                {icon}
            </div>
            <div className="flex-1 text-sm font-medium leading-relaxed">
                {message}
            </div>
            <button 
                onClick={() => onRemove(id)}
                className="shrink-0 text-white/70 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/10"
                aria-label="Close"
            >
                <FaTimes />
            </button>
        </div>
    );
};

export default Toast;
