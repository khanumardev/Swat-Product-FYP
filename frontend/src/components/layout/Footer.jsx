import React from 'react';
import { FaFacebook, FaTwitter, FaInstagram, FaLinkedin, FaMapMarkerAlt, FaPhone, FaEnvelope } from 'react-icons/fa';

const Footer = () => {
  const navigateToPage = (page) => {
    window.dispatchEvent(new CustomEvent('app-navigate', { detail: page }));
  };

  return (
    <footer className="bg-gray-900 pt-12 pb-6 animate-slide-up" style={{ animationDelay: '1.6s' }}>
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">

          <div>
            <h3 className="text-2xl font-bold text-orange-400 mb-4">Swat Products</h3>
            <p className="text-gray-400 mb-4">
              Your one-stop shop for quality products at affordable prices.
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-gray-400 hover:text-orange-400 transition">
                <FaFacebook size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-orange-400 transition">
                <FaTwitter size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-orange-400 transition">
                <FaInstagram size={20} />
              </a>
              <a href="#" className="text-gray-400 hover:text-orange-400 transition">
                <FaLinkedin size={20} />
              </a>
            </div>
          </div>


          <div>
            <h3 className="text-xl font-semibold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li><a href="#" className="text-gray-400 hover:text-orange-400 transition">Home</a></li>
              <li><a href="#our-products" className="text-gray-400 hover:text-orange-400 transition">Products</a></li>
              <li><a href="#about-us" className="text-gray-400 hover:text-orange-400 transition">About Us</a></li>
              <li><a href="#" className="text-gray-400 hover:text-orange-400 transition">Contact</a></li>
            </ul>
          </div>


          <div>
            <h3 className="text-xl font-semibold text-white mb-4">Customer Service</h3>
            <ul className="space-y-2">
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('faq')}
                  className="text-gray-400 hover:text-orange-400 transition"
                >
                  FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('shipping-info')}
                  className="text-gray-400 hover:text-orange-400 transition"
                >
                  Shipping Information
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('returns-exchanges')}
                  className="text-gray-400 hover:text-orange-400 transition"
                >
                  Returns & Exchanges
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateToPage('privacy-policy')}
                  className="text-gray-400 hover:text-orange-400 transition"
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>


          <div>
            <h3 className="text-xl font-semibold text-white mb-4">Contact Info</h3>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-gray-400">
                <FaMapMarkerAlt className="text-orange-400" />
                Bara bandai, swat, kpk, pakistan
              </li>
              <li className="flex items-center gap-3 text-gray-400">
                <FaPhone className="text-orange-400" />
                +92 330 9042859
              </li>
              <li className="flex items-center gap-3 text-gray-400">
                <FaEnvelope className="text-orange-400" />
                swatproducts@gmail.com
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-gray-800 text-center">
          <p className="text-gray-400">
            &copy; {new Date().getFullYear()} Swat Products. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;