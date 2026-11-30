-- ====================================================================
-- ZEWAR BY KHUSHBOO — RELATIONAL DATABASE SCHEMA (SQL DDL)
-- Compatible with PostgreSQL, MySQL 8+, and SQLite 3
-- ====================================================================

-- 1. USERS & PATRONS TABLE
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(32),
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) DEFAULT 'patron', -- 'patron', 'patron-vip', 'admin', 'super_admin'
    tier VARCHAR(64) DEFAULT 'Royal Patron',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);

-- 2. USER ADDRESSES TABLE
CREATE TABLE IF NOT EXISTS user_addresses (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    street TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    pincode VARCHAR(20) NOT NULL,
    phone VARCHAR(32) NOT NULL,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_addresses_user ON user_addresses(user_id);

-- 3. CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(128) UNIQUE NOT NULL,
    name VARCHAR(128) NOT NULL,
    description TEXT,
    image_url TEXT,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);

-- 4. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(64) PRIMARY KEY,
    slug VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    category_id VARCHAR(64) REFERENCES categories(id) ON DELETE SET NULL,
    category_name VARCHAR(128),
    sku VARCHAR(64) UNIQUE,
    price_paise BIGINT NOT NULL,              -- E.g. 149900 = ₹1,499.00
    compare_at_price_paise BIGINT DEFAULT 0,  -- Strike-through MSRP
    cost_price_paise BIGINT DEFAULT 0,
    stock INT DEFAULT 0,
    is_best_seller BOOLEAN DEFAULT FALSE,
    is_new_arrival BOOLEAN DEFAULT FALSE,
    status VARCHAR(32) DEFAULT 'published',   -- 'draft', 'published', 'archived'
    rating NUMERIC(3, 2) DEFAULT 5.0,
    review_count INT DEFAULT 0,
    short_description TEXT,
    long_description TEXT,
    materials TEXT,
    dimensions TEXT,
    closure VARCHAR(255),
    weight_kg NUMERIC(6, 3) DEFAULT 0.150,
    images JSON,                             -- Array of image URLs
    tags JSON,                               -- Tag list ['kundan', 'bridal', 'necklace']
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_price ON products(price_paise);
CREATE INDEX IF NOT EXISTS idx_products_bestseller ON products(is_best_seller);

-- 5. PRODUCT VARIANTS TABLE
CREATE TABLE IF NOT EXISTS product_variants (
    id VARCHAR(64) PRIMARY KEY,
    product_id VARCHAR(64) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    name VARCHAR(128) NOT NULL,              -- E.g. '22k Gold Micron' / 'Rose Gold Finish'
    sku VARCHAR(64) NOT NULL,
    price_paise BIGINT NOT NULL,
    stock INT DEFAULT 0,
    image_url TEXT
);

CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);

-- 6. ORDERS TABLE
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(64) PRIMARY KEY,               -- E.g. 'ORD-9481'
    customer_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(32),
    subtotal_paise BIGINT NOT NULL,
    discount_paise BIGINT DEFAULT 0,
    shipping_paise BIGINT DEFAULT 0,
    tax_paise BIGINT DEFAULT 0,
    grand_total_paise BIGINT NOT NULL,
    payment_status VARCHAR(32) DEFAULT 'pending', -- 'pending', 'paid', 'failed', 'refunded'
    payment_method VARCHAR(64),
    transaction_id VARCHAR(128),
    fulfillment_status VARCHAR(32) DEFAULT 'unfulfilled', -- 'unfulfilled', 'processing', 'shipped', 'delivered', 'cancelled'
    courier VARCHAR(64),
    tracking_number VARCHAR(128),
    tracking_url TEXT,
    shipping_address JSON NOT NULL,
    billing_address JSON,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_fulfillment ON orders(fulfillment_status);

-- 7. ORDER ITEMS TABLE
CREATE TABLE IF NOT EXISTS order_items (
    id VARCHAR(64) PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id VARCHAR(64) REFERENCES products(id) ON DELETE SET NULL,
    variant_id VARCHAR(64),
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(64),
    price_paise BIGINT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    subtotal_paise BIGINT NOT NULL,
    image_url TEXT
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- 8. REVIEWS TABLE
CREATE TABLE IF NOT EXISTS reviews (
    id VARCHAR(64) PRIMARY KEY,
    product_id VARCHAR(64) NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255),
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title VARCHAR(255),
    excerpt TEXT NOT NULL,
    status VARCHAR(32) DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    verified_purchase BOOLEAN DEFAULT TRUE,
    reply TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);

-- 9. COUPONS & DISCOUNTS TABLE
CREATE TABLE IF NOT EXISTS coupons (
    id VARCHAR(64) PRIMARY KEY,
    code VARCHAR(64) UNIQUE NOT NULL,
    type VARCHAR(32) NOT NULL,            -- 'percent', 'fixed', 'free_shipping'
    value INT NOT NULL,                   -- Percentage or paise
    min_order_paise BIGINT DEFAULT 0,
    usage_limit INT DEFAULT 1000,
    used_count INT DEFAULT 0,
    first_order_only BOOLEAN DEFAULT FALSE,
    one_per_customer BOOLEAN DEFAULT TRUE,
    status VARCHAR(32) DEFAULT 'active',   -- 'active', 'inactive', 'expired'
    expiry_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);

-- 10. RETURNS & EXCHANGES TABLE
CREATE TABLE IF NOT EXISTS returns (
    id VARCHAR(64) PRIMARY KEY,
    order_id VARCHAR(64) NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    reason TEXT NOT NULL,
    status VARCHAR(32) DEFAULT 'requested', -- 'requested', 'approved', 'received', 'refunded', 'rejected'
    amount_paise BIGINT NOT NULL,
    admin_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_returns_order ON returns(order_id);

-- 11. NEWSLETTER SUBSCRIBERS TABLE
CREATE TABLE IF NOT EXISTS newsletters (
    id VARCHAR(64) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    source VARCHAR(64) DEFAULT 'footer',
    status VARCHAR(32) DEFAULT 'subscribed',
    subscribed_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_newsletters_email ON newsletters(email);

-- 12. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    user_name VARCHAR(255),
    action VARCHAR(64) NOT NULL,          -- 'CREATE', 'UPDATE', 'DELETE', 'LOGIN'
    entity VARCHAR(64) NOT NULL,          -- 'PRODUCT', 'ORDER', 'SETTINGS', etc.
    entity_id VARCHAR(64),
    ip_address VARCHAR(45),
    before_state JSON,
    after_state JSON,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);

