import React from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const ReturnsExchanges = ({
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

  const sections = [
    {
      title: 'Return Policy',
      content:
        'At Swat Products, we want you to be satisfied with your purchase. If an item does not meet your expectations, you may request a return or exchange subject to the conditions below. All return requests are reviewed to ensure they meet our eligibility guidelines.'
    },
    {
      title: 'Return Window',
      content:
        'You generally have 7–14 days from the delivery date to initiate a return or exchange, depending on the product category. Requests submitted after the return window may not be accepted. Please contact us as soon as possible if you wish to return an item.'
    },
    {
      title: 'Item Condition',
      content:
        'Returned items must be unused, in their original packaging, and include all accessories, tags, and documentation. Items that are damaged due to misuse, missing parts, or showing clear signs of wear may be refused. Please keep proof of purchase with your return.'
    },
    {
      title: 'Return Process',
      content:
        'To start a return: (1) Contact us at swatproducts@gmail.com or +92 330 9042859 with your order number and reason for return. (2) Wait for approval and return instructions. (3) Pack the item securely and ship it using the method we provide. (4) Once we receive and inspect the item, we will confirm the next steps.'
    },
    {
      title: 'Refund Timeline',
      content:
        'Approved refunds are typically processed within 5–10 business days after we receive and inspect the returned item. Refunds are issued to the original payment method. Banking or payment provider processing times may add additional days before funds appear in your account.'
    },
    {
      title: 'Exchanges',
      content:
        'If you need a different size, color, or variant, request an exchange when you contact support. Exchanges depend on stock availability. If the preferred item is unavailable, we can process a refund instead so you may place a new order.'
    },
    {
      title: 'Non-Returnable Items',
      content:
        'Certain products cannot be returned for hygiene, safety, or legal reasons. These may include personalized items, sealed products that have been opened, digital goods, gift cards, and clearance items marked as final sale. Non-returnable status will be noted on the product page when applicable.'
    }
  ];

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
              Returns & Exchanges
            </span>
          </h1>
          <p className="text-gray-400 text-lg">
            Our guidelines for returning or exchanging products purchased from Swat Products.
          </p>
        </RevealSection>

        <RevealSection>
          <div className="space-y-8">
            {sections.map((section) => (
              <section key={section.title} className="space-y-3">
                <h2 className="text-2xl font-semibold text-white">{section.title}</h2>
                <p className="text-gray-400 leading-relaxed">{section.content}</p>
              </section>
            ))}
          </div>
        </RevealSection>
      </main>

      <Footer />
    </div>
  );
};

export default ReturnsExchanges;
