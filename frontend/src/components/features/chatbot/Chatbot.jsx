import React, { useState, useEffect, useRef } from 'react';
import { FaRobot, FaTimes, FaPaperPlane, FaArrowUp } from 'react-icons/fa';
import ReactMarkdown from 'react-markdown';
import { API_BASE_URL, getAuthToken } from '../../../utils/api';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hello! I'm ZamaAI, your shopping assistant. How can I help you today?", isBot: true }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // Fetch suggestions when chatbot opens
  useEffect(() => {
    if (isOpen) {
      fetchSuggestions();
    }
  }, [isOpen]);

  const fetchSuggestions = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/chatbot/suggestions`);
      if (response.ok) {
        const data = await response.json();
        setSuggestions(data.suggestions);
      }
    } catch (err) {
      console.error('Failed to fetch suggestions:', err);
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userInput = input;
    setMessages(prev => [...prev, { text: userInput, isBot: false }]);
    setInput('');
    setIsTyping(true);

    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/chatbot/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({ 
          query: userInput,
          top_k: 3,
          threshold: 0.3
        })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, { text: data.response, isBot: true }]);
      } else {
        setMessages(prev => [...prev, { 
          text: "I'm having trouble connecting right now. Please try again later.", 
          isBot: true 
        }]);
      }
    } catch (err) {
      console.error('Chatbot error:', err);
      setMessages(prev => [...prev, { 
        text: "Sorry, I encountered an error. Please check your connection and try again.", 
        isBot: true 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setInput(suggestion);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage();
    }
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  return (
    <>
      {/* Chatbot Toggle Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-8 right-8 z-50 bg-gradient-to-r from-orange-500 to-pink-500 text-white p-5 rounded-full shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 animate-float group"
      >
        <FaRobot className="text-2xl group-hover:rotate-12 transition-transform" />
        <div className="absolute -top-2 -right-2 w-4 h-4 bg-green-400 rounded-full animate-ping"></div>
      </button>

      {/* Chatbot Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="relative w-full max-w-4xl h-[80vh] bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden animate-scale-in flex flex-col">
            {/* Header - Fixed at top */}
            <div className="bg-gradient-to-r from-orange-500 to-pink-500 p-6 flex justify-between items-center flex-shrink-0">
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

            {/* Messages Container - Scrollable, with flex-grow */}
            <div 
              ref={messagesContainerRef}
              className="flex-1 overflow-y-auto p-6 space-y-6 min-h-0"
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
                    {/* Use ReactMarkdown for bot messages, plain text for user messages */}
                    {msg.isBot ? (
                      <div className="prose prose-invert prose-sm max-w-none">
                        <ReactMarkdown
                          components={{
                            strong: ({ node, ...props }) => (
                              <strong className="font-bold text-orange-400" {...props} />
                            ),
                            p: ({ node, ...props }) => (
                              <p className="mb-2 last:mb-0" {...props} />
                            ),
                            ul: ({ node, ...props }) => (
                              <ul className="list-disc list-inside my-2 space-y-1" {...props} />
                            ),
                            li: ({ node, ...props }) => (
                              <li className="text-gray-200" {...props} />
                            ),
                          }}
                        >
                          {msg.text}
                        </ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    )}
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
              
              <div ref={messagesEndRef} />
            </div>

            {/* Suggestions - Only show when there are few messages */}
            {suggestions.length > 0 && messages.length <= 2 && (
              <div className="px-6 pb-3 flex-shrink-0 border-t border-gray-700/30 pt-3">
                <p className="text-gray-400 text-sm mb-2">Suggested questions:</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.slice(0, 4).map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="text-sm bg-gray-700/50 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-full transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Input Area - Fixed at bottom */}
            <div className="border-t border-gray-700/50 p-6 flex-shrink-0 bg-gradient-to-br from-gray-800 to-gray-900">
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
                Try asking: "What's the best gaming phone?" or "Show me products under Rs. 5000"
              </p>
            </div>
          </div>

          {/* Backdrop */}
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