import { db } from "./lib/supabase.js"

// Admin credentials - يمكنك تغيير هذا لاستخدام Supabase Auth
const ADMIN_EMAIL = "moatsmabdeen118@gmail.com"
const ADMIN_PASSWORD = "asdjhvsgydfjwkQJKSjdhcjHDASGBYD@!#!@3"

// Check if logged in
let isLoggedIn = sessionStorage.getItem("adminLoggedIn") === "true"

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  if (isLoggedIn) {
    showAdmin()
  }
})

// Login
function login(e) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const email = formData.get("email")
  const password = formData.get("password")

  if (email === ADMIN_EMAIL && password === ADMIN_PASSWORD) {
    isLoggedIn = true
    sessionStorage.setItem("adminLoggedIn", "true")
    showAdmin()
  } else {
    alert("البريد الإلكتروني أو كلمة المرور غير صحيحة")
  }
}

// Logout
function logout() {
  isLoggedIn = false
  sessionStorage.removeItem("adminLoggedIn")
  document.getElementById("loginContainer").style.display = "flex"
  document.getElementById("adminContainer").style.display = "none"
}

// Show Admin
function showAdmin() {
  document.getElementById("loginContainer").style.display = "none"
  document.getElementById("adminContainer").style.display = "flex"
  loadDashboard()
  loadProducts()
  loadUserProducts()
}

// Show Section
function showSection(section) {
  document.querySelectorAll(".admin-section").forEach((s) => (s.style.display = "none"))
  document.getElementById(section).style.display = "block"

  document.querySelectorAll(".sidebar-link").forEach((link) => link.classList.remove("active"))
  event.target.closest(".sidebar-link").classList.add("active")

  if (section === "dashboard") loadDashboard()
  if (section === "products") loadProducts()
  if (section === "user-products") loadUserProducts()
}

async function loadDashboard() {
  const { data: products } = await db.products.getAll()
  const { data: userProducts } = await db.userProducts.getAll()

  document.getElementById("totalProducts").textContent = products?.length || 0
  document.getElementById("totalUserProducts").textContent = userProducts?.length || 0
  document.getElementById("totalOrders").textContent = "0"
  document.getElementById("totalRevenue").textContent = "0 د.أ"
}

