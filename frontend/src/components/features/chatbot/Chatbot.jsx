import React, { useState, useEffect, useRef } from 'react';
import { FaRobot, FaTimes, FaPaperPlane, FaPlus, FaTrash, FaComment, FaBars } from 'react-icons/fa';
import ReactMarkdown from 'react-markdown';
import { API_BASE_URL, getAuthToken } from '../../../utils/api';

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);

  // Fetch sessions when chatbot opens
  useEffect(() => {
    if (isOpen) {
      fetchSessions();
      fetchSuggestions();
    }
  }, [isOpen]);

  // Load messages when session changes
  useEffect(() => {
    if (currentSessionId) {
      loadSessionMessages(currentSessionId);
    }
  }, [currentSessionId]);

  const fetchSessions = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/chatbot/sessions`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (response.ok) {
        const data = await response.json();
        setSessions(data.sessions);
        if (data.sessions.length > 0 && !currentSessionId) {
          setCurrentSessionId(data.sessions[0].id);
        } else if (data.sessions.length === 0) {
          createNewSession();
        }
      }
    } catch (err) {
      console.error('Failed to fetch sessions:', err);
    }
  };

  const createNewSession = async () => {
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/chatbot/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({ title: "New Conversation" })
      });
      if (response.ok) {
        const data = await response.json();
        setCurrentSessionId(data.session_id);
        fetchSessions();
        setMessages([{ text: "Hello! I'm ZamaAI, your shopping assistant. How can I help you today?", isBot: true }]);
      }
    } catch (err) {
      console.error('Failed to create session:', err);
    }
  };

  const loadSessionMessages = async (sessionId) => {
    setLoading(true);
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/chatbot/sessions/${sessionId}/messages`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (response.ok) {
        const data = await response.json();
        if (data.messages && data.messages.length > 0) {
          const formattedMessages = data.messages.map(msg => ({
            text: msg.content,
            isBot: msg.role === 'bot'
          }));
          setMessages(formattedMessages);
        } else {
          setMessages([{ text: "Hello! I'm ZamaAI, your shopping assistant. How can I help you today?", isBot: true }]);
        }
      }
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const deleteSession = async (sessionId, e) => {
    e.stopPropagation();
    try {
      const token = getAuthToken();
      const response = await fetch(`${API_BASE_URL}/chatbot/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (response.ok) {
        if (sessionId === currentSessionId) {
          const remainingSessions = sessions.filter(s => s.id !== sessionId);
          if (remainingSessions.length > 0) {
            setCurrentSessionId(remainingSessions[0].id);
          } else {
            createNewSession();
          }
        }
        fetchSessions();
      }
    } catch (err) {
      console.error('Failed to delete session:', err);
    }
  };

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
    if (!input.trim() || isTyping) return;

    const userInput = input;
    const sessionId = currentSessionId;
    
    // Add user message to UI immediately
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
          session_id: sessionId,
          top_k: 3,
          threshold: 0.3
        })
      });

      if (response.ok) {
        const data = await response.json();
        setMessages(prev => [...prev, { text: data.response, isBot: true }]);
        // Refresh sessions list to update titles
        fetchSessions();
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
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  // Format date for session grouping
  const formatSessionDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  // Group sessions by date
  const groupedSessions = sessions.reduce((groups, session) => {
    const dateKey = formatSessionDate(session.created_at);
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(session);
    return groups;
  }, {});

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
          <div className="relative w-full max-w-6xl h-[85vh] bg-gradient-to-br from-gray-800 to-gray-900 rounded-2xl shadow-2xl border border-gray-700/50 overflow-hidden animate-scale-in flex">
            
            {/* Sidebar - Chat History */}
            <div className={`${showSidebar ? 'w-72' : 'w-0'} bg-gray-900/50 border-r border-gray-700/50 transition-all duration-300 overflow-hidden flex flex-col`}>
              <div className="p-4 border-b border-gray-700/50">
                <button
                  onClick={createNewSession}
                  className="w-full bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white py-2.5 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <FaPlus className="text-sm" />
                  New Chat
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-3 space-y-4">
                {Object.entries(groupedSessions).map(([date, dateSessions]) => (
                  <div key={date}>
                    <h3 className="text-xs text-gray-500 mb-2 px-2">{date}</h3>
                    {dateSessions.map(session => (
                      <div
                        key={session.id}
                        onClick={() => setCurrentSessionId(session.id)}
                        className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer transition-all duration-200 mb-1 ${
                          currentSessionId === session.id 
                            ? 'bg-orange-500/20 border border-orange-500/30' 
                            : 'hover:bg-gray-800/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FaComment className="text-gray-500 text-sm flex-shrink-0" />
                          <span className="text-sm text-gray-300 truncate">{session.title}</span>
                        </div>
                        <button
                          onClick={(e) => deleteSession(session.id, e)}
                          className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 p-1 rounded transition-all"
                        >
                          <FaTrash className="text-xs" />
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
                
                {sessions.length === 0 && (
                  <div className="text-center text-gray-500 text-sm py-8">
                    No conversations yet
                  </div>
                )}
              </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col">
              {/* Header */}
              <div className="bg-gradient-to-r from-orange-500 to-pink-500 p-4 flex justify-between items-center flex-shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setShowSidebar(!showSidebar)}
                    className="text-white hover:text-gray-200 p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <FaBars className="text-xl" />
                  </button>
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
                ref={messagesContainerRef}
                className="flex-1 overflow-y-auto p-6 space-y-6 min-h-0"
              >
                {loading ? (
                  <div className="flex justify-center items-center h-full">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-orange-500 border-t-transparent"></div>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex ${msg.isBot ? 'justify-start' : 'justify-end'} animate-fade-in-up`}
                        style={{ animationDelay: `${index * 0.05}s` }}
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

                    {/* Improved Typing Indicator */}
                    {isTyping && (
                      <div className="flex justify-start animate-fade-in-up">
                        <div className="bg-gray-700/50 rounded-2xl px-5 py-4 border border-gray-600/30">
                          <div className="flex items-center gap-4">
                            {/* Avatar */}
                            <div className="w-10 h-10 bg-gradient-to-r from-orange-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0">
                              <FaRobot className="text-white text-sm" />
                            </div>
                            
                            {/* Thinking Message */}
                            <div>
                              <div className="text-sm text-gray-400 font-medium mb-1.5">
                                ZamaAI is thinking
                              </div>
                              <div className="flex gap-2 items-center">
                                <div className="w-2.5 h-2.5 bg-gradient-to-r from-orange-400 to-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                                <div className="w-2.5 h-2.5 bg-gradient-to-r from-orange-400 to-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.15s' }}></div>
                                <div className="w-2.5 h-2.5 bg-gradient-to-r from-orange-400 to-pink-400 rounded-full animate-bounce" style={{ animationDelay: '0.3s' }}></div>
                                <span className="text-xs text-gray-500 ml-1">...</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Suggestions - Only show when there are few messages */}
              {suggestions.length > 0 && messages.length <= 2 && !loading && (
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

              {/* Input Area */}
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
                    className="bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white px-6 rounded-xl transition-all duration-300 hover:scale-105 flex items-center gap-2 disabled:opacity-50"
                    disabled={isTyping || !input.trim()}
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