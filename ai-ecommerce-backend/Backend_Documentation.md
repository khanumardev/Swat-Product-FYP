# Backend Documentation

## 1. Overview

This document explains the backend of the Swat Products e-commerce project. It is written for new developers and university students who are learning Python, Flask, SQLAlchemy, JWT authentication, and AI-powered product recommendation features.

The backend is a Flask application that provides:

- user authentication and authorization
- product catalog management
- shopping cart and wishlist operations
- order creation and status updates
- comments and ratings
- AI-powered semantic search and recommendations
- chatbot support with session-based message history
- database migrations for schema evolution

This documentation is based only on the source files found in the backend folder of the project.

---

## 2. Backend Folder Structure

### Root backend folder

The backend root contains the main Flask application, configuration, database models, migration system, AI assets, routes, services, utilities, and helper scripts.

It is the central application folder that connects:

- Flask app setup
- database models
- API route handlers
- business logic services
- AI model files
- environment configuration

### `app.py`

Purpose:

- creates the Flask app
- initializes extensions
- registers all blueprints
- defines global error handlers
- loads AI models on startup
- runs the app locally when executed directly

Why it exists:

- it is the application entry point for the backend
- it wires all major components together in one place

Architecture fit:

- this is the central assembly file for the entire backend

### `config/`

Purpose:

- stores configuration classes and environment-based settings
- defines secret keys, database connection, JWT expiry, and frontend URL

Why it exists:

- configuration should be centralized so runtime settings do not need to be hard-coded in each route or service

Subfolders/files:

- `config/db.py` — base app configuration and environment settings

### `extensions/`

Purpose:

- contains shared Flask extensions
- currently holds the SQLAlchemy instance used across models and routes

Why it exists:

- avoids repeating `SQLAlchemy()` initialization in multiple files

Subfolders/files:

- `extensions/__init__.py` — exposes `db = SQLAlchemy()`

### `models/`

Purpose:

- defines the database schema using SQLAlchemy models
- represents users, products, cart items, orders, comments, ratings, and chatbot sessions

Why it exists:

- Sequelize-like ORM layer for the backend
- it keeps database structure in one logical place

Subfolders/files:

- `models/user.py` — user account model
- `models/product.py` — product catalog model
- `models/cart.py` — cart item model
- `models/order.py` — order and order item models
- `models/wishlist.py` — wishlist model
- `models/comment.py` — product comment model
- `models/rating.py` — product rating model
- `models/chat_session.py` — chatbot session model
- `models/chat_message.py` — chatbot message model
- `models/__init__.py` — imports all models to initialize them in app context

### `routes/`

Purpose:

- contains API endpoint blueprints
- handles HTTP requests from the frontend
- validates input and calls database or service logic

Why it exists:

- separation of concerns: routes control web requests, services contain business logic, models describe data

Subfolders/files:

- `routes/auth.py` — registration, login, password reset, Google login, current-user route
- `routes/products.py` — product CRUD and AI retraining trigger logic
- `routes/cart.py` — cart item listing, adding, updating, deleting
- `routes/orders.py` — user and admin order operations
- `routes/wishlist.py` — wishlist item listing, adding, removal, and move-to-cart
- `routes/user.py` — profile and password management
- `routes/comments.py` — product comments CRUD
- `routes/ratings.py` — thumbs-up/down voting and stats
- `routes/admin.py` — admin profile and password change endpoints
- `routes/ai.py` — AI search, recommendations, retraining, status endpoints
- `routes/chatbot.py` — chatbot session/message endpoints
- `routes/__init__.py` — blueprint imports

### `services/`

Purpose:

- contains the application’s core business logic and AI integrations
- keeps route files thinner and easier to read

Why it exists:

- routes should not contain heavy logic; they should validate requests and delegate work to services

Subfolders/files:

- `services/auth_service.py` — registration and Google login logic
- `services/email_service.py` — shipping order status email sending service
- `services/ai_service.py` — FAISS, embeddings, recommendations, retraining logic
- `services/chatbot_service.py` — chatbot session and AI response logic

### `utils/`

Purpose:

- stores reusable helper functions for JWT, password hashing, and security-related utilities

Why it exists:

- common code used by multiple route files and services is centralized here

Subfolders/files:

- `utils/jwt_helper.py` — JWT creation, validation, and auth decorators
- `utils/password.py` — bcrypt password hashing and verification

### `migrations/`

Purpose:

- stores database schema changes over time
- created and managed by Flask-Migrate (Alembic)

Why it exists:

- enables versioned database updates for a growing application

Subfolders/files:

- `migrations/env.py` — migration runner setup
- `migrations/versions/` — migration scripts for adding tables and columns

### `ai_models/`

Purpose:

- stores FAISS index files and product metadata CSV files used for recommendation and semantic search

Why it exists:

- AI features require persistent vector indexes and product metadata that can be loaded quickly at runtime

Important note:

- This folder contains generated model artifacts, not Python source code.
- The actual logic loads these files in `services/ai_service.py`.

### `instance/`

Purpose:

- application instance directory used by Flask for instance-specific settings

Why it exists:

- keeps local app state separate from the project source

### `env/`

Purpose:

- likely a local environment folder for Python virtual environment or local runtime config

Why it exists:

- to isolate project dependencies and runtime environment

### `export_products.py`

Purpose:

- likely exports product data to a JSON or CSV file for transfer or AI model generation

Why it exists:

- this script appears to be a utility for exporting product records outside the app

Purpose unclear:

- the file content was not fully expanded in the current repository listing, but based on the name and use of product exports it likely exports catalog data.

### `seed_admin.py`

Purpose:

- creates or updates an admin account at startup or for debugging

Why it exists:

- allows project administrators to create a default admin user without manual database work

### `seed_product_purposes.py`

Purpose:

- assigns purpose values to existing products in the database

Why it exists:

- this helps initialize marketing/use-case metadata for AI recommendation and product filtering

### `requirements.txt`

Purpose:

- lists Python dependencies needed to run the backend

Why it exists:

- ensures reproducible environment setup

### `.env.example`

Purpose:

- demonstrates the expected environment variables used by the app

Why it exists:

- allows developers to copy and configure a real `.env` file safely

---

## 3. Application Initialization (`app.py`)

### File Name

`app.py`

### Purpose

This file is the main Flask application bootstrapper.

### Connected Files

Imports:

- `from flask import Flask, jsonify`
- `from flask_cors import CORS`
- `from flask_migrate import Migrate`
- `from flask_mail import Mail`
- `from routes.ai import ai_bp`
- `from config.db import DevelopmentConfig`
- `from extensions import db`
- `from routes.auth import auth_bp`
- `from routes.products import products_bp`
- `from routes.cart import cart_bp`
- `from routes.orders import orders_bp`
- `from routes.wishlist import wishlist_bp`
- `from routes.user import user_bp`
- `from routes.admin import admin_bp`
- `from routes.comments import comments_bp`
- `from routes.ratings import ratings_bp`
- `from routes.chatbot import chatbot_bp`

### Logic

When executed:

1. `create_app(config_class=DevelopmentConfig)` is called.
2. A Flask app is created.
3. configuration values are loaded from `DevelopmentConfig`.
4. `MAIL_*` settings are set manually if they are missing.
5. `mail.init_app(app)` is called.
6. The SQLAlchemy instance is initialized with the app.
7. `Migrate(app, db)` is configured to enable database migrations.
8. CORS is enabled for `/api/*` endpoints with allowed frontend origins.
9. All blueprint route modules are registered.
10. `/api/health` is defined.
11. Global error handlers for 404, 405, and 500 are registered.
12. `app` is returned.

Global app behavior:

- the backend accepts requests from `localhost:5173`, `127.0.0.1:5173`, `localhost:3000`, and `FRONTEND_URL`
- email functionality is configured from app config
- AI models are loaded after app creation

#### Health endpoint

- `GET /api/health`
- returns `{"status": "ok", "message": "Swat Products API is running."}`
- status code: `200`

#### Error handlers

- 404 → `{"error": "Endpoint not found."}`
- 405 → `{"error": "Method not allowed."}`
- 500 → `{"error": "Internal server error."}`

### AI model startup

At module runtime:

- `from services.ai_service import load_ai_models`
- `success = load_ai_models()`
- if success, print a success message
- otherwise print a warning

### Local server startup

If the file is run as a script:

- app context is created
- `db.create_all()` is called
- app runs on `0.0.0.0:5000` in debug mode

This means the project is designed to run locally with SQLite by default.

---

## 4. Configuration Files

### `config/db.py`

### Purpose

This file defines the backend configuration classes used by Flask.

### Connected Files

Imported by:

- `app.py`

### Logic

It loads environment variables using `python-dotenv` and sets defaults if values do not exist.

Important values:

- `SECRET_KEY` defaults to `change-me-in-production`
- `SQLALCHEMY_DATABASE_URI` defaults to `sqlite:///swat_products.db`
- `JWT_SECRET_KEY` defaults to `jwt-secret-change-me`
- `JWT_EXPIRY_HOURS` defaults to `24`
- `JWT_REMEMBER_ME_HOURS` defaults to `720`
- `FRONTEND_URL` defaults to `http://localhost:5173`

This file also defines:

- `Config`
- `DevelopmentConfig`
- `ProductionConfig`

