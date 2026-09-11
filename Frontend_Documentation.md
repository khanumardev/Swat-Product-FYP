# Frontend Documentation

## 1. Overview

This document explains the frontend of the Swat Products e-commerce application. It is written for new developers and university students who are learning React frontends, SPA architecture, context-based state management, and API-driven UI flows.

The frontend is a React + Vite application built with JavaScript and JSX. It is a custom single-page application (SPA) with no formal React Router setup. Instead, the app uses a `currentPage` state inside `App.jsx` and conditionally renders screens based on authentication status, admin status, and navigation events.

The app is designed around:

- Context providers for globally shared state
- Local storage for lightweight persistence
- A central API utility for all backend requests
- Reusable UI components and page-level screens
- A custom event-based navigation model for static pages

This is a documentation-only analysis of the frontend source in `frontend/src`.

---

## 2. High-Level Architecture

The application is organized into the following major parts:

- `app/` — app bootstrapping and the main application state manager
- `context/` — shared state providers for auth, cart, wishlist, products, toasts, and confirmation dialogs
- `components/` — reusable layout, feature, routing, and UI pieces
- `pages/` — complete screens or views
- `utils/` — shared API and persistent storage helpers
- `data/` — static catalog/category metadata
- `hooks/` — reusable custom hooks
- `styles/` — Tailwind setup and CSS animations

The app root provider arrangement is defined in `src/app/main.jsx`:

- `ToastProvider`
- `ConfirmProvider`
- `AuthProvider`
- `CartProvider`
- `WishlistProvider`
- `ProductProvider`
- then `App`

This means most UI features can access shared state through React context without using Redux or a global store library.

---

## 3. Entry Point and Bootstrapping

### `src/app/main.jsx`

This is the application entry file.

Responsibilities:

- Creates the React root with `ReactDOM.createRoot(...)`
- Mounts the app into the `#root` element
- Wraps the whole app in context providers
- Imports global CSS from `../styles/index.css`

Important note:

- This is not a route-based app; it is one root component tree with many conditional views.

### `src/app/App.jsx`

This is the real heart of the application.

Responsibilities:

- Maintains `currentPage` state for all app screens
- Tracks authentication and admin states
- Restores app state from `localStorage`
- Handles screen switching for login, signup, home, cart, profile, wishlist, product details, admin screens, and static policy pages
- Implements navigation helpers like `navigateToHome`, `navigateToProfile`, `navigateToCart`, etc.
- Renders different page components based on currentPage

Key behavior:

- On initial load, it checks `Storage.isAuthenticated()` and `Storage.isAdmin()`
- If admin is logged in, it opens the admin dashboard
- If user is logged in, it opens the home page
- Otherwise it shows login or admin login based on pathname

This file also defines the static policy pages:

- `terms-of-service`
- `privacy-policy`
- `faq`
- `shipping-info`
- `returns-exchanges`

It uses an event listener for `app-navigate` events fired by the footer and other UI elements.

This event-driven navigation pattern is important: it is a custom SPA navigation system instead of `react-router-dom` routing.

---

## 4. State Management Layer

### `src/context/AuthContext.jsx`

This provider manages authentication and the current logged-in user.

Features:

- `register(username, email, password)`
- `login(identifier, password, rememberMe)`
- `googleLogin(credential)`
- `logout()`
- `loadMe()` / `refreshMe()` to fetch current user details
- initialization on mount using token presence

Important implementation details:

- It uses `fetchApi` from `utils/api.js`
- It stores the auth token in localStorage using `setAuthToken`
- It calls `Storage.setAuthenticated(true)` on successful user load
- It clears auth state when token is invalid or missing

This means the app treats the JWT token as the real auth identity source.

### `src/context/CartContext.jsx`

This is the cart state provider.

Responsibilities:

- Fetches cart items from backend
- Adds product to cart
- Updates quantity
- Removes product from cart
- Calculates totals and item counts
- Exposes helper `lineForProductId(productId)`

Key logic:

- `fetchCart()` calls `fetchApi('cart/', { method: 'GET' })`
- `addToCart(productId, quantity)` posts to backend and refreshes cart
- `totalItemCount` sums all quantities
- `totalPrice` multiplies each product price by its cart quantity

It dispatches a browser event named `cartUpdated` when the cart changes.

### `src/context/WishlistContext.jsx`

This manages user wishlist behavior.

Responsibilities:

- Fetches saved wishlist items
- Adds/removes items
- Checks if a product is in wishlist
- Moves a product from wishlist to cart
- Maintains `count` and `items`

