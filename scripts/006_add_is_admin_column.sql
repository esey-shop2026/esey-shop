-- إضافة عمود is_admin لجدول user_profiles
ALTER TABLE public.user_profiles 
ADD COLUMN IF NOT EXISTS is_admin BOOLEAN DEFAULT false;

-- جعل أول مستخدم مسجل أدمن (اختياري - يمكن تغييره يدوياً من لوحة Supabase)
-- UPDATE public.user_profiles 
-- SET is_admin = true 
-- WHERE email = 'your-admin-email@example.com';