### Environment notes

A developer must create a `.env` file or use `.env.example` as a template.

---

## 5. Shared Extensions

### `extensions/__init__.py`

### Purpose

Defines the single SQLAlchemy instance used across the app.

### Logic

It simply does:

- `from flask_sqlalchemy import SQLAlchemy`
- `db = SQLAlchemy()`

This is imported everywhere models and routes need database access.

---

## 6. Database Models

### `models/__init__.py`

### Purpose

Loads all model classes so they are available when `db.create_all()` runs.

### Connected Files

It imports:

- `User`
- `Product`
- `Cart`
- `Order`, `OrderItem`
- `Wishlist`
- `Comment`
- `Rating`
- `ChatSession`
- `ChatMessage`

### Logic

This file does not define logic; it ensures SQLAlchemy can register all model classes.

---

### `models/user.py`

### Purpose

Represents the application user account.

### Model Definition

| Model name | Table name |
| ---------- | ---------- |
| `User`     | `users`    |

Columns:

| Column           | Type        | Constraints                 | Purpose                                  |
| ---------------- | ----------- | --------------------------- | ---------------------------------------- |
| `id`             | Integer     | PK                          | Unique user id                           |
| `username`       | String(100) | nullable=False              | Display name                             |
| `email`          | String(150) | unique=True, nullable=False | login identifier                         |
| `password`       | String(255) | nullable=True               | hashed password or null for Google users |
| `is_google_user` | Boolean     | default=False               | indicates Google-authenticated account   |
| `google_id`      | String(200) | unique=True, nullable=True  | Google account id                        |
| `is_admin`       | Boolean     | default=False               | admin role flag                          |
| `created_at`     | DateTime    | default=datetime.utcnow     | account creation timestamp               |
| `phone`          | String(20)  | nullable=True               | contact phone                            |
| `address`        | Text        | nullable=True               | shipping address                         |
| `avatar`         | String(500) | nullable=True               | profile image URL                        |

Relationships:

- one user may have many cart rows
- one user may have many wishlist rows
- one user may have many orders
- one user may have many comments
- one user may have many ratings
- one user may have many chat sessions

Methods:

- `to_dict()` — returns a JSON-friendly representation without exposing the actual password
- `__repr__` — returns a string representation for debugging

### Why this model matters

This is the primary identity model for authentication, profile updates, admin access, and user-related records.

---

### `models/product.py`

### Purpose

Stores product catalog information.

### Model Definition

| Model name | Table name |
| ---------- | ---------- |
| `Product`  | `products` |

Columns:

| Column                 | Type        | Constraints             | Purpose                            |
| ---------------------- | ----------- | ----------------------- | ---------------------------------- |
| `id`                   | Integer     | PK                      | unique product id                  |
| `name`                 | String(200) | nullable=False          | product name                       |
| `description`          | Text        | nullable=True           | description text                   |
| `price`                | Float       | nullable=False          | current price                      |
| `category`             | String(120) | nullable=False          | product category                   |
| `purpose`              | String(100) | nullable=True           | use case or target audience        |
| `image_url`            | Text        | nullable=True           | product image URL                  |
| `stock`                | Integer     | default=0               | available inventory                |
| `featured`             | Boolean     | default=False           | featured product flag              |
| `created_at`           | DateTime    | default=datetime.utcnow | catalog entry time                 |
| `complete_setup_items` | JSON        | default=list            | related products in a setup bundle |

Methods:

- `to_dict()` — returns product data in a serializable form

### Purpose of each field

- `purpose` is used for filtering product recommendations and use-case-based storefront sections
- `complete_setup_items` stores list-based metadata for related products

### Database operations

This table is accessed heavily by:

- product list and detail routes
- cart item references
- order item snapshots
- wishlist rows
- AI recommendation and semantic search models

---

### `models/cart.py`

### Purpose

Represents each row in a user’s cart.

### Model Definition

| Model name | Table name   |
| ---------- | ------------ |
| `Cart`     | `cart_items` |

Columns:

| Column       | Type     | Constraints                      | Purpose                |
| ------------ | -------- | -------------------------------- | ---------------------- |
| `id`         | Integer  | PK                               | cart item row id       |
| `user_id`    | Integer  | FK to `users.id`                 | owner of the cart line |
| `product_id` | Integer  | FK to `products.id`              | product referenced     |
| `quantity`   | Integer  | default=1                        | number of units        |
| `created_at` | DateTime | default=datetime.utcnow          | creation time          |
| `updated_at` | DateTime | default/onupdate=datetime.utcnow | last modification      |

Relationships:

- `user` → `User`
- `product` → `Product`

Methods:

- `to_dict()` — includes product details nested under `product`

### Purpose

This table stores shopping cart entries per logged-in user.

### Important behavior

The `cart.py` route logic checks stock before allowing add/update operations.

---

### `models/wishlist.py`

### Purpose

Stores a user’s saved favorite products.

### Model Definition

| Model name | Table name       |
| ---------- | ---------------- |
| `Wishlist` | `wishlist_items` |

Columns:

| Column       | Type     | Constraints             | Purpose          |
| ------------ | -------- | ----------------------- | ---------------- |
| `id`         | Integer  | PK                      | wishlist row id  |
| `user_id`    | Integer  | FK to `users.id`        | wishlisting user |
| `product_id` | Integer  | FK to `products.id`     | saved product    |
| `created_at` | DateTime | default=datetime.utcnow | created time     |

Relationships:

- `user` → `User`
- `product` → `Product`

Methods:

- `to_dict()` — serializes nested product info

---

### `models/comment.py`

### Purpose

Stores user comments on products.

### Model Definition

| Model name | Table name |
| ---------- | ---------- |
| `Comment`  | `comments` |

Columns:

| Column       | Type     | Constraints             | Purpose           |
| ------------ | -------- | ----------------------- | ----------------- |
| `id`         | Integer  | PK                      | comment id        |
| `user_id`    | Integer  | FK to `users.id`        | author            |
| `product_id` | Integer  | FK to `products.id`     | commented product |
| `content`    | Text     | nullable=False          | comment text      |
| `created_at` | DateTime | default=datetime.utcnow | comment time      |
| `updated_at` | DateTime | default/onupdate        | last edit time    |

Relationships:

- `user` → `User`
- `product` → `Product`

Methods:

- `to_dict()` — includes `username` and `user_avatar`
- `__repr__` — debug string

### Purpose notes

The model allows comment creation, editing, and deletion by the owner or admin.

---

### `models/rating.py`

### Purpose

Stores user ratings for a product, using thumbs-up or thumbs-down voting.

### Model Definition

| Model name | Table name |
| ---------- | ---------- |
| `Rating`   | `ratings`  |

Columns:

| Column       | Type     | Constraints             | Purpose                                 |
| ------------ | -------- | ----------------------- | --------------------------------------- |
| `id`         | Integer  | PK                      | rating row id                           |
| `user_id`    | Integer  | FK to `users.id`        | rating user                             |
| `product_id` | Integer  | FK to `products.id`     | rated product                           |
| `vote`       | Integer  | nullable=False          | `1` for thumbs up, `-1` for thumbs down |
| `created_at` | DateTime | default=datetime.utcnow | rating time                             |
| `updated_at` | DateTime | default/onupdate        | update time                             |

Unique constraint:

- `__table_args__ = (db.UniqueConstraint('user_id', 'product_id', name='unique_user_product_rating'),)`

This ensures one vote per user per product.

Methods:

- `to_dict()`
- `__repr__`

### How the rating is used

The rating route calculates positive ratio and star rating from all votes.

---

### `models/order.py`

### Purpose

Stores the order record and each order item snapshot.

### Model Definition

| Model name  | Table name    |
| ----------- | ------------- |
| `Order`     | `orders`      |
| `OrderItem` | `order_items` |

#### `Order` columns

| Column             | Type        | Constraints                           | Purpose                 |
| ------------------ | ----------- | ------------------------------------- | ----------------------- |
| `id`               | Integer     | PK                                    | order id                |
| `order_number`     | String(50)  | unique, default=generate_order_number | order reference number  |
| `user_id`          | Integer     | FK to `users.id`                      | buyer                   |
| `total_amount`     | Float       | nullable=False                        | total charged           |
| `status`           | String(20)  | default="pending"                     | order state             |
| `payment_method`   | String(20)  | nullable=False                        | cash/easypaisa/jazzcash |
| `customer_name`    | String(100) | nullable=False                        | shipping name           |
| `customer_email`   | String(150) | nullable=False                        | shipping email          |
| `customer_phone`   | String(20)  | nullable=False                        | shipping phone          |
| `customer_address` | Text        | nullable=False                        | shipping address        |
| `created_at`       | DateTime    | default=datetime.utcnow               | order creation          |
| `updated_at`       | DateTime    | default/onupdate                      | last change             |

Relationships:

- `user` → `User`
- `items` → `OrderItem` via `backref="order"`

#### `OrderItem` columns