It uses the backend `wishlist/` endpoints and checks whether there is a token before performing actions.

### `src/context/ProductContext.jsx`

This is the central product provider for all catalog functionality.

Responsibilities:

- Fetches products from backend
- Normalizes raw data for UI usage
- Tracks `selectedPurpose`
- Filters by category or purpose
- Adds, updates, deletes products
- Toggles featured products
- Handles complete-setup relationships between products

Important helper:`normalizeProduct(p)`

It converts raw backend data into a consistent shape, including:

- `image` and `image_url`
- `featured` and `isFeatured`
- `stock`
- `rating` and `ratingCount`
- `completeSetupItems`

The provider exposes values like:

- `products`
- `featuredProducts`
- `filteredByPurpose`
- `fetchProducts`
- `fetchProductById`
- `addProduct`
- `updateProduct`
- `deleteProduct`
- `toggleFeatured`
- `addCompleteSetupItem`
- `removeCompleteSetupItem`

This is the most important data provider for the storefront and admin catalog management.

### `src/context/ToastContext.jsx`

This provider creates a global toast notification system.

Responsibilities:

- `showToast({ type, message, duration })`
- `removeToast(id)`
- Renders toast cards in the UI

It uses the `Toast` component and mounts toasts in a fixed-position container at the top-right of the screen.

### `src/context/ConfirmContext.jsx`

This provider creates a promise-based confirmation modal service.

Responsibilities:

- Opens a modal with title, message, button text, and option type
- Returns a promise that resolves to one of:
  - `confirm`
  - `cancel`
  - `thirdOption`

This is used heavily when a user is about to remove from cart, remove from wishlist, delete product, or change order status.

---

## 5. Shared Utilities

### `src/utils/api.js`

This file is the central API abstraction layer.

Key parts:

- `API_BASE_URL` reads from `import.meta.env.VITE_API_URL` or falls back to `http://127.0.0.1:5000/api`
- `buildUrl(path)` builds full backend URLs
- `getAuthToken()` reads the JWT from localStorage
- `setAuthToken(token)` sets or removes the token
- `fetchApi(path, options)` is the main wrapper for all backend calls

Behavior of `fetchApi`:

- Adds Authorization header automatically if a token exists
- Serializes JSON bodies unless the body is FormData
- Parses JSON responses
- Throws friendly error messages for failed API requests

This file keeps the frontend clean because most pages and providers do not call `fetch()` directly.

### `src/utils/storage.jsx`

This file wraps browser `localStorage` for simple persistence.

Stored keys include:

- `cart`
- `wishlist`
- `orders`
- `profile`
- `isAuthenticated`
- `isAdmin`

Main helper methods:

- `getCart`, `setCart`
- `getWishlist`, `setWishlist`
- `getOrders`, `setOrders`
- `getProfile`, `setProfile`
- `isAuthenticated`, `setAuthenticated`, `clearAuth`
- `isAdmin`, `setAdmin`, `clearAdmin`
- `clearAllAuth`

Even though the app mostly uses backend data for live state, some preferences and auth flags are still stored here.

---

## 6. Data and Static Metadata

### `src/data/data.js`

This file contains the default static product and category metadata used by the storefront.

It exports:

- `PRODUCTS`: a list of product objects with id, name, price, image, category, rating, description, and tags
- `CATEGORIES`: category cards used on the home page
- `USE_CASES`: filters like Gaming, Office Work, Student, Programmer, Traveling, Video Editing
- `PRODUCT_GRID_CATEGORIES`: tabs such as All, Electronics, Clothing, Accessories

This file is a fallback or demo dataset, but the actual app mostly loads real products from the backend via `ProductContext`.

### `src/data/index.js`

It simply re-exports all data from `./data`.

---

## 7. Hooks and Styling

### `src/hooks/useRevealOnScroll.js`

This custom hook uses the IntersectionObserver API.

Responsibilities:

- Tracks whether a section is visible while scrolling
- Returns `sectionRef`, `isVisible`, and `revealClass`

This is used by `RevealSection.jsx` to create scroll-based reveal animations.

### `src/styles/index.css`

This file configures Tailwind directives and custom CSS animation utilities.

It defines animations such as:

- `slideUp`
- `fadeInUp`
- `slideInLeft`
- `slideInRight`
- `fadeIn`
- `float`
- `pulse`
- `gradient-x`

It also defines reveal classes like `.reveal` and `.reveal.active` and custom delay classes like `.stagger-1` to `.stagger-8`.