async function loadProducts() {
  const { data: products, error } = await db.products.getAll()
  const table = document.getElementById("productsTable")

  if (error || !products || products.length === 0) {
    table.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 2rem;">لا توجد منتجات</p>'
    return
  }

  table.innerHTML = `
        <table class="table">
            <thead>
                <tr>
                    <th>الصورة</th>
                    <th>الاسم</th>
                    <th>القسم</th>
                    <th>التكلفة</th>
                    <th>السعر</th>
                    <th>الربح</th>
                    <th>الإجراءات</th>
                </tr>
            </thead>
            <tbody>
                ${products
                  .map(
                    (product) => `
                    <tr>
                        <td><img src="${product.images && product.images.length > 0 ? product.images[0].image_url : "/placeholder.svg"}" alt="${product.name}" class="table-image"></td>
                        <td>${product.name}</td>
                        <td>${product.category?.name || ""}</td>
                        <td>${Number.parseFloat(product.cost || 0).toFixed(2)} د.أ</td>
                        <td>${Number.parseFloat(product.price).toFixed(2)} د.أ</td>
                        <td style="color: var(--primary); font-weight: bold;">${Number.parseFloat(product.profit || 0).toFixed(2)} د.أ</td>
                        <td>
                            <button class="action-btn edit" onclick="editProduct(${product.id})">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn delete" onclick="deleteProduct(${product.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `,
                  )
                  .join("")}
            </tbody>
        </table>
    `
}

async function loadUserProducts() {
  const { data: userProducts, error } = await db.userProducts.getAll()
  const table = document.getElementById("userProductsTable")

  if (error || !userProducts || userProducts.length === 0) {
    table.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 2rem;">لا توجد منتجات</p>'
    return
  }

  table.innerHTML = `
        <table class="table">
            <thead>
                <tr>
                    <th>الصورة</th>
                    <th>الاسم</th>
                    <th>القسم</th>
                    <th>السعر</th>
                    <th>البائع</th>
                    <th>التواصل</th>
                    <th>الإجراءات</th>
                </tr>
            </thead>
            <tbody>
                ${userProducts
                  .map(
                    (product) => `
                    <tr>
                        <td><img src="${product.images && product.images.length > 0 ? product.images[0].image_url : "/placeholder.svg"}" alt="${product.name}" class="table-image"></td>
                        <td>${product.name}</td>
                        <td>${product.category?.name || ""}</td>
                        <td>${Number.parseFloat(product.price).toFixed(2)} د.أ</td>
                        <td>${product.seller_name}</td>
                        <td>${product.seller_contact}</td>
                        <td>
                            <button class="action-btn delete" onclick="deleteUserProduct(${product.id})">
                                <i class="fas fa-trash"></i>
                            </button>
                        </td>
                    </tr>
                `,
                  )
                  .join("")}
            </tbody>
        </table>
    `
}

// Add Product Form
function showAddProductForm() {
  const modalBody = document.getElementById("adminModalBody")
  modalBody.innerHTML = `
        <h2 style="margin-bottom: 2rem;">إضافة منتج جديد</h2>
        <form onsubmit="addProduct(event)">
            <div class="form-group">
                <label>اسم المنتج *</label>
                <input type="text" required name="name" placeholder="أدخل اسم المنتج">
            </div>
            <div class="form-group">
                <label>القسم *</label>
                <select required name="category">
                    <option value="">اختر القسم</option>
                    <option value="kitchen">أدوات مطبخ</option>
                    <option value="car">إكسسوارات سيارات</option>
                    <option value="personal">عناية شخصية</option>
                    <option value="home">تنظيم البيت</option>
                    <option value="clothes">ملابس</option>
                    <option value="toys">ألعاب</option>
                </select>
            </div>
            <div class="form-group">
                <label>الوصف *</label>
                <textarea required name="description" placeholder="صف المنتج"></textarea>
            </div>
            <div class="form-group">
                <label>التكلفة (د.أ) *</label>
                <input type="number" required name="cost" step="0.01" min="0" placeholder="0.00">
            </div>
            <div class="form-group">
                <label>الربح (د.أ)</label>
                <input type="number" name="profit" step="0.01" min="0" value="2.00">
                <small style="color: var(--text-light);">السعر النهائي = التكلفة + الربح</small>
            </div>
            <div class="form-group">
                <label>رابط الصورة *</label>
                <input type="url" required name="image" placeholder="https://example.com/image.jpg">
            </div>
            <button type="submit" class="btn btn-primary btn-block">إضافة المنتج</button>
        </form>
    `
  openAdminModal()
}

// Add Product
function addProduct(e) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const productData = Object.fromEntries(formData)

  const categoryNames = {
    kitchen: "أدوات مطبخ",
    car: "إكسسوارات سيارات",
    personal: "عناية شخصية",
    home: "تنظيم البيت",
    clothes: "ملابس",
    toys: "ألعاب",
  }

  const cost = Number.parseFloat(productData.cost)
  const profit = Number.parseFloat(productData.profit || 2)
  const price = cost + profit

  const products = JSON.parse(localStorage.getItem("eseyShop_products") || "[]")
  products.push({
    id: Date.now(),
    name: productData.name,
    description: productData.description,
    category: productData.category,
    categoryName: categoryNames[productData.category],
    cost: cost,
    profit: profit,
    price: price,
    image: productData.image,
    inStock: true,
  })

  localStorage.setItem("eseyShop_products", JSON.stringify(products))
  loadProducts()
  loadDashboard()
  closeAdminModal()
  alert("تمت إضافة المنتج بنجاح")
}

// Edit Product
function editProduct(index) {
  const products = JSON.parse(localStorage.getItem("eseyShop_products") || "[]")
  const product = products[index]

  const modalBody = document.getElementById("adminModalBody")
  modalBody.innerHTML = `
        <h2 style="margin-bottom: 2rem;">تعديل المنتج</h2>
        <form onsubmit="updateProduct(event, ${index})">
            <div class="form-group">
                <label>اسم المنتج *</label>
                <input type="text" required name="name" value="${product.name}">
            </div>
            <div class="form-group">
                <label>القسم *</label>
                <select required name="category">
                    <option value="kitchen" ${product.category === "kitchen" ? "selected" : ""}>أدوات مطبخ</option>
                    <option value="car" ${product.category === "car" ? "selected" : ""}>إكسسوارات سيارات</option>
                    <option value="personal" ${product.category === "personal" ? "selected" : ""}>عناية شخصية</option>
                    <option value="home" ${product.category === "home" ? "selected" : ""}>تنظيم البيت</option>
                    <option value="clothes" ${product.category === "clothes" ? "selected" : ""}>ملابس</option>
                    <option value="toys" ${product.category === "toys" ? "selected" : ""}>ألعاب</option>
                </select>
            </div>
            <div class="form-group">
                <label>الوصف *</label>
                <textarea required name="description">${product.description}</textarea>
            </div>
            <div class="form-group">
                <label>التكلفة (د.أ) *</label>
                <input type="number" required name="cost" step="0.01" min="0" value="${product.cost}">
            </div>
            <div class="form-group">
                <label>الربح (د.أ)</label>
                <input type="number" name="profit" step="0.01" min="0" value="${product.profit}">
            </div>
            <div class="form-group">
                <label>رابط الصورة *</label>
                <input type="url" required name="image" value="${product.image}">
            </div>
            <button type="submit" class="btn btn-primary btn-block">تحديث المنتج</button>
        </form>
    `
  openAdminModal()
}

// Update Product
function updateProduct(e, index) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const productData = Object.fromEntries(formData)

  const categoryNames = {
    kitchen: "أدوات مطبخ",
    car: "إكسسوارات سيارات",
    personal: "عناية شخصية",
    home: "تنظيم البيت",
    clothes: "ملابس",
    toys: "ألعاب",
  }

  const cost = Number.parseFloat(productData.cost)
  const profit = Number.parseFloat(productData.profit || 2)
  const price = cost + profit

  const products = JSON.parse(localStorage.getItem("eseyShop_products") || "[]")
  products[index] = {
    ...products[index],
    name: productData.name,
    description: productData.description,
    category: productData.category,
    categoryName: categoryNames[productData.category],
    cost: cost,
    profit: profit,
    price: price,
    image: productData.image,
  }

  localStorage.setItem("eseyShop_products", JSON.stringify(products))
  loadProducts()
  closeAdminModal()
  alert("تم تحديث المنتج بنجاح")
}

