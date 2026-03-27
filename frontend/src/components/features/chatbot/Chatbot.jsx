import React, { useState, useEffect } from 'react';
import { FaRobot, FaTimes, FaPaperPlane, FaArrowUp } from 'react-icons/fa';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hello! I'm ZamaAI, your shopping assistant. How can I help you today?", isBot: true }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const sendMessage = () => {
    if (!input.trim()) return;
    
    // Add user message
    setMessages(prev => [...prev, { text: input, isBot: false }]);
    const userInput = input;
    setInput('');
    setIsTyping(true);
    
    // Simulate bot response after delay
    setTimeout(() => {
      const responses = [
        "The best gaming phone that is currently available in this store is Samsung s25.",
        "The best gaming phone that is currently available in this store is Realme GT6.",
        "The best gaming phone that is currently available in this store is Iphone 17.",
        "The best gaming phone that is currently available in this store is Poco F6.",
        "The best gaming phone that is currently available in this store is IQOO 9 pro."
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setMessages(prev => [...prev, { text: randomResponse, isBot: true }]);
      setIsTyping(false);
    }, 1500);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  // Auto-scroll to bottom
  useEffect(() => {
    const messagesContainer = document.getElementById('chatbot-messages');
    if (messagesContainer) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  }, [messages, isTyping]);

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 z-50 bg-gradient-to-r from-orange-500 to-pink-500 text-white p-5 rounded-full shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 animate-float group"
      >
        <FaRobot className="text-2xl group-hover:rotate-12 transition-transform" />
        <div className="absolute -top-2 -right-2 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
      </button>

      {/* Chat Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl h-[80vh] bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden animate-scale-in">
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-500 to-pink-500 p-6 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <FaRobot className="text-2xl text-white animate-rotate-3d" />
                  <div className="absolute -inset-3 bg-white/20 rounded-full blur-xl"></div>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">ZamaAI Assistant</h2>
                  <p className="text-white/80 text-sm">Your personal shopping helper</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white hover:text-gray-200 p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <FaTimes className="text-xl" />
              </button>
            </div>

            {/* Messages Container */}
            <div 
              id="chatbot-messages"
              className="flex-1 overflow-y-auto p-6 space-y-6"
              style={{ height: 'calc(100% - 180px)' }}
            >
              {messages.map((msg, index) => (
                <div 
                  key={index} 
                  className={`flex ${msg.isBot ? 'justify-start' : 'justify-end'} animate-fade-in-up`}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className={`max-w-[80%] rounded-2xl px-5 py-3 ${msg.isBot ? 'bg-gray-700/50 text-white' : 'bg-gradient-to-r from-orange-500 to-pink-500 text-white'}`}>
                    <div className="flex items-center gap-3 mb-2">
                      {msg.isBot ? (
                        <>
                          <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full flex items-center justify-center">
                            <FaRobot className="text-sm" />
                          </div>
                          <span className="font-semibold">ZamaAI</span>
                        </>
                      ) : (
                        <>
                          <span className="font-semibold">You</span>
                          <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                            <span className="text-sm">👤</span>
                          </div>
                        </>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap">{msg.text}</p>
                  </div>
                </div>
              ))}
              
              {/* Typing Indicator */}
              {isTyping && (
                <div className="flex justify-start animate-fade-in-up">
                  <div className="bg-gray-700/50 rounded-2xl px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full flex items-center justify-center">
                        <FaRobot className="text-sm" />
                      </div>
                      <div className="flex gap-2">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="border-t border-gray-700/50 p-6">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me about products, recommendations, or anything else..."
                  className="flex-1 bg-gray-700/50 border border-gray-600 rounded-xl px-5 py-4 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <button
                  onClick={sendMessage}
                  className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white px-6 rounded-xl transition-all duration-300 hover:scale-105 flex items-center gap-2"
                  disabled={isTyping}
                >
                  <FaPaperPlane />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>
              <p className="text-gray-400 text-sm mt-3 text-center">
                Try asking: "What's the best gaming phone?" or "Recommend laptops under 50k"
              </p>
            </div>
          </div>

          {/* Close on background click */}
          <div 
            className="absolute inset-0 -z-10"
            onClick={() => setIsOpen(false)}
          ></div>
        </div>
      )}
    </>
  );
};

export default Chatbot;