This is the styling heart of the UI, paired with Tailwind utility classes used across the app.

---

## 8. Reusable UI Components

### `src/components/ui/RevealSection.jsx`

This wraps a section with scroll reveal behavior.

Responsibilities:

- Use the custom hook `useRevealOnScroll`
- Add reveal classes on mount
- Animate children when visible on screen

This is used heavily across pages to create a polished interface.

### `src/components/ui/Toast.jsx`

This is the visual card displayed for toast notifications.

Responsibilities:

- Renders success, error, warning, and info toasts
- Includes an icon and close button
- Uses gradients and animations to match the app theme

### `src/components/ui/ConfirmModal.jsx`

This is the full confirmation dialog used for destructive or important actions.

Responsibilities:

- Shows modal title and message
- Supports confirm/cancel buttons
- Supports a third optional option
- Handles keyboard events like Escape and Enter
- Uses a dark overlay and animated dialog box

### `src/components/ui/Button.jsx`

A small reusable button component.

It supports:

- variant: primary, secondary, outline, danger
- size: small, medium, large
- fullWidth
- disabled

This component is present but not used as heavily as the custom inline button classes in the app.

### `src/components/ui/Input.jsx`

This is a generic input field component. It is present as a reusable UI building block, though the app often styles its inputs directly in page components.

### `src/components/ui/Alert.jsx`

This is a generic warning/status message component for forms or alerts. It follows the same reusable pattern as other UI primitives.

### `src/components/ui/StarRating.jsx`

This component likely encapsulates star-based rating display. It is part of the UI library but is not the main rating UI used in the storefront summary pages.

---

## 9. Layout Components

### `src/components/layout/Header.jsx`

This is the site-wide top navigation bar.

Responsibilities:

- Displays the promotional top bar
- Shows user shortcuts: Profile, History, Wishlist, Cart
- Shows brand title: “Swat Products”
- Provides navigation buttons for About Us and Products
- Provides logout button
- Handles admin mode visually with `isAdmin={true}`

Important design choices:

- The component is reused across many public and private pages
- The top bar is not route-based; it triggers callback functions from `App.jsx`

### `src/components/layout/Footer.jsx`

This is the global footer.

Responsibilities:

- Brand and contact information
- Quick links
- Customer service links
- Social media placeholders
- Dispatches a custom `app-navigate` event to open static pages like FAQ and Privacy Policy

This component triggers static page navigation without route components.

---

## 10. Routing and Protected Components

### `src/components/routing/ProtectedRoute.jsx`

This component protects pages that should only be shown to authenticated users.

Responsibilities:

- Reads `useAuth()`
- Checks `isAuthenticated` and `loading`
- Returns children when authorized
- Returns fallback when not authenticated

Although the app mostly uses custom state-based navigation instead of route guards, this component exists as a reusable protected pattern.

---

## 11. Product Components

### `src/components/features/products/ProductCard.jsx`

This is one of the most important reusable storefront cards.

Responsibilities:

- Displays product image, title, category, rating, price, and description
- Shows featured badge and out-of-stock overlay
- Supports wishlist toggling
- Supports add-to-cart flow
- Handles product already in cart/wishlist combinations via confirmation modals
- Allows various UX states such as “Added!”, “In Cart”, and “Out of Stock”

Important logic:

- It checks whether the product is in the cart and/or wishlist
- It uses `ConfirmContext` to resolve complex user choices
- It calls `useCart` and `useWishlist` actions directly

This component is reused in home page product grids, AI recommendation sections, and featured product lists.

### `src/components/features/products/ProductGrid.jsx`

This component renders the main product grid and category tabs.

Responsibilities:

- Renders the “Our Products” section
- Displays filter tabs for product categories
- Maps product data to `ProductCard`
- Shows empty state when no products match

### `src/components/features/products/CategoriesCarousel.jsx`

This is the horizontal category browsing widget on the home page.

Responsibilities:

- Shows category cards in a sliding carousel
- Tracks `currentSlide`
- Adjusts visible card count based on screen width
- Allows category selection and “clear category” reset

### `src/components/features/products/FeaturedProducts.jsx`

This is the product showcase component used in the home page and admin management.

Responsibilities:

- Displays featured product cards
- Highlights items marked as featured
- Allows toggle of feature status in admin mode

In the storefront, it is used to display a curated “featured products” section.

---

## 12. Home Page Sections

### `src/components/features/sections/Hero.jsx`

This is the homepage banner section.

Responsibilities:

- Large promotional Hero section
- Message: “Discover the Best Deals”
- CTA button linking to product section (`#our-products`)

### `src/components/features/sections/SearchSection.jsx`

This is the search box area at the top of the storefront.

Responsibilities:

- Accepts search text input
- Calls `onSearch(term)` when the user presses Enter or clicks search

### `src/components/features/sections/UseCaseBar.jsx`

This is the “Shop by Purpose” bar.

Responsibilities:

- Lists purpose filters like Gaming, Student, Office Work, Programming, Travel
- Highlights the active selected use case
- Includes a “Clear Filter” button

### `src/components/features/sections/AIRecommendations.jsx`

This section performs AI-based recommendation fetching.

Responsibilities:

- Calls backend AI recommendation endpoints
- Uses personalized recommendations if logged in
- Uses cold-start recommendations if not logged in
- Falls back to regular product list if AI fails
- Refreshes recommendations

Endpoints used:

- `http://127.0.0.1:5000/api/ai/recommendations/personalized?limit=4`
- `http://127.0.0.1:5000/api/ai/recommendations/cold-start?limit=4`

This is a strong example of frontend integration with a machine-learning or recommendation backend.

### `src/components/features/sections/Newsletter.jsx`

This section usually acts as a marketing or email signup block for promotions. It is present as a marketing component in the storefront and sits near the end of the home page.

### `src/components/features/sections/CompleteSetup.jsx`

This component is a promotional or catalog-related section that likely fits into storefront content blocks. It complements the admin “Complete Your Setup” feature and is part of the landing page experience.

---

## 13. Chatbot Feature

### `src/components/features/chatbot/Chatbot.jsx`

This is the floating AI shopping assistant modal.

Responsibilities:

- Opens from a floating robot button
- Retrieves previous chatbot sessions
- Creates new sessions
- Loads messages for a selected session
- Sends user queries to backend chatbot API
- Displays suggestions
- Shows typing indicator while the bot responds
- Renders markdown-formatted bot answers

API endpoints used:

- `${API_BASE_URL}/chatbot/sessions`
- `${API_BASE_URL}/chatbot/sessions/{id}/messages`
- `${API_BASE_URL}/chatbot/suggestions`
- `${API_BASE_URL}/chatbot/chat`

This chatbot is a core experiential feature of the app, and it integrates directly with the backend AI service.

---

## 14. Admin Feature Components

### `src/components/features/admin/Dashboard.jsx`

This is the main admin inventory dashboard.

Responsibilities:

- Lists all products in a table
- Allows inline edit of price and stock
- Allows featured toggle
- Allows delete action with confirmation
- Displays total product and featured product counts

This is the central admin product management area.

### `src/components/features/admin/AddProduct.jsx`

This component lets the admin add a new product.

Responsibilities:

- Handles product form validation
- Supports either image URL or uploaded image file
- Compresses uploaded images into base64 before upload
- Allows category selection and tags
- Describes product metadata such as name, price, stock, and description
- Calls `addProduct()` from `ProductContext`
- Shows success/error messages and confirmation discard dialog

This is a complete admin form builder for catalog entry.

### `src/components/features/admin/CompleteYourSetup.jsx`

This feature lets the admin create a “complete setup” relationship between a main product and related products.

Responsibilities:

- Select a main product
- Choose related products to add to a setup
- Display current setup items
- Remove setup items with confirmation

This is a product bundling/admin merchandising feature with a UI for curated accessories and complementary products.

### `src/components/features/admin/FeaturedProducts.jsx`

This component creates the featured product management view.

Responsibilities:

- Displays product cards
- Shows which products are in the featured list
- Lets the admin click to toggle a product as featured

### `src/components/features/admin/AdminRoute.jsx`

This is a wrapper for protecting admin-only views.

Responsibilities:

- Verifies whether the current session has admin access
- Redirects or falls back when the user is not authorized

---

## 15. Main Pages

### `src/pages/Home.jsx`

This is the primary storefront landing page.

Responsibilities:

- Displays the Hero section
- Displays search field
- Displays AI recommendations
- Displays category carousel
- Displays purpose filters
- Loads and filters product catalog
- Shows featured products section
- Shows newsletter block
- Adds Footer and Chatbot widget
- Adds floating scroll-to-top button

Key behavior:

- `fetchProducts({ category, purpose })` is triggered when category or use case changes
- `searchTerm` filters the product list by name, description, category, brand, and purpose
- It calls `addToCart()` from `CartContext` when a user adds a product

