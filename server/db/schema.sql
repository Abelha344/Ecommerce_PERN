-- ShopHub — AliExpress-style e-commerce schema
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('customer', 'admin');
CREATE TYPE order_status AS ENUM (
  'pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'
);
CREATE TYPE payment_status AS ENUM (
  'requires_payment', 'processing', 'succeeded', 'failed', 'cancelled', 'refunded'
);

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name    VARCHAR(100) NOT NULL,
  last_name     VARCHAR(100) NOT NULL,
  role          user_role NOT NULL DEFAULT 'customer',
  phone         VARCHAR(30),
  avatar_url    TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT users_email_format CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL UNIQUE,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  icon        VARCHAR(50),
  image_url   TEXT,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             VARCHAR(255) NOT NULL,
  slug             VARCHAR(255) NOT NULL UNIQUE,
  description      TEXT,
  price_cents      INTEGER NOT NULL CHECK (price_cents > 0),
  compare_at_cents INTEGER,
  currency         CHAR(3) NOT NULL DEFAULT 'usd',
  sku              VARCHAR(100) UNIQUE,
  stock_quantity   INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  category_id      UUID REFERENCES categories (id) ON DELETE SET NULL,
  category         VARCHAR(100),
  seller_name      VARCHAR(150) NOT NULL DEFAULT 'ShopHub Official',
  rating_avg       NUMERIC(3,2) NOT NULL DEFAULT 0,
  rating_count     INTEGER NOT NULL DEFAULT 0,
  sold_count       INTEGER NOT NULL DEFAULT 0,
  free_shipping    BOOLEAN NOT NULL DEFAULT FALSE,
  is_flash_deal    BOOLEAN NOT NULL DEFAULT FALSE,
  flash_ends_at    TIMESTAMPTZ,
  image_url        TEXT,
  images           JSONB NOT NULL DEFAULT '[]'::jsonb,
  tags             JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  metadata         JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_slug ON products (slug);
CREATE INDEX idx_products_category ON products (category);
CREATE INDEX idx_products_category_id ON products (category_id);
CREATE INDEX idx_products_price ON products (price_cents);
CREATE INDEX idx_products_rating ON products (rating_avg DESC);
CREATE INDEX idx_products_sold ON products (sold_count DESC);
CREATE INDEX idx_products_flash ON products (is_flash_deal) WHERE is_flash_deal = TRUE;
CREATE INDEX idx_products_search ON products USING gin (
  to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(seller_name, ''))
);

CREATE TABLE product_reviews (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  rating      SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title       VARCHAR(200),
  body        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, user_id)
);

CREATE INDEX idx_reviews_product ON product_reviews (product_id);

CREATE TABLE wishlists (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  product_id  UUID NOT NULL REFERENCES products (id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, product_id)
);

CREATE TABLE orders (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  status                   order_status NOT NULL DEFAULT 'pending',
  payment_status           payment_status NOT NULL DEFAULT 'requires_payment',
  stripe_payment_intent_id VARCHAR(255) UNIQUE,
  stripe_client_secret     VARCHAR(255),
  subtotal_cents           INTEGER NOT NULL CHECK (subtotal_cents >= 0),
  tax_cents                INTEGER NOT NULL DEFAULT 0,
  shipping_cents           INTEGER NOT NULL DEFAULT 0,
  discount_cents           INTEGER NOT NULL DEFAULT 0,
  total_cents              INTEGER NOT NULL CHECK (total_cents >= 0),
  currency                 CHAR(3) NOT NULL DEFAULT 'usd',
  shipping_address         JSONB,
  billing_address          JSONB,
  tracking_number          VARCHAR(100),
  notes                    TEXT,
  paid_at                  TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_status ON orders (status);
CREATE INDEX idx_orders_created ON orders (created_at DESC);

CREATE TABLE order_items (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         UUID NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
  product_id       UUID REFERENCES products (id) ON DELETE SET NULL,
  product_name     VARCHAR(255) NOT NULL,
  product_sku      VARCHAR(100),
  product_image    TEXT,
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
  quantity         INTEGER NOT NULL CHECK (quantity > 0),
  line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_order_items_order ON order_items (order_id);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE PROCEDURE set_updated_at();

CREATE OR REPLACE FUNCTION refresh_product_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products SET
    rating_avg = COALESCE((SELECT ROUND(AVG(rating)::numeric, 2) FROM product_reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)), 0),
    rating_count = (SELECT COUNT(*) FROM product_reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id))
  WHERE id = COALESCE(NEW.product_id, OLD.product_id);
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_review_rating AFTER INSERT OR UPDATE OR DELETE ON product_reviews
  FOR EACH ROW EXECUTE PROCEDURE refresh_product_rating();