| Column          | Type        | Constraints             | Purpose                        |
| --------------- | ----------- | ----------------------- | ------------------------------ |
| `id`            | Integer     | PK                      | order item id                  |
| `order_id`      | Integer     | FK to `orders.id`       | order owner                    |
| `product_id`    | Integer     | FK to `products.id`     | product snapshot               |
| `quantity`      | Integer     | nullable=False          | how many bought                |
| `price_at_time` | Float       | nullable=False          | product price at purchase time |
| `product_name`  | String(200) | nullable=False          | product name snapshot          |
| `product_image` | String(500) | nullable=True           | product image snapshot         |
| `created_at`    | DateTime    | default=datetime.utcnow | item creation time             |

Methods:

- `Order.to_dict()` returns order data and nested items
- `OrderItem.to_dict()` returns a serializable snapshot

### Purpose

This is the transactional model for a completed purchase. It stores the final order state and protects historical data even if product details later change.

---

### `models/chat_session.py`

### Purpose

Saves one conversation thread per user.

### Model Definition

| Model name    | Table name      |
| ------------- | --------------- |
| `ChatSession` | `chat_sessions` |

Columns:

| Column       | Type        | Constraints                | Purpose       |
| ------------ | ----------- | -------------------------- | ------------- |
| `id`         | Integer     | PK                         | session id    |
| `user_id`    | Integer     | FK to `users.id`           | chat owner    |
| `title`      | String(200) | default="New Conversation" | session title |
| `created_at` | DateTime    | default=datetime.utcnow    | session start |
| `updated_at` | DateTime    | default/onupdate           | last activity |

Relationships:

- `user` → `User`
- `messages` → `ChatMessage`

Methods:

- `to_dict()` — includes message count
- `__repr__`

---

### `models/chat_message.py`

### Purpose

Stores a single chatbot message inside a session.

### Model Definition

| Model name    | Table name      |
| ------------- | --------------- |
| `ChatMessage` | `chat_messages` |

Columns:

| Column       | Type       | Constraints              | Purpose            |
| ------------ | ---------- | ------------------------ | ------------------ |
| `id`         | Integer    | PK                       | message id         |
| `session_id` | Integer    | FK to `chat_sessions.id` | conversation owner |
| `role`       | String(20) | nullable=False           | `user` or `bot`    |
| `content`    | Text       | nullable=False           | message text       |
| `created_at` | DateTime   | default=datetime.utcnow  | message time       |

Methods:

- `to_dict()`
- `__repr__`

---

## 7. Routes and API Endpoints

### `routes/auth.py`

### Purpose

Handles account creation, login, password reset, Google login, and current-user lookup.

### Connected Files

Imports:

- `register_user`, `login_user`, `google_login` from `services.auth_service`
- `login_required`, `create_jwt_token` from `utils.jwt_helper`
- `User` model
- `verify_password`, `hash_password` from `utils.password`
- `db` from `extensions`

### Endpoints

| Method | Path                        | Auth | Admin | Description                             |
| ------ | --------------------------- | ---- | ----- | --------------------------------------- |
| POST   | `/api/auth/register`        | No   | No    | Register a new user                     |
| POST   | `/api/auth/login`           | No   | No    | Log in with email/username and password |
| POST   | `/api/auth/check-email`     | No   | No    | Check if email exists                   |
| POST   | `/api/auth/forgot-password` | No   | No    | Reset password                          |
| POST   | `/api/auth/google-login`    | No   | No    | Handle Google OAuth mock or real token  |
| GET    | `/api/auth/me`              | Yes  | No    | Return current logged-in user           |

### `register`

Logic:

1. parse JSON body
2. require `username`, `email`, `password`
3. validate minimum length of six characters
4. call `register_user(username, email, password)`
5. return JSON result with status `201`
6. if `ValueError`, return `400` with error message

### `login`

Logic:

1. accepts JSON
2. reads `identifier` or `email` and `password`
3. checks `User` by email then by username
4. verifies password with bcrypt
5. creates JWT via `create_jwt_token(user.id, user.email, remember_me)`
6. returns token + user JSON
7. status code `200`

### `forgot_password`

Logic:

1. require email and new password
2. validate format and length
3. find user by email
4. set `user.password = hash_password(new_password)`
5. commit to database
6. return success message

### `google_login_route`

Logic:

1. parse credential token
2. require `GOOGLE_CLIENT_ID` config
3. call `google_login(credential, client_id)`
4. return token and user JSON
5. if validation fails, return `401`

### `get_current_user`

Logic:

1. decorator `@login_required` verifies JWT and attaches `current_user_id`
2. queries `User` by ID
3. returns user JSON
4. status `200`

---

### `routes/products.py`

### Purpose

Handles the product catalog, creation/update/deletion, and triggers AI retraining.

### Connected Files

Imports:

- `db`
- `Product`
- `admin_required`
- `SQLAlchemyError`
- `threading`
- `services.ai_service.retrain_ai_models`

### Endpoints

| Method | Path                             | Auth | Admin | Description                                        |
| ------ | -------------------------------- | ---- | ----- | -------------------------------------------------- |
| GET    | `/api/products/`                 | No   | No    | get all products, optional category/purpose filter |
| GET    | `/api/products/<int:product_id>` | No   | No    | get single product                                 |
| POST   | `/api/products/`                 | Yes  | Yes   | create a product                                   |
| PUT    | `/api/products/<int:product_id>` | Yes  | Yes   | update a product                                   |
| DELETE | `/api/products/<int:product_id>` | Yes  | Yes   | delete a product                                   |

### Additional logic

#### `_parse_bool(val)`

Converts common truthy values such as `true`, `1`, `yes`, `on` into booleans.

#### `trigger_ai_retraining()`

Uses a background thread to call `retrain_ai_models()` from `services.ai_service` without making the main request wait.

### `get_products`

Logic:

1. reads optional `category` and `purpose` query params
2. applies filters to `Product.query`
3. orders by `Product.created_at.desc()`
4. returns JSON list of `Product.to_dict()` objects

### `get_product`

Logic:

1. get product by ID
2. if not found return `404`
3. return product JSON

### `create_product`

Logic:

1. parse JSON body
2. validate name and category
3. parse price and stock (must be numeric)
4. build `Product` record
5. add to DB and commit
6. trigger AI retraining in a background thread
7. return created product JSON with status `201`

### `update_product`

Logic:

1. fetch product by ID
2. update valid fields if present (`name`, `category`, `description`, `image_url`, `purpose`, `price`, `stock`, `featured`, `complete_setup_items`)
3. validate types and ranges
4. commit DB changes
5. trigger AI retraining
6. return updated product JSON with status `200`

### `delete_product`

Logic:

1. fetch product by ID
2. remove related rows from `Cart`, `Wishlist`, and `OrderItem`
3. clean `complete_setup_items` lists from other products that reference the deleted item
4. delete the product row
5. commit and trigger AI retraining
6. return success message with `200`

---

### `routes/cart.py`

### Purpose

Handles shopping cart operations for the logged-in user.

### Connected Files

Imports:

- `Cart`
- `Product`
- `db`
- `login_required`

### Endpoints

| Method | Path                      | Auth | Admin | Description         |
| ------ | ------------------------- | ---- | ----- | ------------------- |
| GET    | `/api/cart/`              | Yes  | No    | list cart items     |
| POST   | `/api/cart/`              | Yes  | No    | add product to cart |
| PUT    | `/api/cart/<int:cart_id>` | Yes  | No    | change quantity     |
| DELETE | `/api/cart/<int:cart_id>` | Yes  | No    | remove item         |

### `list_cart`

Logic:

1. gets `Cart` rows for the logged-in user
2. orders by `updated_at.desc()`
3. serializes with `to_dict()`
4. returns `200`

### `add_to_cart`

Logic:

1. parse `product_id` and `quantity`
2. require product exists
3. reject if requested quantity exceeds stock
4. if cart row exists, update quantity
5. if not exists, create a new `Cart` row
6. commit DB changes
7. return created item JSON with `201`

### `update_cart_item`

Logic:

1. find cart line by `cart_id` and current user
2. require valid numeric quantity >= 1
3. compare against product stock
4. set new quantity
5. commit
6. return `200`

### `delete_cart_item`

Logic:

1. fetch cart line by user and cart id
2. delete it
3. commit
4. return success message `200`

---

### `routes/orders.py`

### Purpose

Manages order creation, retrieval, assignment of order status, and admin order administration.

### Connected Files

Imports:

- `Order`, `OrderItem`
- `Cart`
- `db`
- `login_required`, `admin_required`
- `send_order_status_email` from `services.email_service`

### Endpoints

| Method | Path                                      | Auth | Admin | Description                                  |
| ------ | ----------------------------------------- | ---- | ----- | -------------------------------------------- |
| GET    | `/api/orders/`                            | Yes  | No    | list user orders                             |
| GET    | `/api/orders/admin/all`                   | Yes  | Yes   | get all orders                               |
| PUT    | `/api/orders/admin/<int:order_id>/status` | Yes  | Yes   | admin status update                          |
| GET    | `/api/orders/<int:order_id>`              | Yes  | No    | get one user order                           |
| POST   | `/api/orders/`                            | Yes  | No    | create order from cart                       |
| PUT    | `/api/orders/<int:order_id>/status`       | Yes  | No    | update order status (user-side cancellation) |

### `get_orders`

Logic:

1. filter `Order` by `user_id=current_user_id`
2. order by newest first
3. return `orders` list

### `get_all_orders`

Logic:

1. optional query param `status`
2. validate against `pending`, `processing`, `completed`, `cancelled`
3. return all or filtered orders

### `update_order_status_admin`

Logic:

1. fetch order by ID
2. validate `status`
3. reject completed -> non-cancelled changes
4. update `order.status`
5. commit DB change
6. send email via `send_order_status_email`
7. return updated order JSON and message

### `get_order`

Logic:

1. fetch order by `id` and current user ID
2. return `404` if not found
3. return product and customer data JSON

### `create_order`

This is the main order-creation flow.

Step-by-step:

1. parse JSON request body
2. get all `Cart` rows for the current user
3. if cart is empty, return `400`
4. build a `cart_data` list with product id, quantity, price, name, and image_url
5. require fields: `payment_method`, `customer_name`, `customer_email`, `customer_phone`, `customer_address`
6. validate payment method: one of `cash`, `easypaisa`, `jazzcash`
7. calculate subtotal and shipping
8. if total > 5000, shipping is `0`; otherwise shipping is `200`
9. create `Order` record with user_id, total_amount, payment_method, customer details, and status `pending`
10. `db.session.flush()` to get order id
11. create `OrderItem` records using product snapshot data
12. reduce `Product.stock` by each item quantity
13. delete all cart rows for the user
14. commit transaction
15. send confirmation email
16. return order JSON and success message with `201`

Error handling:

- if JSON is missing → `400`
- if cart empty → `400`
- if invalid payment method → `400`
- if database exception → `500`

### `update_order_status`

Logic:

1. fetch order by order id and current user
2. validate new status
3. only allow cancellation if current order is pending or processing
4. update status and commit
5. return updated order JSON

---

### `routes/wishlist.py`

### Purpose

Handles user favorites.

### Connected Files

Imports:

- `Wishlist`
- `Product`
- `Cart`
- `db`
- `login_required`

### Endpoints

| Method | Path                                          | Auth | Admin | Description                  |
| ------ | --------------------------------------------- | ---- | ----- | ---------------------------- |
| GET    | `/api/wishlist/`                              | Yes  | No    | list wishlist items          |
| POST   | `/api/wishlist/`                              | Yes  | No    | add product to wishlist      |
| DELETE | `/api/wishlist/<int:product_id>`              | Yes  | No    | remove product from wishlist |
| POST   | `/api/wishlist/move-to-cart/<int:product_id>` | Yes  | No    | move item into cart          |

### `get_wishlist`

Logic:

1. query wishlist rows for the user
2. order newest first
3. return `to_dict()` list

### `add_to_wishlist`

Logic:

1. require valid `product_id`
2. confirm product exists
3. reject duplicate row
4. create `Wishlist` object
5. commit
6. return created item `201`

### `remove_from_wishlist`

Logic:

1. get row by user id and product id
2. delete it
3. commit
4. return success message `200`

### `move_to_cart`

Logic:

1. find wishlist item
2. check product exists
3. find cart item with same product and user
4. increment quantity if present; otherwise create new cart item
5. delete wishlist item
6. commit transaction
7. return success message `200`

---

### `routes/user.py`

### Purpose

Profile management for the authenticated user.

### Endpoints

| Method | Path                        | Auth | Admin | Description           |
| ------ | --------------------------- | ---- | ----- | --------------------- |
| GET    | `/api/user/profile`         | Yes  | No    | fetch current profile |
| PUT    | `/api/user/profile`         | Yes  | No    | update profile        |
| PUT    | `/api/user/change-password` | Yes  | No    | change password       |

### `get_profile`

Logic:

1. fetch `User` by `current_user_id`
2. return `user.to_dict()`

### `update_profile`

Logic:

1. validate JSON body
2. allow updates for `username`, `email`, `phone`, `address`, `avatar`
3. if email already exists for another user, reject with `400`
4. commit DB changes
5. return updated user JSON and success message

### `change_password`

Logic:

1. reject if the user is a Google user
2. require `current_password`, `new_password`, `confirm_password`
3. validate new password length >= 6
4. confirm `new_password == confirm_password`
5. verify current password with bcrypt
6. set new hash
7. commit
8. return success message

---

### `routes/comments.py`

### Purpose

Allows product comments to be viewed, created, updated, and deleted.

### Endpoints

| Method | Path                                     | Auth | Admin | Description                |
| ------ | ---------------------------------------- | ---- | ----- | -------------------------- |
| GET    | `/api/comments/product/<int:product_id>` | No   | No    | get comments for a product |
| POST   | `/api/comments/product/<int:product_id>` | Yes  | No    | create comment             |
| DELETE | `/api/comments/<int:comment_id>`         | Yes  | No    | delete a comment           |
| PUT    | `/api/comments/<int:comment_id>`         | Yes  | No    | update a comment           |

### `get_product_comments`

Logic:

1. fetch product by ID
2. if not found return `404`
3. query comments by `product_id`
4. order by newest first
5. return `comments` list and `total` count

### `create_comment`

Logic:

1. require product exists
2. require JSON body with `content`
3. reject empty content
4. reject over-5000-character comments
5. create `Comment` row
6. commit
7. return created comment and success message with `201`

### `delete_comment`

Logic:

1. fetch comment by ID
2. if not found return `404`
3. allow delete if user is comment owner or admin
4. delete row and commit
5. return success message `200`

### `update_comment`

Logic:

1. fetch comment by ID
2. ensure current user owns the comment
3. validate new content
4. update `comment.content`
5. commit
6. return updated comment JSON

---

### `routes/ratings.py`

### Purpose

Handles product ratings and aggregated star/statistics.

### Endpoints

| Method | Path                                         | Auth | Admin | Description                |
| ------ | -------------------------------------------- | ---- | ----- | -------------------------- |
| GET    | `/api/ratings/product/<int:product_id>`      | No   | No    | get aggregate rating stats |
| GET    | `/api/ratings/product/<int:product_id>/user` | Yes  | No    | get current user vote      |
| POST   | `/api/ratings/product/<int:product_id>`      | Yes  | No    | create or update user vote |
| DELETE | `/api/ratings/product/<int:product_id>`      | Yes  | No    | remove user vote           |

### `get_product_rating_stats`

Logic:

1. fetch product by ID
2. collect all `Rating` rows for the product
3. count thumbs up and thumbs down
4. calculate `positive_ratio = thumbs_up / total_votes`
5. `star_rating = positive_ratio * 5`
6. return JSON with vote counts and computed stats

### `get_user_product_rating`

Logic:

1. find rating row for current user and product
2. return whether the user has voted and which vote value

### `rate_product`

Logic:

1. require `vote` to be `1` or `-1`
2. check whether the user already rated this product
3. if yes, update the vote; if no, create new `Rating`
4. commit
5. recompute stats and return them

### `remove_rating`

Logic:

1. find user’s vote
2. if missing, return `404`
3. delete it
4. recompute rating stats
5. return success message and updated stats

---

### `routes/admin.py`

### Purpose

Provides admin profile and password management.

### Endpoints

| Method | Path                         | Auth | Admin | Description                 |
| ------ | ---------------------------- | ---- | ----- | --------------------------- |
| GET    | `/api/admin/settings`        | Yes  | Yes   | fetch admin profile         |
| PUT    | `/api/admin/settings`        | Yes  | Yes   | update admin username/email |
| PUT    | `/api/admin/change-password` | Yes  | Yes   | change admin password       |

### `get_settings`

Logic:

1. validate the user is admin via `@admin_required`
2. fetch `User` by current user id
3. return username and email as JSON

### `update_settings`

Logic:

1. fetch admin user
2. validate username not empty
3. validate email uniqueness if email provided
4. update `username` and `email`
5. commit
6. return updated profile JSON

### `change_password`

Logic:

1. require `current_password` and `new_password`
2. validate minimum password length of 6
3. verify old password with bcrypt
4. set new password hash and commit
5. return success message

---

### `routes/ai.py`

### Purpose

Contains AI-related endpoints for product search, proximity matching, recommendations, and retraining.

### Connected Files

Imports:

- `semantic_search`
- `get_similar_products`
- `cold_start_recommendations`
- `retrain_ai_models`
- `login_required`, `admin_required`

### Endpoints

| Method | Path                                   | Auth | Admin | Description                  |
| ------ | -------------------------------------- | ---- | ----- | ---------------------------- |
| POST   | `/api/ai/search`                       | No   | No    | semantic product search      |
| GET    | `/api/ai/similar/<int:product_id>`     | No   | No    | get similar products         |
| GET    | `/api/ai/recommendations/cold-start`   | No   | No    | cold-start recommendations   |
| GET    | `/api/ai/recommendations/personalized` | Yes  | No    | personalized recommendations |
| POST   | `/api/ai/retrain`                      | Yes  | Yes   | retrain AI model             |
| GET    | `/api/ai/status`                       | Yes  | Yes   | check AI model status        |

### `search_products`

Logic:

1. parse JSON body
2. require `query`
3. call `semantic_search(query, top_k=limit)`
4. return results and count

### `similar_products`

Logic:

1. read query param `limit`
2. call `get_similar_products(product_id, top_k=limit)`
3. return JSON with recommendation list

### `cold_start`

Logic:

1. call `cold_start_recommendations(top_k=limit)`
2. return list of product recommendations

### `personalized_recommendations`

Logic:

1. ensure JWT auth
2. get current user id
3. call `get_personalized_recommendations(current_user_id, top_k=limit)`
4. return results with type `personalized`

### `retrain`

Logic:

1. admin-only route
2. call `retrain_ai_models()`
3. return success or error message

### `ai_status`

Logic:

1. admin-only route
2. call `get_products_df()` and `get_index()`
3. return whether AI is loaded and how many vectors exist

---

### `routes/chatbot.py`

### Purpose

Manages chatbot conversations for authenticated users.

### Connected Files

Imports from `services.chatbot_service`:

- `get_chatbot_response`
- `get_chatbot_suggestions`
- `save_message`
- `get_session_messages`
- `create_session`
- `update_session_title`
- `delete_session`
- `get_user_sessions`

### Endpoints

| Method | Path                                              | Auth | Admin | Description                     |
| ------ | ------------------------------------------------- | ---- | ----- | ------------------------------- |
| POST   | `/api/chatbot/chat`                               | Yes  | No    | send a user message             |
| GET    | `/api/chatbot/sessions`                           | Yes  | No    | list user sessions              |
| POST   | `/api/chatbot/sessions`                           | Yes  | No    | create a session                |
| DELETE | `/api/chatbot/sessions/<int:session_id>`          | Yes  | No    | delete a session                |
| GET    | `/api/chatbot/sessions/<int:session_id>/messages` | Yes  | No    | fetch session messages          |
| GET    | `/api/chatbot/suggestions`                        | No   | No    | get sample chatbot prompts      |
| GET    | `/api/chatbot/status`                             | No   | No    | check if chatbot is operational |

### `chat`

Logic:

1. parse JSON body
2. require `query`
3. if session_id is missing, create a new session
4. save the user message
5. call `get_chatbot_response(query, top_k, threshold, session_id)`
6. save bot reply
7. update session title using the first prompt
8. return session id, query, response, status `success`

### `get_sessions`

Logic:

1. gets all sessions for the current user
2. returns them as a JSON list

### `create_new_session`

Logic:

1. optionally reads title from request
2. creates a session and returns its id

### `delete_session_route`

Logic:

1. call `delete_session(session_id, current_user_id)`
2. return `404` if not found or mismatch

### `get_messages`

Logic:

1. fetch all messages for a session
2. if session is invalid or not owned by user, return `404`
3. return messages

### `get_suggestions`

Logic:

1. call `get_chatbot_suggestions()`
2. return list of prompt suggestions

### `chatbot_status`

Logic:

1. gets model, index, and product dataframe
2. checks if all three are available
3. returns readiness information

---

## 8. Services Documentation

### `services/auth_service.py`

### Purpose

Contains registration and Google login logic, separated from route handling.

### Major functions

#### `register_user(username, email, password)`

- validates username, email, and password
- ensures email is not duplicate
- hashes password with bcrypt
- creates a `User` row and commits it
- creates a JWT token
- returns `{"token": ..., "user": ...}`

#### `login_user(email, password)`

- validates account info
- rejects Google-only accounts
- checks password with bcrypt
- creates token
- returns token and user profile

#### `google_login(id_token_str, client_id)`

- verifies Google token using `google.oauth2.id_token`
- extracts user email, name, and Google ID
- creates or updates the user account
- returns JSON token and user object

### Dependencies

- `models.user.User`
- `extensions.db`
- `utils.password`
- `utils.jwt_helper.create_jwt_token`
- Google auth libraries

---

### `services/email_service.py`

### Purpose

Sends customer email notifications when order status changes.

### Major function

#### `send_order_status_email(order, user_email, user_name, old_status, new_status)`

Parameters:

- `order` — SQLAlchemy `Order` object
- `user_email` — recipient email
- `user_name` — customer name
- `old_status` — previous order state
- `new_status` — next order state

Logic:

1. fetch SMTP config values from `current_app.config`
2. if config is incomplete, log an error and return `False`
3. create email subject and message body
4. iterate through order items to create an HTML item list
5. construct an HTML email using a styled template
6. send message using SMTP TLS
7. return `True` if successful, otherwise `False`

### Dependencies

- `flask.current_app`
- `smtplib`
- `email.mime` modules

---

### `services/ai_service.py`

### Purpose

This is the most important service module. It loads the AI models, manages product embeddings, performs semantic search, generates recommendations, and retrains the vector index.

### Global variables

- `_model` — SBERT model instance
- `_index` — FAISS index
- `_df` — product metadata dataframe
- `_models_path` — path to `ai_models/`
- `_enriched_description_cache` — LLM-enriched description cache

### Major functions

#### `load_ai_models()`

Purpose:

- load the latest FAISS index and metadata files from the `ai_models` folder
- if no latest version exists, fall back to `product_index_real.faiss` and `product_metadata_real.csv`
- load the SentenceTransformer model `all-MiniLM-L6-v2`

Return value:

- returns `True` on success, `False` on failure

#### `retrain_ai_models()`

Purpose:

- regenerate the product vector index using all products currently in the database
- save versioned `.faiss` and `.csv` backups with a timestamp
- save the current model as `product_index_latest.faiss` and `product_metadata_latest.csv`

Step-by-step:

1. query all `Product` rows from the database
2. combine name, category, description, and purpose into one text string per product
3. encode all texts using the loaded model
4. create a `FAISS IndexFlatL2` index
5. save a timestamped backup copy
6. save latest version
7. update global model variables
8. return count of products processed

#### `semantic_search(query, top_k=5)`

Purpose:

- search the product index using a query string
- returns top matching products by similarity score

Logic:

1. encode the query with SBERT
2. call FAISS search
3. for each result, fetch product metadata
4. fetch real-time stock and image data from the database
5. enrich the description if needed
6. return a list of results with similarity score

#### `get_similar_products(product_id, top_k=4)`

Purpose:

- find products that are conceptually near a given product

#### `cold_start_recommendations(top_k=6)`

Purpose:

- suggest premium or highly priced products to new users with no history

#### `get_user_interactions(user_id)`

Purpose:

- aggregate user behavior with weights:
  - purchase = `1.0`
  - cart = `0.7`
  - wishlist = `0.6`
  - rating up = `0.5`

This function checks:

- purchased products from `OrderItem` + `Order`
- cart entries from `Cart`
- wishlist items from `Wishlist`
- positive ratings from `Rating`

#### `get_personalized_recommendations(user_id, top_k=6)`

Purpose:

- compute recommendations based on all user interactions and similarity scores

Algorithm:

1. collect interactions and weights
2. for each interacted product, look up its embedding in FAISS
3. find similar products
4. add weighted similarity contributions into `candidate_scores`
5. remove products already interacted with
6. sort by score
7. return top recommendations
8. if not enough recommendations, supplement with cold-start fallback

### AI integration details

This file uses:

- `sentence_transformers.SentenceTransformer("all-MiniLM-L6-v2")`
- `faiss.IndexFlatL2`
- `pandas.DataFrame` metadata storage
- `ollama.generate` for description enhancement

The code also includes product description enrichment. If a description is weak or empty, it calls the local LLM to enhance the description while staying factual.

### Dependencies

- `pandas`
- `numpy`
- `faiss`
- `sentence_transformers`
- `ollama`
- `models.product.Product`
- `models.cart.Cart`
- `models.wishlist.Wishlist`
- `models.order.Order`, `OrderItem`
- `models.rating.Rating`

---

### `services/chatbot_service.py`

### Purpose

This service powers the product chatbot.

### major functions

#### `is_ollama_available()`

Checks whether Ollama is running and whether the configured model is available.

#### `get_all_product_names(df)`

Returns product names from the dataset.

#### `get_real_time_stock_for_chatbot(product_id)`

Fetches current stock directly from the database for a given product id.

#### `format_products_for_llm(df, max_products=50)`

Creates a string of product metadata for LLM context, including stock status and enriched descriptions.

#### `understand_and_find_products_with_llm(user_query, df)`

Asks the LLM to interpret a user query and find matching products from the product catalog.

#### `get_chatbot_response(user_query, top_k=5, similarity_threshold=0.3, session_id=None)`

This is the main chatbot function.

Logic:

1. load model, FAISS index, and product dataframe
2. check if Ollama model is available
3. if yes, ask the LLM to understand the query and find relevant products
4. if no product match is found, fall back to FAISS semantic search
5. if no match exists, return a fallback “not found” message
6. generate a natural-language response for the user

#### `generate_fallback_response_from_list(products)`

Creates a simple product list response if LLM search fails.

#### Session-related functions

- `create_session(user_id, title="New Conversation")`
- `save_message(session_id, role, content)`
- `get_session_messages(session_id, user_id)`
- `get_user_sessions(user_id)`
- `update_session_title(session_id, first_message)`
- `delete_session(session_id, user_id)`
- `load_session_history(session_id, user_id)`
- `get_session_by_id(session_id, user_id)`
- `get_chatbot_suggestions()`

### Dependencies

- `ollama`
- `models.chat_session.ChatSession`
- `models.chat_message.ChatMessage`
- `services.ai_service`

### Important note

The code uses the prompt text “ZamaAI” but the actual model integration is through Ollama and the `llama3.2:3b` model.

---

## 9. JWT, Password, and Security Helpers

### `utils/jwt_helper.py`

