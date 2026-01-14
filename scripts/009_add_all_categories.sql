-- حذف الأقسام القديمة وإضافة الأقسام الجديدة
DELETE FROM categories;

-- إعادة تعيين التسلسل
ALTER SEQUENCE categories_id_seq RESTART WITH 1;

-- إضافة الأقسام الرئيسية
INSERT INTO categories (name, display_order) VALUES
('سيارات', 1),
('ألعاب', 2),
('اشتراكات', 3),
('منازل', 4),
('ديكور', 5),
('أجهزة إلكترونية', 6),
('زينة', 7),
('حفلات', 8),
('اشتراكات مواقع', 9),
('ملابس', 10);

-- إضافة الأقسام الفرعية لقسم الملابس
INSERT INTO categories (name, parent_id, display_order) 
SELECT 'ملابس نساء', id, 1 FROM categories WHERE name = 'ملابس';

INSERT INTO categories (name, parent_id, display_order) 
SELECT 'ملابس رجال', id, 2 FROM categories WHERE name = 'ملابس';