This is the main page most users see after login.

### `src/pages/Login.jsx`

This is the user login screen.

Responsibilities:

- Accepts email and password
- Validates input
- Supports “Remember me” behavior
- Calls `login()` from `AuthContext`
- Handles admin login shortcut via special credentials
- Handles Google login mock flow

Important note:

- The app contains a test login shortcut: if the email is `admin@gmail.com` and the password is `BandaiAdmin2003`, it routes to admin login logic.
- It also uses `localStorage` for remembered email handling.

### `src/pages/Signup.jsx`

This is the sign-up screen.

Responsibilities:

- Validates full name, email, password, confirm password
- Enforces password length and agreement to legal terms
- Calls `register()` from `AuthContext`
- Provides links to Terms of Service and Privacy Policy
- Shows social sign-up placeholders

### `src/pages/Profile.jsx`

This is the user profile management screen.

Responsibilities:

- Fetches user profile data using `fetchApi('user/profile')`
- Allows editing username, email, phone, address, and avatar
- Reads profile image from file input using FileReader
- Saves updated profile data via PUT request
- Refreshes the auth user after save

### `src/pages/Cart.jsx`

This is the shopping cart screen.

Responsibilities:

- Displays items currently in cart
- Changes quantity
- Removes items
- Shows totals and checkout summary
- Supports order creation flow
- Handles mock payment modal and payment selection

It heavily uses `useCart`, `useAuth`, `useToast`, and `useConfirm`.

### `src/pages/Wishlist.jsx`

This is the saved products screen.

Responsibilities:

- Fetches wishlist on mount
- Renders list of saved items
- Allows item removal with confirmation
- Allows move-to-cart action
- Shows empty-state message when no items exist

### `src/pages/ProductDetails.jsx`

This is the detailed product viewing page.

Responsibilities:

- Displays product information, image, pricing, stock, and category
- Shows product description and related accessories
- Supports user comments and ratings
- Shows rating statistics and user-vote state
- Lets user add to cart or wishlist
- Can show setup item recommendations or complete setup bundle items

This page is one of the richest screens in the app because it brings together product data, comments, ratings, and shopping actions.

### `src/pages/AboutUs.jsx`

This is the brand story and company mission page.

Responsibilities:

- Explains the founder and team story
- Presents app vision and purpose
- Uses `Header` and `Footer`
- Uses a marketing-style layout with animated sections

### `src/pages/FAQ.jsx`

This is the FAQ page for customer questions.

### `src/pages/TermsOfService.jsx`

This is the terms and conditions page.

### `src/pages/PrivacyPolicy.jsx`

This is the privacy policy page.

### `src/pages/ShippingInfo.jsx`

This page explains shipping-related policies.

### `src/pages/ReturnsExchanges.jsx`

This page explains returns and exchange policies.

These legal and support pages are static informational pages opened through the footer’s event-based navigation system.

### `src/pages/ForgotPassword.jsx`

This page allows password reset by email.

Responsibilities:

- Step 1: user enters email
- Checks backend email existence
- Step 2: user enters new password and confirmation
- Calls backend reset endpoint
- Redirects to login after success

### `src/pages/History.jsx`

This page shows the user’s order history.

Responsibilities:

- Fetches `GET /api/orders/`
- Filters by completed/pending/processing statuses
- Displays order count and cards for each order
- Shows empty-state experience if no orders exist

### `src/pages/OrderHistory.jsx`

This is a second order history page with a more detail-driven view.

Responsibilities:

- Loads orders for the current user
- Displays them in a list with status badges and totals
- Gives a “View Details” action that navigates to the order detail page

### `src/pages/OrderDetails.jsx`

This page shows a specific order’s full breakdown.

Responsibilities:

- Fetches order by `orderId`
- Displays order items with product images and prices
- Displays delivery/customer information
- Shows shipping and total summary

---

## 16. Admin Pages

### `src/pages/Admin.jsx`

This is the main admin dashboard shell.

Responsibilities:

- Uses a left sidebar with nav items
- Shows different admin views using `activeView`
- Renders `Dashboard`, `AdminOrders`, `AddProduct`, `CompleteYourSetup`, `FeaturedProducts`, and `AdminSettings`
- Applies `AdminRoute` protection
- Provides a “Back to Home” action

This page is the command center for admin operations.

### `src/pages/AdminLogin.jsx`

This page authenticates admin users.

Responsibilities:

- Validates email or username and password
- Calls `login()` from `AuthContext`
- Ensures user is actually an admin before allowing access
- Stores admin flag in `Storage.setAdmin(true)`