// Delete Product
function deleteProduct(index) {
  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return

  const products = JSON.parse(localStorage.getItem("eseyShop_products") || "[]")
  products.splice(index, 1)
  localStorage.setItem("eseyShop_products", JSON.stringify(products))
  loadProducts()
  loadDashboard()
  alert("تم حذف المنتج بنجاح")
}

// Delete User Product
function deleteUserProduct(index) {
  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return

  const userProducts = JSON.parse(localStorage.getItem("eseyShop_userProducts") || "[]")
  userProducts.splice(index, 1)
  localStorage.setItem("eseyShop_userProducts", JSON.stringify(userProducts))
  loadUserProducts()
  loadDashboard()
  alert("تم حذف المنتج بنجاح")
}

// Save Settings
function saveSettings(e) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const settings = Object.fromEntries(formData)
  localStorage.setItem("eseyShop_settings", JSON.stringify(settings))
  alert("تم حفظ الإعدادات بنجاح")
}

// Modal Functions
function openAdminModal() {
  document.getElementById("adminModal").classList.add("open")
}

function closeAdminModal() {
  document.getElementById("adminModal").classList.remove("open")
}

async function showAddCategoryForm() {
  const modalBody = document.getElementById("adminModalBody")
  modalBody.innerHTML = `
        <h2 style="margin-bottom: 2rem;">إضافة قسم جديد</h2>
        <form onsubmit="addCategory(event)">
            <div class="form-group">
                <label>اسم القسم بالعربي *</label>
                <input type="text" required name="name" placeholder="مثال: إلكترونيات">
            </div>
            <div class="form-group">
                <label>اسم القسم بالإنجليزي *</label>
                <input type="text" required name="name_en" placeholder="مثال: electronics">
            </div>
            <div class="form-group">
                <label>أيقونة القسم * (Font Awesome)</label>
                <input type="text" required name="icon" placeholder="مثال: laptop">
                <small>ابحث عن الأيقونات في fontawesome.com</small>
            </div>
            <div class="form-group">
                <label>ترتيب العرض</label>
                <input type="number" name="display_order" value="0" min="0">
            </div>
            <button type="submit" class="btn btn-primary btn-block">إضافة القسم</button>
        </form>
    `
  openAdminModal()
}

async function addCategory(e) {
  e.preventDefault()
  const formData = new FormData(e.target)

  const categoryData = {
    name: formData.get("name"),
    name_en: formData.get("name_en"),
    icon: formData.get("icon"),
    display_order: Number.parseInt(formData.get("display_order") || 0),
  }

  const { error } = await db.categories.create(categoryData)

  if (error) {
    console.error("[v0] Error adding category:", error)
    alert("حدث خطأ في إضافة القسم: " + error.message)
    return
  }

  closeAdminModal()
  alert("تمت إضافة القسم بنجاح")
  // Reload categories in main page
  window.location.reload()
}
