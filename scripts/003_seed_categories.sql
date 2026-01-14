-- إضافة الأقسام الافتراضية
INSERT INTO public.categories (name, name_en, icon, display_order) VALUES
('أدوات مطبخ', 'kitchen', 'utensils', 1),
('إكسسوارات سيارات', 'car', 'car', 2),
('عناية شخصية', 'personal', 'spray-can', 3),
('تنظيم البيت', 'home', 'home', 4),
('ملابس', 'clothes', 'tshirt', 5),
('ألعاب', 'toys', 'gamepad', 6)
ON CONFLICT DO NOTHING;
