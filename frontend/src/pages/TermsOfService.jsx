import React from 'react';
import { FaArrowLeft } from 'react-icons/fa';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import RevealSection from '../components/ui/RevealSection';
import { Storage } from '../utils/storage';

const TermsOfService = ({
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
        'Welcome to Swat Products. By accessing or using our website and services, you agree to be bound by these Terms of Service. Please read them carefully. If you do not agree with any part of these terms, you should not use our platform.'
    },
    {
      title: 'User Accounts',
      content:
        'To place orders and access certain features, you may need to create an account. You are responsible for maintaining the confidentiality of your login credentials and for all activity under your account. You agree to provide accurate, current information and to notify us promptly of any unauthorized use of your account.'
    },
    {
      title: 'Product Information',
      content:
        'We strive to display product descriptions, images, and specifications as accurately as possible. However, we do not warrant that product details are error-free, complete, or current at all times. Colors and appearance may vary slightly due to display settings. We reserve the right to correct errors and update product information without prior notice.'
    },
    {
      title: 'Pricing',
      content:
        'All prices are listed in the currency shown on the product page and are subject to change without notice. We reserve the right to refuse or cancel orders priced incorrectly due to typographical or system errors. Applicable taxes, shipping fees, and other charges will be calculated and displayed before you complete your purchase.'
    },
    {
      title: 'Shipping',
      content:
        'Shipping times and costs vary by destination, method, and product availability. Estimated delivery dates are provided for convenience and are not guaranteed. Risk of loss passes to you upon delivery to the carrier, except where prohibited by law. Please review our Shipping Information page for full details.'
    },
    {
      title: 'Returns',
      content:
        'Our return and exchange policy outlines the conditions under which you may return or exchange products. Items must meet eligibility requirements, including timeframe and condition. Refunds are processed according to the original payment method once the return is approved. See our Returns & Exchanges page for complete guidelines.'
    },
    {
      title: 'User Conduct',
      content:
        'You agree not to misuse our services, including but not limited to: attempting unauthorized access, distributing malware, harassing other users or staff, posting false or misleading content, or engaging in fraudulent transactions. We may suspend or terminate accounts that violate these standards.'
    },
    {
      title: 'Intellectual Property',
      content:
        'All content on this website—including logos, text, graphics, images, software, and design—is owned by Swat Products or its licensors and is protected by intellectual property laws. You may not copy, modify, distribute, or commercially exploit any content without our prior written consent.'
    },
    {
      title: 'Disclaimer',
      content:
        'Our services and products are provided on an "as is" and "as available" basis. To the fullest extent permitted by law, we disclaim all warranties, express or implied, including merchantability, fitness for a particular purpose, and non-infringement. We do not guarantee uninterrupted or error-free operation of the website.'
    },
    {
      title: 'Liability',
      content:
        'To the maximum extent permitted by applicable law, Swat Products and its team shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising from your use of the site or products. Our total liability for any claim related to these terms shall not exceed the amount you paid for the product or service giving rise to the claim.'
    },
    {
      title: 'Governing Law',
      content:
        'These Terms of Service are governed by the laws of Pakistan. Any disputes arising from these terms or your use of our services shall be subject to the exclusive jurisdiction of the courts located in Khyber Pakhtunkhwa, Pakistan, unless otherwise required by mandatory consumer protection laws.'
    },
    {
      title: 'Changes',
      content:
        'We may update these Terms of Service from time to time. Changes will be posted on this page with an updated effective date. Continued use of our website after changes are published constitutes acceptance of the revised terms. We encourage you to review this page periodically.'
    },
    {
      title: 'Contact',
      content:
        'If you have questions about these Terms of Service, please contact us at swatproducts@gmail.com or by phone at +92 330 9042859. Our team is available to help clarify any part of this agreement.'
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
              Terms of Service
            </span>
          </h1>
          <p className="text-gray-400 text-lg">
            Last updated: August 2026. Please read these terms carefully before using Swat Products.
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

export default TermsOfService;