### Purpose

Provides JWT token creation and verification logic, plus auth decorators.

### Major functions

#### `create_jwt_token(user_id, email, remember_me=False)`

Logic:

1. if `remember_me` is true, use `JWT_REMEMBER_ME_HOURS` (default 720)
2. else use `JWT_EXPIRY_HOURS` (default 24)
3. create a payload containing:
   - `user_id`
   - `email`
   - `iat`
   - `exp`
4. encode with HS256 using `JWT_SECRET_KEY`
5. return token string

#### `verify_jwt_token(token)`

- calls `jwt.decode(...)`
- validates signature and expiry

#### `login_required(f)`

Decorator used to require authentication.

Logic:

1. reads `Authorization` header
2. expects `Bearer <token>`
3. validates token
4. if expired or invalid, returns `401`
5. passes `current_user_id` into the decorated function

#### `admin_required(f)`

Decorator used to require admin role.

Logic:

1. verifies the JWT
2. loads the user by `user_id`
3. if user does not exist, returns `401`
4. if `user.is_admin` is false, returns `403`
5. passes `current_user_id` to the function

### Expiry behavior

- normal login: 24 hours
- remember me login: 720 hours

### Security note

Token creation and validation happen centrally in this utility, so route files do not duplicate JWT logic.

---

### `utils/password.py`

### Purpose

Holds password hashing and verification functions.

### Major functions

#### `hash_password(plain_password)`

- uses `bcrypt.gensalt()`
- hashes the password
- returns a UTF-8 string

#### `verify_password(plain_password, hashed_password)`

- checks the given plain password against the stored bcrypt hash
- returns a boolean

### Hashing note

This project uses `bcrypt`, which is a secure password hashing mechanism.

---

## 10. Database Schema and Relationships

### Database engine

The app uses:

- Flask-SQLAlchemy
- SQLite by default: `sqlite:///swat_products.db`

### Core tables

| Table Name       | Purpose                             |
| ---------------- | ----------------------------------- |
| `users`          | stores user account info and roles  |
| `products`       | stores product catalog information  |
| `cart_items`     | per-user shopping carts             |
| `wishlist_items` | saved favorite products             |
| `orders`         | order summary information           |
| `order_items`    | snapshotted items within each order |
| `comments`       | product comments                    |
| `ratings`        | user thumbs-up/down ratings         |
| `chat_sessions`  | chatbot conversation sessions       |
| `chat_messages`  | individual messages in a session    |

### Table documentation

| Table Name       | Columns                                                                                                                                                  | Purpose                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `users`          | id, username, email, password, is_google_user, google_id, is_admin, created_at, phone, address, avatar                                                   | user authentication and profile data |
| `products`       | id, name, description, price, category, purpose, image_url, stock, featured, created_at, complete_setup_items                                            | catalog inventory                    |
| `cart_items`     | id, user_id, product_id, quantity, created_at, updated_at                                                                                                | user shopping cart items             |
| `wishlist_items` | id, user_id, product_id, created_at                                                                                                                      | user saved products                  |
| `orders`         | id, order_number, user_id, total_amount, status, payment_method, customer_name, customer_email, customer_phone, customer_address, created_at, updated_at | order summary                        |
| `order_items`    | id, order_id, product_id, quantity, price_at_time, product_name, product_image, created_at                                                               | product snapshot at order time       |
| `comments`       | id, user_id, product_id, content, created_at, updated_at                                                                                                 | product comments                     |
| `ratings`        | id, user_id, product_id, vote, created_at, updated_at                                                                                                    | product votes                        |
| `chat_sessions`  | id, user_id, title, created_at, updated_at                                                                                                               | chat session list                    |
| `chat_messages`  | id, session_id, role, content, created_at                                                                                                                | messages in each chat                |

### Relationships

- `users` to `products`: indirect via cart, wishlist, comments, ratings, orders
- `users` to `orders`: one-to-many
- `orders` to `order_items`: one-to-many
- `users` to `cart_items`: one-to-many
- `products` to `cart_items`: one-to-many
- `users` to `wishlist_items`: one-to-many
- `products` to `wishlist_items`: one-to-many
- `users` to `comments`: one-to-many
- `products` to `comments`: one-to-many
- `users` to `ratings`: one-to-many
- `products` to `ratings`: one-to-many
- `users` to `chat_sessions`: one-to-many
- `chat_sessions` to `chat_messages`: one-to-many

### Mermaid Diagram

```mermaid
 erDiagram
    USERS ||--o{ CART_ITEMS : owns
    USERS ||--o{ WISHLIST_ITEMS : owns
    USERS ||--o{ ORDERS : places
    USERS ||--o{ COMMENTS : writes
    USERS ||--o{ RATINGS : votes
    USERS ||--o{ CHAT_SESSIONS : creates

    PRODUCTS ||--o{ CART_ITEMS : contains
    PRODUCTS ||--o{ WISHLIST_ITEMS : saved_as
    PRODUCTS ||--o{ ORDER_ITEMS : snapshot_in
    PRODUCTS ||--o{ COMMENTS : receives
    PRODUCTS ||--o{ RATINGS : receives

    ORDERS ||--o{ ORDER_ITEMS : includes
    CHAT_SESSIONS ||--o{ CHAT_MESSAGES : has

    USERS {
        int id PK
        string username
        string email
        string password
        bool is_google_user
        bool is_admin
        datetime created_at
    }

    PRODUCTS {
        int id PK
        string name
        string category
        float price
        int stock
        bool featured
        text description
        text image_url
    }

    CART_ITEMS {
        int id PK
        int user_id FK
        int product_id FK
        int quantity
    }

    WISHLIST_ITEMS {
        int id PK
        int user_id FK
        int product_id FK
    }

    ORDERS {
        int id PK
        string order_number
        int user_id FK
        float total_amount
        string status
        string payment_method
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
        float price_at_time
        string product_name
    }

    COMMENTS {
        int id PK
        int user_id FK
        int product_id FK
        text content
    }

    RATINGS {
        int id PK
        int user_id FK
        int product_id FK
        int vote
    }

    CHAT_SESSIONS {
        int id PK
        int user_id FK
        string title
    }

    CHAT_MESSAGES {
        int id PK
        int session_id FK
        string role
        text content
    }
```

---

## 11. Full API Endpoint Table