-- Categories
INSERT INTO categories (name, slug, icon, sort_order) VALUES
  ('Electronics', 'electronics', '⚡', 1),
  ('Fashion', 'fashion', '👗', 2),
  ('Home & Garden', 'home-garden', '🏠', 3),
  ('Beauty', 'beauty', '✨', 4),
  ('Sports', 'sports', '⚽', 5),
  ('Toys', 'toys', '🧸', 6),
  ('Automotive', 'automotive', '🚗', 7),
  ('Phones', 'phones', '📱', 8);

-- Rich product seed
INSERT INTO products (
  name, slug, description, price_cents, compare_at_cents, stock_quantity,
  category, seller_name, free_shipping, is_flash_deal, flash_ends_at,
  image_url, images, tags, sold_count, rating_avg, rating_count, sku
) VALUES
(
  'Wireless Noise-Cancelling Headphones',
  'wireless-headphones',
  'Premium over-ear Bluetooth headphones with active noise cancellation, 40-hour battery, and crystal-clear mic for calls. Perfect for travel and work.',
  4999, 8999, 120, 'electronics', 'AudioTech Store', TRUE, TRUE,
  NOW() + INTERVAL '2 days',
  'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',
  '["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600","https://images.unsplash.com/photo-1484704849700-f032a568e944?w=600"]'::jsonb,
  '["bestseller","flash"]'::jsonb, 2840, 4.7, 312, 'AUD-WH-001'
),
(
  'Smart Watch Pro Series X',
  'smart-watch-pro-x',
  'Fitness tracking, heart rate, SpO2, GPS, and 7-day battery. Water resistant to 50m. Compatible with iOS and Android.',
  7999, 12999, 85, 'electronics', 'GadgetHub Official', TRUE, TRUE,
  NOW() + INTERVAL '1 day',
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',
  '["https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"]'::jsonb,
  '["flash","new"]'::jsonb, 1520, 4.5, 198, 'GAD-SW-002'
),
(
  'Minimal LED Desk Lamp',
  'minimal-desk-lamp',
  'Adjustable brightness and color temperature. USB charging port. Sleek aluminum body for modern workspaces.',
  2499, 3999, 200, 'home-garden', 'HomeLuxe', TRUE, FALSE, NULL,
  'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600',
  '["https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600"]'::jsonb,
  '["home"]'::jsonb, 890, 4.3, 76, 'HOM-LP-003'
),
(
  'Leather Weekend Duffel Bag',
  'leather-weekend-bag',
  'Full-grain genuine leather duffel with brass hardware and adjustable shoulder strap. Fits 3–4 days of travel.',
  12900, 18900, 40, 'fashion', 'LuxeLeather Co', FALSE, FALSE, NULL,
  'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600',
  '["https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600"]'::jsonb,
  '["premium"]'::jsonb, 340, 4.8, 54, 'FAS-BG-004'
),
(
  '4K Action Camera Ultra',
  '4k-action-camera',
  'Waterproof to 30m, 4K60fps, image stabilization, Wi-Fi transfer. Includes mount kit and spare battery.',
  9999, 15999, 60, 'electronics', 'CamPro Global', TRUE, TRUE,
  NOW() + INTERVAL '3 days',
  'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600',
  '["https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=600"]'::jsonb,
  '["flash","outdoor"]'::jsonb, 1100, 4.6, 145, 'ELE-CAM-005'
),
(
  'Organic Skincare Gift Set',
  'organic-skincare-set',
  '5-piece vegan skincare routine: cleanser, toner, serum, moisturizer, and eye cream. Dermatologist tested.',
  3499, 5499, 150, 'beauty', 'GlowLab Beauty', TRUE, FALSE, NULL,
  'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600',
  '["https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600"]'::jsonb,
  '["beauty","gift"]'::jsonb, 2200, 4.4, 267, 'BEA-SK-006'
),
(
  'Yoga Mat Premium Extra Thick',
  'yoga-mat-premium',
  '10mm non-slip TPE yoga mat with carrying strap. Eco-friendly and sweat-resistant.',
  1999, 2999, 300, 'sports', 'FitLife Sports', TRUE, FALSE, NULL,
  'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600',
  '["https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600"]'::jsonb,
  '["fitness"]'::jsonb, 3100, 4.2, 401, 'SPO-YM-007'
),
(
  'Kids Building Blocks Mega Set',
  'kids-building-blocks',
  '500-piece colorful building blocks compatible with major brands. Ages 3+. Storage box included.',
  2799, 4299, 180, 'toys', 'PlayWorld Kids', TRUE, FALSE, NULL,
  'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600',
  '["https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600"]'::jsonb,
  '["kids","gift"]'::jsonb, 980, 4.6, 112, 'TOY-BB-008'
),
(
  'Car Phone Mount Magnetic',
  'car-phone-mount',
  'Strong magnetic vent mount for all smartphones. One-hand operation, 360° rotation.',
  999, 1999, 500, 'automotive', 'AutoGear Direct', TRUE, TRUE,
  NOW() + INTERVAL '12 hours',
  'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600',
  '["https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600"]'::jsonb,
  '["flash","car"]'::jsonb, 5600, 4.1, 890, 'AUT-MT-009'
),
(
  'Flagship Smartphone 256GB',
  'flagship-smartphone-256',
  '6.7" AMOLED 120Hz, triple camera 108MP, 5000mAh, 65W fast charge, 5G. Dual SIM.',
  49999, 69999, 45, 'phones', 'PhoneZone Official', TRUE, FALSE, NULL,
  'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600',
  '["https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600","https://images.unsplash.com/photo-1592890288564-76628a30a098?w=600"]'::jsonb,
  '["flagship","5g"]'::jsonb, 720, 4.9, 203, 'PHN-FS-010'
),
(
  'Wireless Earbuds TWS Pro',
  'wireless-earbuds-tws',
  'True wireless earbuds with ENC mic, touch controls, IPX5, and 28-hour case battery.',
  2999, 5999, 250, 'electronics', 'AudioTech Store', TRUE, TRUE,
  NOW() + INTERVAL '18 hours',
  'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600',
  '["https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600"]'::jsonb,
  '["flash","bestseller"]'::jsonb, 8900, 4.5, 1204, 'AUD-EB-011'
),
(
  'Cotton Oversized Hoodie',
  'cotton-oversized-hoodie',
  'Soft heavyweight cotton blend hoodie. Unisex fit. Available in multiple colors. Machine washable.',
  3299, 4999, 160, 'fashion', 'StreetWear Daily', TRUE, FALSE, NULL,
  'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600',
  '["https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600"]'::jsonb,
  '["fashion"]'::jsonb, 1450, 4.3, 188, 'FAS-HD-012'
);

-- Link category_id
UPDATE products p SET category_id = c.id
FROM categories c WHERE c.slug = p.category;

-- Demo admin (password: password123)
INSERT INTO users (email, password_hash, first_name, last_name, role)
VALUES (
  'admin@shophub.com',
  '$2b$12$nDiPks0XQ7kIritl1csmVO17wi0O.tLd6pQ/lzZQVJIHzKDG7ewu6',
  'Admin',
  'User',
  'admin'
);
