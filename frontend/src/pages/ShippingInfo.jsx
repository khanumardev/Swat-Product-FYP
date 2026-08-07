import React from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const ShippingInfo = ({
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
      title: 'Shipping Methods',
      content:
        'We offer standard and express shipping options depending on your location and product availability. At checkout, you can select the method that best fits your needs. Delivery partners may vary by region to ensure reliable service across Pakistan and supported international destinations.'
    },
    {
      title: 'Shipping Costs',
      content:
        'Shipping costs are calculated based on package weight, dimensions, destination, and selected method. The exact fee is shown before you confirm your order. Occasional promotions may include free or discounted shipping on qualifying orders.'
    },
    {
      title: 'Processing Time',
      content:
        'Orders are typically processed within 1–3 business days after payment confirmation. Processing may take longer during peak seasons, holidays, or when items require special handling. You will receive a confirmation once your order has been prepared for shipment.'
    },
    {
      title: 'Tracking',
      content:
        'When your order ships, tracking information will be provided by email when available from the carrier. You can also check order status in your Order History. Please allow up to 24–48 hours after shipment for tracking details to become active in the carrier system.'
    },
    {
      title: 'International Shipping',
      content:
        'We may ship to selected international destinations. International orders can take longer to arrive and may be subject to customs clearance, import duties, and local taxes, which are the responsibility of the recipient unless otherwise stated. Availability and rates are confirmed at checkout or upon request.'
    },
    {
      title: 'Lost or Damaged Packages',
      content:
        'If your package appears lost, delayed beyond the expected window, or arrives damaged, contact us as soon as possible at swatproducts@gmail.com or +92 330 9042859. Please include your order number and photos of any damage. We will work with the carrier to investigate and help arrange a replacement or refund where appropriate.'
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
              Shipping Information
            </span>
          </h1>
          <p className="text-gray-400 text-lg">
            Everything you need to know about delivery methods, timelines, and tracking.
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

export default ShippingInfo;