| Method | Endpoint                                      | Auth Required | Admin Required | Description                     | Request Body                                           | Response                                                               |
| ------ | --------------------------------------------- | ------------- | -------------- | ------------------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------- |
| POST   | `/api/auth/register`                          | No            | No             | Register new user               | `{ username, email, password }`                        | `{ token, user }`                                                      |
| POST   | `/api/auth/login`                             | No            | No             | Login existing user             | `{ identifier/email, password, remember_me }`          | `{ token, user }`                                                      |
| POST   | `/api/auth/check-email`                       | No            | No             | Check if email exists           | `{ email }`                                            | `{ exists: bool }`                                                     |
| POST   | `/api/auth/forgot-password`                   | No            | No             | Reset password                  | `{ email, new_password }`                              | `{ message }`                                                          |
| POST   | `/api/auth/google-login`                      | No            | No             | Google sign-in                  | `{ credential }`                                       | `{ token, user }`                                                      |
| GET    | `/api/auth/me`                                | Yes           | No             | Get current user                | none                                                   | `{ user }`                                                             |
| GET    | `/api/products/`                              | No            | No             | List products, optional filters | query: `category`, `purpose`                           | `{ products }`                                                         |
| GET    | `/api/products/<product_id>`                  | No            | No             | Get product details             | none                                                   | `{ product }`                                                          |
| POST   | `/api/products/`                              | Yes           | Yes            | Create a product                | product fields                                         | `{ product }`                                                          |
| PUT    | `/api/products/<product_id>`                  | Yes           | Yes            | Update product                  | partial product object                                 | `{ product }`                                                          |
| DELETE | `/api/products/<product_id>`                  | Yes           | Yes            | Delete product                  | none                                                   | `{ message }`                                                          |
| GET    | `/api/cart/`                                  | Yes           | No             | Get cart items                  | none                                                   | `{ items }`                                                            |
| POST   | `/api/cart/`                                  | Yes           | No             | Add to cart                     | `{ product_id, quantity }`                             | `{ item }`                                                             |
| PUT    | `/api/cart/<cart_id>`                         | Yes           | No             | Update cart quantity            | `{ quantity }`                                         | `{ item }`                                                             |
| DELETE | `/api/cart/<cart_id>`                         | Yes           | No             | Remove cart item                | none                                                   | `{ message }`                                                          |
| GET    | `/api/orders/`                                | Yes           | No             | Get current user orders         | none                                                   | `{ orders }`                                                           |
| GET    | `/api/orders/admin/all`                       | Yes           | Yes            | Get all orders                  | optional `status` filter                               | `{ orders }`                                                           |
| PUT    | `/api/orders/admin/<order_id>/status`         | Yes           | Yes            | Admin status update             | `{ status }`                                           | `{ order, message }`                                                   |
| GET    | `/api/orders/<order_id>`                      | Yes           | No             | View one order                  | none                                                   | `{ order }`                                                            |
| POST   | `/api/orders/`                                | Yes           | No             | Create order from cart          | shipping/order data                                    | `{ order, message }`                                                   |
| PUT    | `/api/orders/<order_id>/status`               | Yes           | No             | Update order status             | `{ status }`                                           | `{ order, message }`                                                   |
| GET    | `/api/wishlist/`                              | Yes           | No             | Get wishlist                    | none                                                   | `{ items }`                                                            |
| POST   | `/api/wishlist/`                              | Yes           | No             | Add to wishlist                 | `{ product_id }`                                       | `{ item }`                                                             |
| DELETE | `/api/wishlist/<product_id>`                  | Yes           | No             | Remove from wishlist            | none                                                   | `{ message }`                                                          |
| POST   | `/api/wishlist/move-to-cart/<product_id>`     | Yes           | No             | Move item into cart             | none                                                   | `{ message }`                                                          |
| GET    | `/api/user/profile`                           | Yes           | No             | Get own profile                 | none                                                   | `{ user }`                                                             |
| PUT    | `/api/user/profile`                           | Yes           | No             | Update own profile              | partial profile data                                   | `{ user, message }`                                                    |
| PUT    | `/api/user/change-password`                   | Yes           | No             | Change own password             | `{ current_password, new_password, confirm_password }` | `{ message }`                                                          |
| GET    | `/api/comments/product/<product_id>`          | No            | No             | Get comments                    | none                                                   | `{ comments, total }`                                                  |
| POST   | `/api/comments/product/<product_id>`          | Yes           | No             | Create comment                  | `{ content }`                                          | `{ comment, message }`                                                 |
| DELETE | `/api/comments/<comment_id>`                  | Yes           | No             | Delete comment                  | none                                                   | `{ message }`                                                          |
| PUT    | `/api/comments/<comment_id>`                  | Yes           | No             | Update comment                  | `{ content }`                                          | `{ comment, message }`                                                 |
| GET    | `/api/ratings/product/<product_id>`           | No            | No             | Get ratings stats               | none                                                   | `{ thumbs_up, thumbs_down, total_votes, positive_ratio, star_rating }` |
| GET    | `/api/ratings/product/<product_id>/user`      | Yes           | No             | Get current user vote           | none                                                   | `{ has_voted, vote }`                                                  |
| POST   | `/api/ratings/product/<product_id>`           | Yes           | No             | Submit rating                   | `{ vote }`                                             | `{ action, message, stats }`                                           |
| DELETE | `/api/ratings/product/<product_id>`           | Yes           | No             | Remove user rating              | none                                                   | `{ message, stats }`                                                   |
| GET    | `/api/admin/settings`                         | Yes           | Yes            | Get admin config                | none                                                   | `{ username, email }`                                                  |
| PUT    | `/api/admin/settings`                         | Yes           | Yes            | Update admin profile            | `{ username, email }`                                  | `{ message, user }`                                                    |
| PUT    | `/api/admin/change-password`                  | Yes           | Yes            | Change admin password           | `{ current_password, new_password }`                   | `{ message }`                                                          |
| POST   | `/api/ai/search`                              | No            | No             | AI semantic search              | `{ query, limit }`                                     | `{ query, results, count }`                                            |
| GET    | `/api/ai/similar/<product_id>`                | No            | No             | Similar product recommendations | query: `limit`                                         | `{ product_id, recommendations, count }`                               |
| GET    | `/api/ai/recommendations/cold-start`          | No            | No             | Cold start recommendations      | query: `limit`                                         | `{ recommendations, count }`                                           |
| GET    | `/api/ai/recommendations/personalized`        | Yes           | No             | Personalized recommendations    | query: `limit`                                         | `{ user_id, recommendations, count, type }`                            |
| POST   | `/api/ai/retrain`                             | Yes           | Yes            | Retrain AI model                | none                                                   | `{ message, products_count, status }`                                  |
| GET    | `/api/ai/status`                              | Yes           | Yes            | AI model status                 | none                                                   | `{ loaded, products_count, index_vectors }`                            |
| POST   | `/api/chatbot/chat`                           | Yes           | No             | Ask chatbot                     | `{ query, session_id, top_k, threshold }`              | `{ session_id, query, response, status }`                              |
| GET    | `/api/chatbot/sessions`                       | Yes           | No             | List chat sessions              | none                                                   | `{ sessions, count }`                                                  |
| POST   | `/api/chatbot/sessions`                       | Yes           | No             | Create session                  | `{ title }`                                            | `{ session_id, message }`                                              |
| DELETE | `/api/chatbot/sessions/<session_id>`          | Yes           | No             | Delete session                  | none                                                   | `{ message }`                                                          |
| GET    | `/api/chatbot/sessions/<session_id>/messages` | Yes           | No             | Get session messages            | none                                                   | `{ session_id, messages, count }`                                      |
| GET    | `/api/chatbot/suggestions`                    | No            | No             | Get suggestion prompts          | none                                                   | `{ suggestions }`                                                      |
| GET    | `/api/chatbot/status`                         | No            | No             | Check chatbot readiness         | none                                                   | `{ ready, products_count, message }`                                   |
| GET    | `/api/health`                                 | No            | No             | App health check                | none                                                   | `{ status, message }`                                                  |

---

## 12. Authentication and Authorization

### JWT authentication

JWT is implemented in `utils/jwt_helper.py`.

When a user logs in successfully:

- the route calls `create_jwt_token(user_id, email, remember_me)`
- the server builds a payload with `user_id`, `email`, `iat`, and `exp`
- the token is signed with `HS256`
- the token is returned to the frontend as a Bearer token

### Token verification

JWT verification occurs in:

- `verify_jwt_token(token)`
- `login_required` decorator
- `admin_required` decorator

When a request reaches secured endpoints:

1. the `Authorization` header is read
2. the code expects a `Bearer` prefix
3. the token is decoded
4. if it is invalid or expired, the server returns `401`

### Token expiration and refresh

The code sets token expiry like this:

- normal login → `JWT_EXPIRY_HOURS` default `24`
- remember me → `JWT_REMEMBER_ME_HOURS` default `720`

There is no refresh-token mechanism implemented in the codebase; expiry is enforced by decoding JWT and checking `exp`.

### Role-based authorization

There are two permission levels:

- `login_required` → any authenticated user can access the route
- `admin_required` → the user must have `is_admin == True`

Examples:

- cart, wishlist, profile, orders, comments, ratings → login required
- admin product management and AI retraining → admin required

### Password hashing

Passwords are hashed using `bcrypt` from `utils/password.py`.

- `hash_password()` uses a random salt
- `verify_password()` checks the user-provided password against the stored hash

### Remember Me feature

This feature is implemented in `utils/jwt_helper.py` and used by the login route.

- when `remember_me` is `true`, token expiry increases from 24 hours to 720 hours
- the login route passes the value from request body to `create_jwt_token(...)`

---

## 13. AI Integration

### AI recommendation system

The AI logic is implemented mainly in `services/ai_service.py`.

#### Embeddings and FAISS

The backend uses:

- `SentenceTransformer("all-MiniLM-L6-v2")` for text embedding generation
- `faiss.IndexFlatL2` for nearest-neighbor search

The embeddings are generated from product text, including:

- name
- category
- description
- purpose
- combined text field

These vectors are saved into the `ai_models/` folder as `.faiss` and `.csv` files.

#### Personalized recommendations

The function `get_personalized_recommendations(user_id, top_k=6)` creates recommendations by analyzing the user’s:

- purchases
- cart entries
- wishlist entries
- positive ratings

The weights in code are:

- Purchase = `1.0`
- Cart = `0.7`
- Wishlist = `0.6`
- Rating = `0.5`

The algorithm then finds similar products to each interacted item and accumulates a weighted similarity score.

#### Cold-start recommendations

`cold_start_recommendations(top_k=6)` returns a fallback recommendation set based on higher-priced products when the user has no interaction history.

This is used as a fallback for first-time users.

#### Auto-retraining

Retraining is triggered automatically in `routes/products.py` after:

- create product
- update product
- delete product

The code uses background thread execution to avoid blocking the API response.

The retraining process:

1. loads all products from the database
2. builds combined text for each product
3. creates embeddings with the SBERT model
4. creates a new FAISS index
5. writes a timestamped backup copy
6. saves the model as the current latest version

The versioning pattern is:

- `product_index_YYYYMMDD_HHMMSS.faiss`
- `product_metadata_YYYYMMDD_HHMMSS.csv`
- `product_index_latest.faiss`
- `product_metadata_latest.csv`

---

### AI Chatbot (Ollama)

The chatbot is implemented in `services/chatbot_service.py` and exposed through `routes/chatbot.py`.

#### How it works

- the backend loads AI models and product metadata from `ai_service.py`
- user prompts are sent to `ollama.generate(model=llama3.2:3b, ...)`
- the LLM interprets the query and tries to find products from the available catalog
- if the LLM is unavailable or cannot find matches, the system falls back to FAISS similarity search

#### RAG-like flow

The code does not implement a full vector database retrieval pipeline in the strict RAG library sense, but it does follow a similar pattern:

1. the product catalog is converted into a text context list
2. the LLM receives all product data as context
3. the LLM chooses matching products based on the query
4. the response is generated based on those products

#### Out-of-stock handling

The chatbot checks `real_time_stock` before generating a response. If a product is out of stock, it tells the user clearly and identifies stock status in the answer.