### `src/pages/AdminOrders.jsx`

This is the admin order management panel.

Responsibilities:

- Fetches all orders via `GET /api/orders/admin/all`
- Filters by status
- Updates order status using backend admin endpoint
- Displays order totals, customer details, and payment type
- Shows order items and allows update actions

### `src/pages/AdminSettings.jsx`

This page lets an admin change username and password.

Responsibilities:

- Fetches admin profile settings
- Updates username via API
- Updates password via API
- Logs out after a password change completes successfully

---

## 17. How the Frontend Works Together

### Authentication flow

1. User enters login details in `Login.jsx`
2. `AuthContext.login()` calls `fetchApi('auth/login')`
3. The API returns a token
4. `setAuthToken(token)` stores it in localStorage
5. `loadMe()` fetches the user profile and stores it in context
6. `App.jsx` sees `Storage.isAuthenticated()` and loads the home screen

### Product flow

1. `ProductProvider` loads products on mount
2. `Home.jsx` fetches filtered product lists based on category/purpose
3. `ProductGrid` maps products to `ProductCard`
4. Users can add to cart or wishlist directly from cards
5. Product detail pages fetch specific product data and related content

### Cart and wishlist flow

- `CartContext` handles backend cart state
- `WishlistContext` handles backend wishlist state
- `ProductCard` decides when to show “move to cart”, “add to wishlist”, or open a confirmation modal
- `App.jsx` keeps counts in sync for header badges

### Admin flow

1. Admin logs in via `AdminLogin.jsx`
2. `App.jsx` sees admin status and shows `Admin.jsx`
3. Admin uses inventory management tools to add/edit/delete products and feature items
4. Admin can view and update orders in `AdminOrders.jsx`

### Static page flow

- Footer buttons dispatch the custom browser event `app-navigate`
- `App.jsx` listens for this event and sets `currentPage`
- The corresponding static page component is rendered directly
- The app remembers where the user came from for proper back navigation

---

## 18. Key Design Patterns in the Frontend

### 1. Custom SPA state navigation

This app does not use a traditional router. `App.jsx` uses local state to manage screens.

### 2. Context-driven state

Most app-wide state is in context providers instead of Redux.

### 3. Backend-first data flow

The frontend relies on a Flask backend for live product, auth, cart, order, and AI features.

### 4. Local storage for lightweight persistence

`Storage` handles remembered auth + profile-like flags, while live server state is fetched from the backend.

### 5. Toast and confirmation UX

User feedback is standardized through toast notifications and confirmation modals.

### 6. Mix of static and dynamic UI

The app combines static page content, dynamic product lists, AI recommendations, and admin management in the same frontend.

---

## 19. Folder-by-Folder Summary

### `src/app/`

Contains the application shell and navigation logic.

### `src/context/`

Contains all global application state and data providers.

### `src/components/`

Contains reusable UI, layout, feature, and routing blocks.

### `src/pages/`

Contains all actual user-facing screens.

### `src/utils/`

Contains API utilities and storage helper wrappers.

### `src/data/`

Contains static metadata for products, layout data, and categories.

### `src/hooks/`

Contains reusable scroll behavior logic.

### `src/styles/`

Contains CSS animations and Tailwind declarations.

---

## 20. Practical Guidance for New Developers

If you are learning this codebase, begin in this order:

1. Read `src/app/App.jsx` — it explains page flow.
2. Read `src/app/main.jsx` — it explains provider hierarchy.
3. Read `src/context/AuthContext.jsx` — it shows auth lifecycle.
4. Read `src/context/ProductContext.jsx` — it explains catalog management.
5. Read `src/context/CartContext.jsx` and `src/context/WishlistContext.jsx` — they explain shopping features.
6. Read `src/pages/Home.jsx` — it shows the main storefront flow.
7. Read `src/pages/Admin.jsx` — it shows the admin view system.
8. Read `src/utils/api.js` — it reveals all backend communication patterns.

This order gives the fastest mental model of the whole frontend.

---

## 21. Conclusion

The frontend of this project is a modern React e-commerce SPA built around context providers, custom navigation, and backend API integrations. It combines:

- storefront browsing
- AI recommendations
- authentication
- cart and wishlist management
- product details and ratings/comments
- order tracking
- admin product and order management
- static information pages

The most important idea to understand is that the app is not a standard route-based React application. Instead, it is a single-page application with a controlled page state system plus provider-managed shared data.

That design is central to how this project functions.
