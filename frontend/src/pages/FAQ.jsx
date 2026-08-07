import React, { useState } from 'react';
import { FaArrowLeft, FaChevronDown } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const FAQ = ({
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToWishlist,
  onNavigateToCart,
  onNavigateToAbout,
  onLogout,
  backLabel = 'Back to Home'
}) => {
  const cartCount = Storage.getCart().reduce((sum, item) => sum + (item.quantity || 1), 0);
  const wishlistCount = Storage.getWishlist().length;
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      question: 'How do I create an account?',
      answer:
        'Click "Create Account" on the login page, fill in your name, email, and password, agree to our Terms of Service and Privacy Policy, then submit the form. Once registered, you can sign in and start shopping.'
    },
    {
      question: 'I forgot my password. What should I do?',
      answer:
        'On the login page, select "Forgot password?" and follow the instructions to reset your password using the email associated with your account. If you continue to have trouble, contact us at swatproducts@gmail.com.'
    },
    {
      question: 'How can I place an order?',
      answer:
        'Browse or search for products, add items to your cart, then go to the cart page to review quantities and proceed to checkout. Confirm your shipping details and payment information to complete the order.'
    },
    {
      question: 'What payment methods do you accept?',
      answer:
        'We accept major payment methods supported at checkout, including common card and local payment options available in your region. Available methods are shown before you confirm your order.'
    },
    {
      question: 'How do I track my order?',
      answer:
        'After your order ships, you will receive tracking details by email where available. You can also view your order status in Order History from your account. Contact support if tracking is delayed.'
    },
    {
      question: 'What is your return policy?',
      answer:
        'Most unused items in original condition can be returned within the stated return window. Please see our Returns & Exchanges page for eligibility, non-returnable items, and the step-by-step return process.'
    },
    {
      question: 'How long does shipping take?',
      answer:
        'Processing usually takes 1–3 business days. Delivery times depend on your location and selected shipping method. Typical domestic delivery ranges from a few days to over a week. Check Shipping Information for details.'
    },
    {
      question: 'How can I contact customer support?',
      answer:
        'You can reach us by email at swatproducts@gmail.com or by phone at +92 330 9042859. Our team is based in Bara Bandai, Swat, KPK, Pakistan and will respond as soon as possible.'
    },
    {
      question: 'Can I cancel my order?',
      answer:
        'You may request cancellation before the order has been shipped. Once an order is in transit, you will need to wait for delivery and then follow our return process if the item is eligible. Contact us promptly for cancellation requests.'
    },
    {
      question: 'Do you offer international shipping?',
      answer:
        'International shipping availability depends on destination and product type. Duties, taxes, and longer delivery times may apply. Please review Shipping Information or contact us before ordering if you are outside Pakistan.'
    },
    {
      question: 'How do I update my profile information?',
      answer:
        'Sign in to your account, open Profile from the header, and edit your username, email, phone, address, or avatar. Save your changes to keep your account details up to date for future orders.'
    },
    {
      question: 'Are product recommendations personalized?',
      answer:
        'Yes. Our platform may suggest products based on your browsing and preferences to help you discover relevant items. You can explore recommendations on the home page and product pages while shopping.'
    }
  ];

  const toggleFaq = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-gray-800 to-gray-900 text-white overflow-hidden">
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-r from-orange-500/5 to-pink-500/5 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-r from-purple-500/5 to-blue-500/5 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      <Header
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        onLogout={onLogout}
        onProfileOpen={onNavigateToProfile}
        onHistoryOpen={onNavigateToHistory}
        onWishlistOpen={onNavigateToWishlist}
        onCartOpen={onNavigateToCart}
        onAboutOpen={onNavigateToAbout || (() => {})}
      />

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <RevealSection>
          <button
            onClick={onNavigateToHome}
            className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            {backLabel}
          </button>
        </RevealSection>

        <RevealSection className="mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
              Frequently Asked Questions
            </span>
          </h1>
          <p className="text-gray-400 text-lg">
            Find quick answers about accounts, orders, shipping, and more.
          </p>
        </RevealSection>

        <RevealSection>
          <div className="space-y-4">
            {faqs.map((faq, index) => {
              const isOpen = openIndex === index;
              return (
                <div
                  key={faq.question}
                  className="border border-gray-700/50 rounded-xl bg-gray-800/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleFaq(index)}
                    className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-gray-800/60 transition"
                    aria-expanded={isOpen}
                  >
                    <h2 className="text-lg font-semibold text-white">{faq.question}</h2>
                    <FaChevronDown
                      className={`text-orange-400 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5">
                      <p className="text-gray-400 leading-relaxed">{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </RevealSection>
      </main>

      <Footer />
    </div>
  );
};

export default FAQ;
