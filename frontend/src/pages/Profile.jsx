import React, { useState, useEffect } from 'react';
import { FaArrowLeft, FaCamera, FaSave, FaUser, FaEnvelope, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';
import Header from '../components/layout/Header';
import RevealSection from '../components/ui/RevealSection';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchApi } from '../utils/api';

const Profile = ({
  onNavigateToHome,
  onNavigateToHistory,
  onNavigateToWishlist,
  onNavigateToCart,
  onNavigateToAbout,
  onLogout,
  wishlistCount, 
  cartCount
}) => {
  const { user, refreshMe } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState({
    username: '',
    email: '',
    phone: '',
    address: '',
    avatar: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [previewImage, setPreviewImage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const data = await fetchApi('user/profile', { method: 'GET' });
      if (data.user) {
        setProfile({
          username: data.user.username || '',
          email: data.user.email || '',
          phone: data.user.phone || '',
          address: data.user.address || '',
          avatar: data.user.avatar || ''
        });
      }
    } catch (error) {
      showToast({ type: 'error', message: 'Failed to load profile' });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await fetchApi('user/profile', {
        method: 'PUT',
        body: {
          username: profile.username,
          email: profile.email,
          phone: profile.phone,
          address: profile.address,
          avatar: previewImage || profile.avatar
        }
      });
      await refreshMe();
      setIsEditing(false);
      showToast({ type: 'success', message: 'Profile updated successfully!' });
    } catch (error) {
      showToast({ type: 'error', message: error?.message || 'Failed to update profile' });
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }

  // Default avatar placeholder
  const avatarUrl = previewImage || profile.avatar || 'https://via.placeholder.com/150?text=User';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      <Header
        cartCount={cartCount}
        wishlistCount={wishlistCount}
        onLogout={onLogout}
        onProfileOpen={() => {}}
        onHistoryOpen={onNavigateToHistory}
        onWishlistOpen={onNavigateToWishlist}
        onCartOpen={onNavigateToCart}
        onAboutOpen={onNavigateToAbout}
      />

      <div className="container mx-auto px-4 py-8">
        <RevealSection>
          <button
            onClick={onNavigateToHome}
            className="mb-8 flex items-center gap-2 text-orange-400 hover:text-orange-300 transition group"
          >
            <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
            Back to Home
          </button>

          <div className="max-w-4xl mx-auto">
            <div className="bg-gray-800/50 backdrop-blur-sm rounded-2xl shadow-2xl overflow-hidden border border-gray-700/50">

              <div className="bg-gradient-to-r from-orange-500/20 to-pink-500/20 p-6 border-b border-gray-700/50">
                <h1 className="text-3xl font-bold bg-gradient-to-r from-orange-400 to-pink-400 bg-clip-text text-transparent">
                  Manage Profile
                </h1>
                <p className="text-gray-400 mt-2">Update your personal information</p>
              </div>

              <div className="p-6 md:p-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

                  {/* Avatar Section */}
                  <div className="lg:col-span-1">
                    <div className="sticky top-8">
                      <div className="relative group">
                        <div className="w-48 h-48 mx-auto rounded-full overflow-hidden border-4 border-gray-700 shadow-2xl">
                          <img
                            src={avatarUrl}
                            alt="Profile"
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          />
                        </div>

                        {isEditing && (
                          <label className="absolute bottom-4 right-4 cursor-pointer bg-gradient-to-r from-orange-500 to-pink-500 text-white p-3 rounded-full shadow-xl hover:scale-110 transition-transform">
                            <FaCamera />
                            <input
                              type="file"
                              className="hidden"
                              accept="image/*"
                              onChange={handleImageChange}
                            />
                          </label>
                        )}
                      </div>

                      <div className="text-center mt-6">
                        <h2 className="text-2xl font-bold text-white">{profile.username}</h2>
                        <p className="text-gray-400">{profile.email}</p>
                      </div>
                    </div>
                  </div>

                  {/* Profile Details Form */}
                  <div className="lg:col-span-2">
                    <div className="space-y-6">

                      {/* Username */}
                      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all group">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-lg">
                            <FaUser className="text-orange-400" />
                          </div>
                          <div className="flex-1">
                            <label className="text-sm text-gray-400">Full Name</label>
                            {isEditing ? (
                              <input
                                type="text"
                                value={profile.username}
                                onChange={(e) => setProfile(prev => ({ ...prev, username: e.target.value }))}
                                className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                              />
                            ) : (
                              <p className="text-white text-lg">{profile.username}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Email */}
                      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all group">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-lg">
                            <FaEnvelope className="text-orange-400" />
                          </div>
                          <div className="flex-1">
                            <label className="text-sm text-gray-400">Email Address</label>
                            {isEditing ? (
                              <input
                                type="email"
                                value={profile.email}
                                onChange={(e) => setProfile(prev => ({ ...prev, email: e.target.value }))}
                                className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                              />
                            ) : (
                              <p className="text-white text-lg">{profile.email}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Phone Number */}
                      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all group">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-lg">
                            <FaPhone className="text-orange-400" />
                          </div>
                          <div className="flex-1">
                            <label className="text-sm text-gray-400">Phone Number</label>
                            {isEditing ? (
                              <input
                                type="tel"
                                value={profile.phone}
                                onChange={(e) => setProfile(prev => ({ ...prev, phone: e.target.value }))}
                                placeholder="Add your phone number"
                                className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                              />
                            ) : (
                              <p className="text-white text-lg">{profile.phone || <span className="text-gray-500">Not added yet</span>}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Address */}
                      <div className="bg-gray-900/50 rounded-xl p-6 border border-gray-700/50 hover:border-orange-500/50 transition-all group">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-3 bg-gradient-to-r from-orange-500/20 to-pink-500/20 rounded-lg">
                            <FaMapMarkerAlt className="text-orange-400" />
                          </div>
                          <div className="flex-1">
                            <label className="text-sm text-gray-400">Address</label>
                            {isEditing ? (
                              <textarea
                                value={profile.address}
                                onChange={(e) => setProfile(prev => ({ ...prev, address: e.target.value }))}
                                placeholder="Add your address"
                                rows="3"
                                className="w-full mt-1 bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none"
                              />
                            ) : (
                              <p className="text-white text-lg">{profile.address || <span className="text-gray-500">Not added yet</span>}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-4 pt-6 border-t border-gray-700 mt-4">
                        {isEditing ? (
                          <>
                            <button
                              onClick={handleSave}
                              className="flex-1 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white py-4 rounded-xl font-semibold transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-2xl flex items-center justify-center gap-3"
                            >
                              <FaSave />
                              Save Changes
                            </button>
                            <button
                              onClick={() => setIsEditing(false)}
                              className="px-8 bg-gray-700 hover:bg-gray-600 text-white py-4 rounded-xl font-semibold transition-all duration-300"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => {
                              console.log('Edit Profile button clicked');
                              setIsEditing(true);
                            }}
                            className="w-full bg-gradient-to-r from-orange-500 to-pink-500 hover:from-orange-600 hover:to-pink-600 text-white py-4 rounded-xl font-semibold transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-2xl"
                          >
                            Edit Profile
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </RevealSection>
      </div>
    </div>
  );
};

export default Profile;