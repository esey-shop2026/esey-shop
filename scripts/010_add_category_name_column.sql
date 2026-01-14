-- إضافة عمود category_name لحفظ اسم القسم مع المنتج
ALTER TABLE user_products ADD COLUMN IF NOT EXISTS category_name TEXT;

-- Update existing products with category names
UPDATE user_products SET category_name = 'غير محدد' WHERE category_name IS NULL;
