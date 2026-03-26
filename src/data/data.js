// Static mock data for e-commerce application

// Products data - all available products with their details
export const PRODUCTS = [
  // Gaming Products
  {
    id: 'gaming-laptop',
    name: 'Gaming Laptop',
    price: 85000,
    category: 'electronics',
    brand: 'GameTech',
    tags: ['gaming', 'programmer', 'student', 'videoEditing'],
    rating: 4.8,
    ratingCount: 156,
    description: 'High-performance gaming laptop with RTX 4070, 16GB RAM, and 1TB SSD.',
    image: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=300&h=300&fit=crop',
    accessories: ['gaming-mouse', 'gaming-keyboard', 'gaming-headset']
  },
  {
    id: 'gaming-mouse',
    name: 'Gaming Mouse',
    price: 2500,
    category: 'electronics',
    brand: 'GameMaster',
    tags: ['gaming', 'programmer', 'office'],
    rating: 4.6,
    ratingCount: 89,
    description: 'RGB gaming mouse with programmable buttons and high DPI.',
    image: 'https://images.unsplash.com/photo-1527814050087-3793815479db?w=300&h=300&fit=crop',
    accessories: ['mouse-pad', 'gaming-keyboard']
  },
  {
    id: 'gaming-keyboard',
    name: 'Gaming Keyboard',
    price: 3200,
    category: 'electronics',
    brand: 'TypeMaster',
    tags: ['gaming', 'programmer', 'office'],
    rating: 4.6,
    ratingCount: 112,
    description: 'RGB mechanical keyboard with customizable keys for gamers.',
    image: 'https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=300&h=300&fit=crop',
    accessories: ['gaming-mouse', 'gaming-headset']
  },
  {
    id: 'gaming-headset',
    name: 'Gaming Headset',
    price: 3500,
    category: 'electronics',
    brand: 'AudioPro',
    tags: ['gaming', 'student', 'office'],
    rating: 4.5,
    ratingCount: 112,
    description: '7.1 surround sound gaming headset with noise cancellation.',
    image: 'https://images.unsplash.com/photo-1585298723686-9b3492c63d62?w=300&h=300&fit=crop',
    accessories: ['gaming-mouse', 'gaming-keyboard']
  },

  // Office Products
  {
    id: 'office-desk',
    name: 'Office Desk',
    price: 12000,
    category: 'home',
    brand: 'WorkSpace',
    tags: ['office', 'home'],
    rating: 4.7,
    ratingCount: 67,
    description: 'Ergonomic office desk with cable management.',
    image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300&h=300&fit=crop',
    accessories: ['desk-lamp', 'office-chair']
  },
  {
    id: 'wireless-keyboard',
    name: 'Wireless Keyboard',
    price: 1800,
    category: 'electronics',
    brand: 'TypeMaster',
    tags: ['office', 'programmer', 'student'],
    rating: 4.4,
    ratingCount: 98,
    description: 'Slim wireless keyboard with quiet keys and long battery life.',
    image: 'https://images.unsplash.com/photo-1541140532154-b024d705b90a?w=300&h=300&fit=crop',
    accessories: ['wireless-mouse', 'laptop-stand']
  },

  // Student Products
  {
    id: 'student-backpack',
    name: 'Student Backpack',
    price: 1500,
    category: 'accessories',
    brand: 'Scholar',
    tags: ['student', 'traveling'],
    rating: 4.3,
    ratingCount: 204,
    description: 'Durable backpack with laptop compartment and multiple pockets.',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=300&h=300&fit=crop',
    accessories: ['notebook', 'pen-set']
  },

  // More accessory products
  {
    id: 'mouse-pad',
    name: 'Mouse Pad',
    price: 500,
    category: 'accessories',
    brand: 'GameMaster',
    tags: ['gaming', 'office', 'programmer'],
    rating: 4.1,
    ratingCount: 89,
    description: 'Large gaming mouse pad with smooth surface.',
    image: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=300&h=300&fit=crop',
    accessories: []
  },
  {
    id: 'desk-lamp',
    name: 'Desk Lamp',
    price: 1200,
    category: 'home',
    brand: 'LightWorks',
    tags: ['office', 'student'],
    rating: 4.3,
    ratingCount: 67,
    description: 'Adjustable LED desk lamp with multiple brightness levels.',
    image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=300&h=300&fit=crop',
    accessories: []
  },
  {
    id: 'laptop-stand',
    name: 'Laptop Stand',
    price: 1500,
    category: 'electronics',
    brand: 'ErgoTech',
    tags: ['office', 'programmer', 'student'],
    rating: 4.4,
    ratingCount: 56,
    description: 'Adjustable laptop stand for better ergonomics.',
    image: 'https://images.unsplash.com/photo-1587614382346-4ec70e388b28?w=300&h=300&fit=crop',
    accessories: []
  },
  {
    id: 'notebook',
    name: 'Notebook Set',
    price: 300,
    category: 'stationery',
    brand: 'Scholar',
    tags: ['student'],
    rating: 4.0,
    ratingCount: 45,
    description: 'Set of 5 premium notebooks for students.',
    image: 'https://images.unsplash.com/photo-1589998059171-988d887df646?w=300&h=300&fit=crop',
    accessories: []
  },
  {
    id: 'office-chair',
    name: 'Office Chair',
    price: 8500,
    category: 'home',
    brand: 'ComfortSeat',
    tags: ['office', 'home'],
    rating: 4.5,
    ratingCount: 124,
    description: 'Ergonomic office chair with lumbar support.',
    image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=300&h=300&fit=crop',
    accessories: []
  }
];

// Categories data - product categories for carousel and filtering
export const CATEGORIES = [
  {
    id: 1,
    name: 'Electronics',
    description: 'Latest gadgets and devices',
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=300&fit=crop'
  },
  {
    id: 2,
    name: 'Clothing',
    description: 'Fashion for everyone',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&h=300&fit=crop'
  },
  {
    id: 3,
    name: 'Accessories',
    description: 'Complete your look',
    image: 'https://images.unsplash.com/photo-1536922246289-88c42f957773?w=400&h=300&fit=crop'
  },
  {
    id: 4,
    name: 'Home',
    description: 'Upgrade your living space',
    image: 'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?w=400&h=300&fit=crop'
  },
  {
    id: 5,
    name: 'Stationery',
    description: 'Office and study supplies',
    image: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400&h=300&fit=crop'
  }
];

// Use cases/purposes for product filtering
export const USE_CASES = [
  { id: 'gaming', label: 'Gaming', icon: '🎮' },
  { id: 'office', label: 'Office Work', icon: '💼' },
  { id: 'student', label: 'Student', icon: '📚' },
  { id: 'programmer', label: 'Programmer', icon: '💻' },
  { id: 'traveling', label: 'Traveling', icon: '✈️' },
  { id: 'videoEditing', label: 'Video Editing', icon: '🎥' }
];

// Product grid filter categories
export const PRODUCT_GRID_CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'electronics', name: 'Electronics' },
  { id: 'clothing', name: 'Clothing' },
  { id: 'accessories', name: 'Accessories' }
];
