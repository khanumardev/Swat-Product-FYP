import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import ConfirmModal from '../components/ui/ConfirmModal';

const ConfirmContext = createContext();

export const useConfirm = () => {
    const context = useContext(ConfirmContext);
    if (!context) {
        throw new Error('useConfirm must be used within a ConfirmProvider');
    }
    return context;
};

export const ConfirmProvider = ({ children }) => {
    const [modalState, setModalState] = useState({
        isOpen: false,
        title: '',
        message: '',
        type: 'danger',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        thirdOption: false,
        thirdOptionText: 'Third Option',
    });

    const resolveRef = useRef(null);

    const confirm = useCallback((options = {}) => {
        setModalState({
            isOpen: true,
            title: options.title || 'Confirm Action',
            message: options.message || 'Are you sure you want to proceed?',
            type: options.type || 'danger',
            confirmText: options.confirmText || 'Confirm',
            cancelText: options.cancelText || 'Cancel',
            thirdOption: options.thirdOption || false,
            thirdOptionText: options.thirdOptionText || 'Third Option',
        });

        return new Promise((resolve) => {
            resolveRef.current = resolve;
        });
    }, []);

    const handleConfirm = useCallback(() => {
        setModalState(prev => ({ ...prev, isOpen: false }));
        if (resolveRef.current) {
            resolveRef.current('confirm');
            resolveRef.current = null;
        }
    }, []);

    const handleCancel = useCallback(() => {
        setModalState(prev => ({ ...prev, isOpen: false }));
        if (resolveRef.current) {
            resolveRef.current('cancel');
            resolveRef.current = null;
        }
    }, []);

    const handleThirdOption = useCallback(() => {
        setModalState(prev => ({ ...prev, isOpen: false }));
        if (resolveRef.current) {
            resolveRef.current('thirdOption');
            resolveRef.current = null;
        }
    }, []);

    return (
        <ConfirmContext.Provider value={{ confirm }}>
            {children}
            <ConfirmModal
                isOpen={modalState.isOpen}
                title={modalState.title}
                message={modalState.message}
                type={modalState.type}
                confirmText={modalState.confirmText}
                cancelText={modalState.cancelText}
                thirdOption={modalState.thirdOption}
                thirdOptionText={modalState.thirdOptionText}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                onThirdOption={handleThirdOption}
            />
        </ConfirmContext.Provider>
    );
};
