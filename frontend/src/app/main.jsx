import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ProductProvider } from '../context/ProductContext';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import { ConfirmProvider } from '../context/ConfirmContext';
import { WishlistProvider } from '../context/WishlistContext';
import '../styles/index.css';


const rootElement = document.getElementById('root');
if (rootElement) {
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <ProductProvider>
                  <App />
                </ProductProvider>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </React.StrictMode>
  );
}