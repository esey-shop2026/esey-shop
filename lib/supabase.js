// Supabase Client Configuration
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm"

// الحصول على متغيرات البيئة من Vercel أو من المتغيرات العامة
const supabaseUrl = window.ENV?.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "YOUR_SUPABASE_URL"
const supabaseAnonKey =
  window.ENV?.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "YOUR_SUPABASE_ANON_KEY"

// إنشاء Supabase client للمتصفح
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
})

// دوال مساعدة للمصادقة
export const auth = {
  // تسجيل الدخول
  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    return { data, error }
  },

  // إنشاء حساب جديد
  async signUp(email, password, userData) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: userData.name,
          phone: userData.phone,
        },
        emailRedirectTo: window.location.origin + "/my-products.html",
      },
    })
    return { data, error }
  },

  // تسجيل الخروج
  async signOut() {
    const { error } = await supabase.auth.signOut()
    return { error }
  },

  // الحصول على المستخدم الحالي
  async getUser() {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()
    return { user, error }
  },

  // الحصول على الجلسة
  async getSession() {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()
    return { session, error }
  },

  // مراقبة تغييرات المصادقة
  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange(callback)
  },
}

// دوال للتعامل مع قاعدة البيانات
export const db = {
  // الأقسام
  categories: {
    async getAll() {
      const { data, error } = await supabase.from("categories").select("*").order("display_order")
      return { data, error }
    },

    async create(category) {
      const { data, error } = await supabase.from("categories").insert([category]).select()
      return { data, error }
    },

    async update(id, updates) {
      const { data, error } = await supabase.from("categories").update(updates).eq("id", id).select()
      return { data, error }
    },

    async delete(id) {
      const { error } = await supabase.from("categories").delete().eq("id", id)
      return { error }
    },
  },

  // المنتجات
  products: {
    async getAll() {
      const { data, error } = await supabase
        .from("products")
        .select(`
          *,
          category:categories(*),
          images:product_images(*)
        `)
        .order("created_at", { ascending: false })
      return { data, error }
    },

    async getById(id) {
      const { data, error } = await supabase
        .from("products")
        .select(`
          *,
          category:categories(*),
          images:product_images(*),
          reviews:reviews(*, user:user_profiles(*))
        `)
        .eq("id", id)
        .single()
      return { data, error }
    },

    async create(product, images = []) {
      // إضافة المنتج
      const { data: productData, error: productError } = await supabase
        .from("products")
        .insert([product])
        .select()
        .single()

      if (productError) return { data: null, error: productError }

      // إضافة الصور
      if (images.length > 0) {
        const imageRecords = images.map((url, index) => ({
          product_id: productData.id,
          image_url: url,
          display_order: index,
        }))

        const { error: imagesError } = await supabase.from("product_images").insert(imageRecords)

        if (imagesError) return { data: null, error: imagesError }
      }

      return { data: productData, error: null }
    },

    async update(id, updates) {
      const { data, error } = await supabase.from("products").update(updates).eq("id", id).select()
      return { data, error }
    },

    async delete(id) {
      const { error } = await supabase.from("products").delete().eq("id", id)
      return { error }
    },
  },

  // منتجات المستخدمين
  userProducts: {
    async getAll() {
      const { data, error } = await supabase
        .from("user_products")
        .select(`
          *,
          category:categories(*),
          images:user_product_images(*),
          user:user_profiles(name, phone)
        `)
        .order("created_at", { ascending: false })
      return { data, error }
    },

    async getByUser(userId) {
      const { data, error } = await supabase
        .from("user_products")
        .select(`
          *,
          category:categories(*),
          images:user_product_images(*)
        `)
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
      return { data, error }
    },

    async getById(id) {
      const { data, error } = await supabase
        .from("user_products")
        .select(`
          *,
          category:categories(*),
          images:user_product_images(*),
          user:user_profiles(*)
        `)
        .eq("id", id)
        .single()
      return { data, error }
    },

    async create(product, images = []) {
      const { data: productData, error: productError } = await supabase
        .from("user_products")
        .insert([product])
        .select()
        .single()

      if (productError) return { data: null, error: productError }

      if (images.length > 0) {
        const imageRecords = images.map((url, index) => ({
          user_product_id: productData.id,
          image_url: url,
          display_order: index,
        }))

        const { error: imagesError } = await supabase.from("user_product_images").insert(imageRecords)

        if (imagesError) return { data: null, error: imagesError }
      }

      return { data: productData, error: null }
    },

    async update(id, updates) {
      const { data, error } = await supabase.from("user_products").update(updates).eq("id", id).select()
      return { data, error }
    },

    async delete(id) {
      const { error } = await supabase.from("user_products").delete().eq("id", id)
      return { error }
    },
  },

  // التقييمات
  reviews: {
    async getByProduct(productId) {
      const { data, error } = await supabase
        .from("reviews")
        .select("*, user:user_profiles(*)")
        .eq("product_id", productId)
        .order("created_at", { ascending: false })
      return { data, error }
    },

    async create(review) {
      const { data, error } = await supabase.from("reviews").insert([review]).select()
      return { data, error }
    },

    async update(id, updates) {
      const { data, error } = await supabase.from("reviews").update(updates).eq("id", id).select()
      return { data, error }
    },

    async delete(id) {
      const { error } = await supabase.from("reviews").delete().eq("id", id)
      return { error }
    },
  },

  // السلة
  cart: {
    async getByUser(userId) {
      const { data, error } = await supabase
        .from("cart_items")
        .select(`
          *,
          product:products(*, images:product_images(*))
        `)
        .eq("user_id", userId)
      return { data, error }
    },

    async addItem(userId, productId, quantity = 1) {
      const { data, error } = await supabase
        .from("cart_items")
        .upsert(
          {
            user_id: userId,
            product_id: productId,
            quantity,
          },
          {
            onConflict: "user_id,product_id",
          },
        )
        .select()
      return { data, error }
    },

    async updateQuantity(id, quantity) {
      const { data, error } = await supabase.from("cart_items").update({ quantity }).eq("id", id).select()
      return { data, error }
    },

    async removeItem(id) {
      const { error } = await supabase.from("cart_items").delete().eq("id", id)
      return { error }
    },

    async clearCart(userId) {
      const { error } = await supabase.from("cart_items").delete().eq("user_id", userId)
      return { error }
    },
  },
}

// دوال رفع الصور
export const storage = {
  async uploadProductImage(file, userId) {
    const fileExt = file.name.split(".").pop()
    const fileName = `${userId}/${Date.now()}.${fileExt}`

    const { data, error } = await supabase.storage.from("product-images").upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
    })

    if (error) return { data: null, error }

    const {
      data: { publicUrl },
    } = supabase.storage.from("product-images").getPublicUrl(fileName)

    return { data: { path: fileName, url: publicUrl }, error: null }
  },

  async deleteImage(path) {
    const { error } = await supabase.storage.from("product-images").remove([path])
    return { error }
  },
}
