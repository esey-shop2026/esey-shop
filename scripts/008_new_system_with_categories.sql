-- حذف الجداول القديمة وإنشاء جداول جديدة

-- إنشاء جدول الأقسام الرئيسية
DROP TABLE IF EXISTS public.categories CASCADE;
CREATE TABLE public.categories (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    name_en TEXT NOT NULL,
    icon TEXT NOT NULL,
    parent_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- إضافة الأقسام الجديدة
INSERT INTO categories (name, name_en, icon, display_order) VALUES
('سيارات', 'cars', 'car', 1),
('ألعاب', 'toys', 'gamepad', 2),
('اشتراكات', 'subscriptions', 'ticket-alt', 3),
('منازل', 'houses', 'home', 4),
('ديكور', 'decor', 'couch', 5),
('أجهزة إلكترونية', 'electronics', 'laptop', 6),
('زينة', 'accessories', 'gem', 7),
('حفلات', 'parties', 'birthday-cake', 8),
('اشتراكات مواقع', 'web-subscriptions', 'globe', 9),
('ملابس', 'clothing', 'tshirt', 10);

-- إضافة أقسام فرعية للملابس
INSERT INTO categories (name, name_en, icon, parent_id, display_order) VALUES
('ملابس نساء', 'women-clothing', 'female', (SELECT id FROM categories WHERE name_en = 'clothing'), 1),
('ملابس رجال', 'men-clothing', 'male', (SELECT id FROM categories WHERE name_en = 'clothing'), 2);

-- جدول مستخدمي الهاتف (بدون تسجيل دخول)
DROP TABLE IF EXISTS public.phone_users CASCADE;
CREATE TABLE public.phone_users (
    id SERIAL PRIMARY KEY,
    phone TEXT NOT NULL UNIQUE,
    ip_addresses TEXT[] DEFAULT '{}',
    device_count INTEGER DEFAULT 0,
    is_blocked BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- جدول المنتجات المنشورة
DROP TABLE IF EXISTS public.user_products CASCADE;
CREATE TABLE public.user_products (
    id SERIAL PRIMARY KEY,
    phone_user_id INTEGER REFERENCES phone_users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    seller_name TEXT NOT NULL,
    seller_phone TEXT NOT NULL,
    ip_address TEXT NOT NULL,
    is_approved BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- جدول صور المنتجات
DROP TABLE IF EXISTS public.user_product_images CASCADE;
CREATE TABLE public.user_product_images (
    id SERIAL PRIMARY KEY,
    user_product_id INTEGER REFERENCES user_products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- جدول منتجات الأدمن
DROP TABLE IF EXISTS public.products CASCADE;
CREATE TABLE public.products (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE CASCADE,
    price DECIMAL(10, 2) NOT NULL,
    cost DECIMAL(10, 2),
    profit DECIMAL(10, 2),
    in_stock BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- جدول صور منتجات الأدمن
DROP TABLE IF EXISTS public.product_images CASCADE;
CREATE TABLE public.product_images (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- إعدادات Row Level Security
ALTER TABLE phone_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- السماح بالقراءة للجميع
CREATE POLICY "Allow public read on categories" ON categories FOR SELECT USING (true);
CREATE POLICY "Allow public read on products" ON products FOR SELECT USING (true);
CREATE POLICY "Allow public read on product_images" ON product_images FOR SELECT USING (true);
CREATE POLICY "Allow public read on approved user_products" ON user_products FOR SELECT USING (is_approved = true);
CREATE POLICY "Allow public read on user_product_images" ON user_product_images FOR SELECT USING (true);

-- السماح بالإدراج للجميع (سيتم التحكم من خلال التطبيق)
CREATE POLICY "Allow public insert on phone_users" ON phone_users FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert on user_products" ON user_products FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public insert on user_product_images" ON user_product_images FOR INSERT WITH CHECK (true);

-- Indexes
CREATE INDEX idx_user_products_phone ON user_products(phone_user_id);
CREATE INDEX idx_user_products_category ON user_products(category_id);
CREATE INDEX idx_user_products_approved ON user_products(is_approved);
CREATE INDEX idx_phone_users_phone ON phone_users(phone);
CREATE INDEX idx_categories_parent ON categories(parent_id);