#### Session management

Every chatbot interaction is associated with a session:

- `chat_sessions` stores conversation metadata
- `chat_messages` stores each user/bot message
- session titles are updated when a new message arrives

---

## 14. Migrations and Database Evolution

### What migrations are used for

Migrations let the team evolve the database schema without losing existing data.

The app uses Flask-Migrate with Alembic.

### Migration files in `migrations/versions/`

The backend has the following migration scripts:

- `c0bab1eb4416_admin_is_admin_to_users.py`
  - adds `is_admin` to `users`
- `d4e2f8a1b3c5_add_purpose_to_products.py`
  - adds `purpose` to `products`
- `e7a3c9d2f001_add_cart_items_table.py`
  - creates `cart_items`
- `1af0320fbf27_add_orders_and_order_items_tables.py`
  - creates `orders` and `order_items`
- `635f61f9ed89_add_wishlist_table.py`
  - creates `wishlist_items`
- `0746ef7c47bd_add_complete_setup_items_to_products.py`
  - adds `complete_setup_items` JSON column to products
- `e594b1fc6d18_add_phone_address_avatar_to_users.py`
  - adds phone, address, avatar to users
- `129db6e338b5_add_comments_and_ratings_tables.py`
  - creates comments and ratings tables
- `ee6fb892ea03_change_image_url_to_text.py`
  - changes `image_url` datatype from varchar to `Text`
- `2220add7b4f5_add_chat_sessions_and_messages_tables.py`
  - creates chat session and message tables

### How to run migrations

The standard pattern for Flask-Migrate is:

- `flask db init`
- `flask db migrate -m "message"`
- `flask db upgrade`

This project already contains migration scripts, so a developer would usually run:

- `flask db upgrade`

The migration environment file is `migrations/env.py`.

---

## 15. Configuration and Environment Variables

### `.env.example`

This file lists the expected environment variables:

- `SECRET_KEY`
- `JWT_SECRET_KEY`
- `JWT_EXPIRY_HOURS`
- `DATABASE_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `FRONTEND_URL`
- `MAIL_SERVER`
- `MAIL_PORT`
- `MAIL_USE_TLS`
- `MAIL_USERNAME`
- `MAIL_PASSWORD`
- `MAIL_DEFAULT_SENDER`

### Database configuration

- default database: SQLite `sqlite:///swat_products.db`
- configured in `config/db.py`

### Flask app configuration

- `SECRET_KEY`
- `DEBUG`
- `SQLALCHEMY_DATABASE_URI`
- `SQLALCHEMY_TRACK_MODIFICATIONS = False`
- `JWT_SECRET_KEY`
- `JWT_EXPIRY_HOURS`
- `JWT_REMEMBER_ME_HOURS`

### Email configuration

The app sets the following config for SMTP email sending:

- `MAIL_SERVER`
- `MAIL_PORT`
- `MAIL_USE_TLS`
- `MAIL_USERNAME`
- `MAIL_PASSWORD`
- `MAIL_DEFAULT_SENDER`

These values are used by `services/email_service.py`.

### CORS configuration

In `app.py`:

- `CORS(app, resources={r"/api/*": {"origins": [...]}})`
- allowed frontend origins include:
  - `http://localhost:5173`
  - `http://127.0.0.1:5173`
  - `http://localhost:3000`
  - `app.config.get("FRONTEND_URL")`

---

## 16. Error Handling

### Global error handlers

In `app.py`, the app defines handlers for:

- `404` — endpoint not found
- `405` — method not allowed
- `500` — internal server error

Responses are consistent JSON payloads:

- `{"error": "Endpoint not found."}`
- `{"error": "Method not allowed."}`
- `{"error": "Internal server error."}`

### Route-level error handling

Routes normally handle exceptions in one of these ways:

- `try/except ValueError` for input validation errors
- `try/except SQLAlchemyError` for model/database errors
- direct `return jsonify({"error": ...}), status_code`
- print debugging output for failed operations

### Example error cases

- invalid credentials: `401`
- missing fields: `400`
- stock not enough: `400`
- product not found: `404`
- forbidden action: `403`
- admin access denied: `403`

### Logging

The project uses Python `logging` in service files such as:

- `services/email_service.py`
- `services/ai_service.py`
- `services/chatbot_service.py`

This is mostly for operational and debugging messages.

---

## 17. Testing

### API testing approach

The project includes a Bruno collection or related API test setup in the broader project, but the backend folder itself does not contain a dedicated Python `tests/` directory in the files reviewed here.

### What is visible in the code

The API routes are structured to be testable by calling HTTP endpoints with JSON bodies and checking response status codes and payloads.

Typical tests a developer would write:

- register user successfully
- reject duplicate email
- login with correct credentials
- reject invalid password
- create and retrieve product
- add item to cart
- create order from cart
- update order status
- check AI semantic search returns product list
- call chatbot endpoint with a query

### AI testing guidance

Test AI features by:

1. ensuring the `ai_models` folder exists and contains valid `.faiss` and `.csv` files
2. starting the Flask app so `load_ai_models()` runs
3. hitting `/api/ai/search` with a query like “gaming keyboard”
4. hitting `/api/ai/recommendations/personalized` with a valid JWT
5. hitting `/api/chatbot/chat` with a valid session and query

---

## 18. Deployment and Local Setup

### Python version

The project specifies Python dependencies but no explicit Python version file appears in the backend folder. The user request mentions a requirement of Python 3.13, but this was not found in the code files reviewed here.

So, the best statement supported by the code is:

> The project is built for a modern Python environment compatible with the listed Flask and SQLAlchemy versions.

### Install dependencies

From the backend folder, run:

- `pip install -r requirements.txt`

### Required dependencies

The requirements file includes:

- Flask
- Flask-SQLAlchemy
- Flask-CORS
- Flask-Migrate
- PyJWT
- bcrypt
- python-dotenv
- google-auth
- google-auth-oauthlib
- requests
- Werkzeug

### Environment variables

Create a `.env` file using `.env.example` as a template.

### Run database migrations

Use:

- `flask db upgrade`

### Start the backend

From the backend folder:

- `python app.py`

This starts the app on:

- `0.0.0.0:5000`

### Local development note

The app runs in debug mode when executed directly, and it also auto-loads the AI models at app startup.

---

## 19. File-by-File Summary

### `app.py`

Main Flask app and entry point.

### `export_products.py`

Export utility for product records.

### `seed_admin.py`

Generates or updates an admin account.

### `seed_product_purposes.py`

Seeds use-case metadata onto products.

### `config/db.py`

Application configuration and environment settings.

### `extensions/__init__.py`

Shared SQLAlchemy instance.

### `models/user.py`

User account model.

### `models/product.py`

Product catalog model.

### `models/cart.py`

Cart item model.

### `models/order.py`

Order and order item models.

### `models/wishlist.py`

Wishlist model.

### `models/comment.py`

Product comment model.

### `models/rating.py`

Product rating model.

### `models/chat_session.py`

Chat session model.

### `models/chat_message.py`

Chat message model.

### `routes/auth.py`

Authentication endpoints.

### `routes/products.py`

Products API, CRUD, AI retraining trigger.

### `routes/cart.py`

Cart operations.

### `routes/orders.py`

Order creation and administration.

### `routes/wishlist.py`

Wishlist feature.

### `routes/user.py`

Profile management.

### `routes/comments.py`

Comment API.

### `routes/ratings.py`

Rating API.

### `routes/admin.py`

Admin settings API.

### `routes/ai.py`

AI search and recommendation endpoints.

### `routes/chatbot.py`

Chatbot session and chat endpoints.

### `services/auth_service.py`

Auth business logic.

### `services/email_service.py`

Order email notifications.

### `services/ai_service.py`

AI model and recommendation logic.

### `services/chatbot_service.py`

Chatbot logic and session management.

### `utils/jwt_helper.py`

JWT creation and validation.

### `utils/password.py`

bcrypt password hashing and verification.

### `migrations/env.py`

Migration environment setup.

### Migration version files

Schema evolution scripts for users, products, cart, orders, wishlist, comments, ratings, chat, and product setup metadata.

---

## 20. Final Architecture Summary

The backend is a Flask-based REST API that follows a conventional three-layer architecture:

- models: database schema and ORM entities
- routes: HTTP endpoints and request validation
- services: business logic and AI integrations

The app includes a strong AI layer, especially for:

- semantic search
- personalized recommendations
- cold-start recommendations
- chatbot assistance
- FAISS vector index management

It also has an e-commerce domain model involving:

- users
- products
- carts
- orders
- wishlist
- comments/ratings
- chatbot conversations

This backend is meant to support a modern frontend with secure authentication, dynamic product management, shopping flow, and AI-powered shopping assistance.

---

## 21. Conclusion

This backend is a complete, working-style Flask application for an e-commerce system with AI features. It is structured clearly enough for student learning, and each major layer has a defined responsibility:

- `models/` stores data
- `routes/` handles HTTP requests
- `services/` handles business logic and AI intelligence
- `utils/` handles security helpers
- `config/` manages environment and app settings
- `migrations/` keeps database schema changes versioned

The project is not just a basic store; it also includes advanced capabilities such as AI recommendations, vector search, chatbot context tracking, and order lifecycle management.
