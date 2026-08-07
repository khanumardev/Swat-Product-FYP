import React from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const PrivacyPolicy = ({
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
      title: 'Introduction',
      content:
        'Swat Products ("we", "our", or "us") respects your privacy and is committed to protecting your personal information. This Privacy Policy explains how we collect, use, store, and share information when you visit our website or use our services.'
    },
    {
      title: 'Information Collection',
      content:
        'We may collect information you provide directly, such as your name, email address, phone number, shipping address, and account credentials when you register, place an order, or contact us. We also collect usage data such as pages visited, device type, browser information, and IP address to improve our platform and security.'
    },
    {
      title: 'Usage',
      content:
        'We use your information to process orders, manage your account, provide customer support, personalize your shopping experience, send important service updates, and improve our products and website. Where appropriate and with your consent, we may also send promotional communications that you can opt out of at any time.'
    },
    {
      title: 'Cookies',
      content:
        'Our website may use cookies and similar technologies to remember your preferences, keep you signed in, analyze traffic, and enhance site performance. You can control cookie settings through your browser. Disabling certain cookies may affect some features of the site.'
    },
    {
      title: 'Security',
      content:
        'We implement reasonable administrative, technical, and physical safeguards to protect your personal data against unauthorized access, alteration, disclosure, or destruction. While we strive to protect your information, no method of transmission over the internet is completely secure, and we cannot guarantee absolute security.'
    },
    {
      title: 'Third-Party Sharing',
      content:
        'We do not sell your personal information. We may share data with trusted service providers who help us operate our business—such as payment processors, shipping partners, and hosting providers—only as needed to perform their services. We may also disclose information when required by law or to protect our rights and users\' safety.'
    },
    {
      title: 'User Rights',
      content:
        'Depending on applicable law, you may have the right to access, correct, update, or delete your personal information. You may also request a copy of the data we hold about you or restrict certain processing. To exercise these rights, contact us using the details below. We will respond within a reasonable timeframe.'
    },
    {
      title: "Children's Privacy",
      content:
        'Our services are not directed to children under the age of 13 (or the equivalent minimum age in your jurisdiction). We do not knowingly collect personal information from children. If you believe a child has provided us with personal data, please contact us so we can delete it promptly.'
    },
    {
      title: 'Changes',
      content:
        'We may update this Privacy Policy periodically to reflect changes in our practices or legal requirements. The updated version will be posted on this page with a revised effective date. We encourage you to review this policy regularly to stay informed about how we protect your information.'
    },
    {
      title: 'Contact',
      content:
        'For privacy-related questions or requests, contact us at swatproducts@gmail.com or call +92 330 9042859. You may also write to us at Bara Bandai, Swat, KPK, Pakistan. We are happy to help with any concerns about your data.'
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
              Privacy Policy
            </span>
          </h1>
          <p className="text-gray-400 text-lg">
            Last updated: August 2026. Learn how Swat Products collects and protects your information.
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

export default PrivacyPolicy;
