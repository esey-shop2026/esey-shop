-- إنشاء جدول للمستخدمين بناءً على رقم الهاتف
CREATE TABLE IF NOT EXISTS public.phone_users (
    id SERIAL PRIMARY KEY,
    phone TEXT UNIQUE NOT NULL,
    ip_addresses TEXT[] DEFAULT '{}',
    device_count INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_blocked BOOLEAN DEFAULT FALSE,
    CONSTRAINT max_devices CHECK (device_count <= 5)
);

-- تعديل جدول user_products لدعم النظام الجديد
ALTER TABLE public.user_products
ADD COLUMN IF NOT EXISTS phone_number TEXT,
ADD COLUMN IF NOT EXISTS ip_address TEXT,
ADD COLUMN IF NOT EXISTS is_approved BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES auth.users(id);

-- إنشاء index لتسريع البحث
CREATE INDEX IF NOT EXISTS idx_phone_users_phone ON phone_users(phone);
CREATE INDEX IF NOT EXISTS idx_user_products_phone ON user_products(phone_number);
CREATE INDEX IF NOT EXISTS idx_user_products_ip ON user_products(ip_address);
CREATE INDEX IF NOT EXISTS idx_user_products_approved ON user_products(is_approved);

-- Function للتحقق من عدد الأجهزة
CREATE OR REPLACE FUNCTION check_device_limit(p_phone TEXT, p_ip TEXT)
RETURNS BOOLEAN AS $$
DECLARE
    v_user_record RECORD;
    v_ip_count INTEGER;
BEGIN
    -- البحث عن المستخدم
    SELECT * INTO v_user_record FROM phone_users WHERE phone = p_phone;
    
    -- إذا لم يكن موجود، إنشاء مستخدم جديد
    IF NOT FOUND THEN
        INSERT INTO phone_users (phone, ip_addresses, device_count)
        VALUES (p_phone, ARRAY[p_ip], 1);
        RETURN TRUE;
    END IF;
    
    -- التحقق من أن المستخدم غير محظور
    IF v_user_record.is_blocked THEN
        RETURN FALSE;
    END IF;
    
    -- التحقق من وجود IP في القائمة
    IF p_ip = ANY(v_user_record.ip_addresses) THEN
        RETURN TRUE;
    END IF;
    
    -- التحقق من عدد الأجهزة
    v_ip_count := array_length(v_user_record.ip_addresses, 1);
    IF v_ip_count >= 5 THEN
        RETURN FALSE;
    END IF;
    
    -- إضافة IP جديد
    UPDATE phone_users 
    SET ip_addresses = array_append(ip_addresses, p_ip),
        device_count = device_count + 1
    WHERE phone = p_phone;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- السماح للجميع بالقراءة من user_products
ALTER TABLE public.user_products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access to approved user products" ON public.user_products;
CREATE POLICY "Allow public read access to approved user products"
ON public.user_products FOR SELECT
USING (is_approved = true OR auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Allow insert for anyone" ON public.user_products;
CREATE POLICY "Allow insert for anyone"
ON public.user_products FOR INSERT
WITH CHECK (true);

-- السماح للجميع بالقراءة والكتابة من/إلى phone_users
ALTER TABLE public.phone_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read" ON public.phone_users;
CREATE POLICY "Allow public read"
ON public.phone_users FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Allow public insert" ON public.phone_users;
CREATE POLICY "Allow public insert"
ON public.phone_users FOR INSERT
WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update" ON public.phone_users;
CREATE POLICY "Allow public update"
ON public.phone_users FOR UPDATE
USING (true);
