import React from 'react';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import RevealSection from '../components/ui/RevealSection';
import { FaRocket, FaShieldAlt, FaMicrochip, FaUsers, FaQuoteLeft, FaGithub, FaLinkedin, FaTwitter, FaCheckCircle, FaLock, FaPaintBrush, FaGlobe, FaArrowLeft } from 'react-icons/fa';
import { Storage } from '../utils/storage';

const AboutUs = ({
  onNavigateToHome,
  onNavigateToProfile,
  onNavigateToHistory,
  onNavigateToWishlist,
  onNavigateToCart,
  onAboutOpen,
  onLogout
}) => {
  const cartCount = Storage.getCart().reduce((sum, item) => sum + (item.quantity || 1), 0);
  const wishlistCount = Storage.getWishlist().length;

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
        onAboutOpen={() => {}}
      />

      <main className="container mx-auto px-4 py-8 max-w-7xl">

        <RevealSection>
          <button
            onClick={onNavigateToHome}
            className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>
        </RevealSection>


        <RevealSection className="text-center mb-24 stagger-1">
          <h1 className="text-5xl md:text-7xl font-bold mb-6">
            <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent animate-gradient">
              Our Mission
            </span>
          </h1>
          <h2 className="text-3xl md:text-5xl font-bold mb-8 leading-tight text-white">
            We build an intelligent platform <br className="hidden md:block" />
            for people who love shopping.
          </h2>
          <p className="text-gray-400 text-xl max-w-3xl mx-auto leading-relaxed">
            Swat Products isn't just another e-commerce site. We are blending advanced artificial intelligence with seamless design to rethink how you discover, choose, and buy products online.
          </p>
        </RevealSection>


        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-24">
          <RevealSection className="stagger-2">
            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white">
              Built by a founder <br />
              <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
                who felt the pain.
              </span>
            </h2>
            <div className="space-y-6 text-gray-400 text-lg leading-relaxed">
              <p>
                In 2025, Umar khan began conceptualizing Swat Products as his Final Year Project. He was tired of standard e-commerce platforms that felt overwhelming, cluttered, and lacked personalized guidance.
              </p>
              <p>
                Finding the right tech setup for his needs required bouncing between countless tabs, deciphering complex specs, and cross-referencing reviews. The process was fundamentally broken.
              </p>
              <p>
                He partnered with Arshad Ali Faiz and Attaullah khan to build something better. A platform that genuinely understands user intent and simplifies the journey from search to checkout.
              </p>
            </div>
          </RevealSection>

          <RevealSection className="stagger-3">
            <div className="bg-gray-800/40 backdrop-blur-md rounded-[2.5rem] p-12 border border-gray-700/50 hover:border-orange-500/30 transition-all duration-500 shadow-2xl relative group">
              <FaQuoteLeft className="absolute top-8 left-8 text-6xl text-orange-500/10 group-hover:text-orange-500/20 transition-colors" />
              <h3 className="text-2xl md:text-3xl font-serif italic font-light leading-relaxed mb-10 pl-8 text-gray-300 z-10 relative">
                "I built the platform I wished existed when I was <br /><span className="text-orange-400 font-bold not-italic font-sans">drowning in endless shopping tabs.</span>"
              </h3>
              <div className="flex items-center gap-4 pl-8">
                <div className="w-14 h-14 bg-gradient-to-br from-orange-500 to-pink-500 rounded-full flex items-center justify-center font-bold text-xl text-white shadow-lg shadow-orange-500/20 overflow-hidden">
                  <img 
                    src="/images/team/umar-khan.jpeg" 
                    alt="Umar Khan"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      e.target.parentElement.textContent = 'UK';
                    }}
                  />
                </div>
                <div>
                  <div className="font-bold text-lg text-white">Umar Khan</div>
                  <div className="text-orange-400 text-sm font-medium">Founder & CEO</div>
                </div>
              </div>
            </div>
          </RevealSection>
        </div>


        <RevealSection className="mb-24 stagger-4">
          <div className="bg-gradient-to-r from-gray-800/60 to-gray-900/60 backdrop-blur-md rounded-3xl p-12 border border-gray-700/50 shadow-2xl">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div>
                <div className="text-5xl font-bold mb-2 bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">3</div>
                <div className="text-gray-400 text-sm tracking-wide uppercase font-medium">Core Team Members</div>
              </div>
              <div>
                <div className="text-5xl font-bold mb-2 bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">50K+</div>
                <div className="text-gray-400 text-sm tracking-wide uppercase font-medium">Products brought using AI</div>
              </div>
              <div>
                <div className="text-5xl font-bold mb-2 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">10+</div>
                <div className="text-gray-400 text-sm tracking-wide uppercase font-medium">Core Features</div>
              </div>
              <div>
                <div className="text-5xl font-bold mb-2 bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">2</div>
                <div className="text-gray-400 text-sm tracking-wide uppercase font-medium">AI Features</div>
              </div>
            </div>
          </div>
        </RevealSection>


        <RevealSection className="mb-24 stagger-5">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-white">
              Small team.<br />
              <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent animate-gradient">
                Big ambition.
              </span>
            </h2>
            <div className="w-24 h-1 bg-gradient-to-r from-orange-500 to-pink-500 mx-auto rounded-full mt-6 mb-6"></div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {/* Umar Khan - UK */}
            <div className="bg-gray-800/40 backdrop-blur-md rounded-[2rem] p-8 border border-gray-700/50 hover:border-orange-500/30 transition-all duration-300 hover:-translate-y-2 group">
              <div className="w-32 h-32 rounded-2xl overflow-hidden mb-6 shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">
                <img 
                  src="/images/team/umar-khan.jpeg" 
                  alt="Umar Khan"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-orange-500 to-pink-500 flex items-center justify-center font-bold text-4xl text-white">UK</div>';
                  }}
                />
              </div>
              <h3 className="text-2xl font-bold mb-1 text-white">Umar Khan</h3>
              <div className="text-orange-400 font-medium mb-4">Founder & CEO</div>
              <p className="text-gray-400 mb-6 text-sm leading-relaxed">
                A tech enthusiast with a vision for building exceptional software experiences. Umar leads the strategic direction and overall product architecture.
              </p>
              <div className="flex gap-3 text-gray-400 mt-auto">
                <button className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center border border-gray-700 hover:border-orange-500 hover:text-orange-400 transition-all"><FaGithub className="text-lg" /></button>
                <button className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center border border-gray-700 hover:border-orange-500 hover:text-orange-400 transition-all"><FaLinkedin className="text-lg" /></button>
                <button className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center border border-gray-700 hover:border-orange-500 hover:text-orange-400 transition-all"><FaTwitter className="text-lg" /></button>
              </div>
            </div>


            {/* Arshad Ali Faiz - AF */}
            <div className="bg-gray-800/40 backdrop-blur-md rounded-[2rem] p-8 border border-gray-700/50 hover:border-purple-500/30 transition-all duration-300 hover:-translate-y-2 group">
              <div className="w-32 h-32 rounded-2xl overflow-hidden mb-6 shadow-lg shadow-purple-500/20 group-hover:scale-105 transition-transform">
                <img 
                  src="/images/team/arshad-ali-faiz.jpg" 
                  alt="Arshad Ali Faiz"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center font-bold text-4xl text-white">AF</div>';
                  }}
                />
              </div>
              <h3 className="text-2xl font-bold mb-1 text-white">Arshad Ali Faiz</h3>
              <div className="text-purple-400 font-medium mb-4">Software Developer</div>
              <p className="text-gray-400 mb-6 text-sm leading-relaxed">
                The technical powerhouse behind the scenes. Arshad drives the frontend implementations, ensuring robust performance.
              </p>
              <div className="flex gap-3 text-gray-400 mt-auto">
                <button className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center border border-gray-700 hover:border-purple-500 hover:text-purple-400 transition-all"><FaGithub className="text-lg" /></button>
                <button className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center border border-gray-700 hover:border-purple-500 hover:text-purple-400 transition-all"><FaLinkedin className="text-lg" /></button>
              </div>
            </div>


            {/* Attaullah Khan - AK */}
            <div className="bg-gray-800/40 backdrop-blur-md rounded-[2rem] p-8 border border-gray-700/50 hover:border-pink-500/30 transition-all duration-300 hover:-translate-y-2 group">
              <div className="w-32 h-32 rounded-2xl overflow-hidden mb-6 shadow-lg shadow-pink-500/20 group-hover:scale-105 transition-transform">
                <img 
                  src="/images/team/attaullah-khan.jpeg" 
                  alt="Attaullah Khan"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.parentElement.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-pink-500 to-red-500 flex items-center justify-center font-bold text-4xl text-white">AK</div>';
                  }}
                />
              </div>
              <h3 className="text-2xl font-bold mb-1 text-white">Attaullah Khan</h3>
              <div className="text-pink-400 font-medium mb-4">QA / Testing Lead</div>
              <p className="text-gray-400 mb-6 text-sm leading-relaxed">
                With a keen eye for detail, Attaullah ensures that every feature deployed is virtually bug-free, optimizing the user journey across all devices.
              </p>
              <div className="flex gap-3 text-gray-400 mt-auto">
                <button className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center border border-gray-700 hover:border-pink-500 hover:text-pink-400 transition-all"><FaGithub className="text-lg" /></button>
                <button className="w-10 h-10 bg-gray-900 rounded-full flex items-center justify-center border border-gray-700 hover:border-pink-500 hover:text-pink-400 transition-all"><FaLinkedin className="text-lg" /></button>
              </div>
            </div>
          </div>
        </RevealSection>


        <RevealSection className="mb-24 stagger-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-white">
              Our values. <br />
              <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent animate-gradient">Not just words.</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: <FaMicrochip />, title: "AI That Serves, Not Replaces", desc: "We deploy AI to assist your purchasing decisions, not to overcomplicate the natural shopping experience." },
              { icon: <FaLock />, title: "Your Data Is Yours", desc: "Privacy is paramount. We don't sell your data targeting you with ads. Our algorithms learn securely to benefit you." },
              { icon: <FaCheckCircle />, title: "Built for the Every Day", desc: "Designed with actual users in mind, we prioritize practicality and ease of use over flashy but useless features." },
              { icon: <FaUsers />, title: "Empower Buyers", desc: "We create a transparent environment where buyers have all the information they need to make confident decisions." },
              { icon: <FaPaintBrush />, title: "Design Is Not a Luxury", desc: "Every interaction should feel premium. Aesthetic interfaces profoundly impact trust and usability." },
              { icon: <FaGlobe />, title: "Global From Day One", desc: "We are building an infrastructure capable of supporting diverse user needs and international patterns." }
            ].map((value, i) => (
              <div key={i} className="bg-gray-800/40 backdrop-blur-md rounded-2xl p-8 border border-gray-700/50 hover:border-orange-500/30 hover:-translate-y-2 transition-all duration-300 group">
                <div className="w-14 h-14 bg-gray-900 rounded-xl flex items-center justify-center text-orange-400 text-xl border border-gray-700 mb-6 group-hover:scale-110 group-hover:bg-gradient-to-br group-hover:from-orange-500 group-hover:to-pink-500 group-hover:text-white transition-all shadow-lg group-hover:shadow-orange-500/20 group-hover:border-transparent">
                  {value.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-3">{value.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{value.desc}</p>
              </div>
            ))}
          </div>
        </RevealSection>


        <RevealSection className="mb-24 stagger-7 max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold mb-4 text-white">
              From project idea<br />
              <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent animate-gradient">
                to product.
              </span>
            </h2>
          </div>

          <div className="space-y-12 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-[2px] before:bg-gradient-to-b before:from-orange-500 before:via-pink-500 before:to-purple-500 before:opacity-30">
            {[
              {
                year: "Dec 2023",
                title: "Problem Identified",
                desc: "We observed that traditional e-commerce platforms overwhelm users with too many choices and lack personalized guidance. This sparked the idea of building a smarter, AI-driven shopping experience."
              },
              {
                year: "Jan 2024",
                title: "Research & Planning",
                desc: "Explored modern web technologies and AI approaches. Designed system architecture using React for frontend, Flask for backend, and planned integration of intelligent recommendation systems."
              },
              {
                year: "Feb 2024",
                title: "Frontend Development",
                desc: "Developed a modern, responsive UI with Tailwind CSS. Focused on user experience, accessibility, and clean component-based architecture for scalability."
              },
              {
                year: "Mar 2024",
                title: "AI Integration",
                desc: "Built and tested AI models in Google Colab to provide smart product recommendations and intelligent search capabilities based on user behavior."
              },
              {
                year: "Apr 2024",
                title: "Backend & System Integration",
                desc: "Implemented secure authentication, database management, and REST APIs using Flask. Connected frontend, backend, and AI modules into a unified system."
              },
              {
                year: "Final Phase",
                title: "Testing & Optimization",
                desc: "Performed extensive testing, fixed bugs, and optimized performance. Prepared the system for final deployment and academic presentation."
              }
            ].map((item, idx) => (
              <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-5 h-5 rounded-full border-[4px] box-content border-gray-900 bg-gradient-to-r from-orange-500 to-pink-500 shadow-[0_0_15px_rgba(249,115,22,0.5)] shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] pb-4 text-left md:even:text-right group-odd:pl-6 group-even:pl-6 md:group-even:pl-0 md:group-even:pr-6">
                  <div className="text-sm text-orange-400 mb-2 font-bold uppercase tracking-wider">{item.year}</div>
                  <h4 className="text-xl font-bold text-white mb-2">{item.title}</h4>
                  <p className="text-gray-400 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </RevealSection>


        <RevealSection className="bg-gradient-to-r from-gray-800/80 to-gray-900/80 backdrop-blur-md rounded-[3rem] p-12 text-center border border-gray-700/50 shadow-3xl stagger-8">
          <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white leading-tight">
            Ready to simplify <br />
            <span className="bg-gradient-to-r from-orange-400 via-pink-400 to-purple-400 bg-clip-text text-transparent animate-gradient">your shopping?</span>
          </h2>
          <p className="text-gray-400 mb-10 text-lg">
            Join the countless users who have already upgraded their digital shopping experience.
          </p>
          <button
            onClick={onNavigateToHome}
            className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white px-10 py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 shadow-xl hover:shadow-orange-500/30"
          >
            Start Your Journey ➔
          </button>
        </RevealSection>
      </main>

      <Footer />
    </div>
  );
};

export default AboutUs;