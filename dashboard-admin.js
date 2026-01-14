import { supabase } from "./lib/supabase.js"
import { getCategoryById } from "./lib/categories-data.js"

const ADMIN_EMAIL = "moatsmabdeen118@gmail.com"

let currentAdmin = null

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
  await checkAdminAuth()
})

async function checkAdminAuth() {
  const {
    data: { session },
  } = await supabase.auth.getSession()

  if (session?.user?.email === ADMIN_EMAIL) {
    currentAdmin = session.user
    showAdmin()
  } else {
    document.getElementById("loginContainer").style.display = "flex"
    document.getElementById("adminContainer").style.display = "none"
  }
}

// Login Admin
async function loginAdmin(e) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const email = formData.get("email")
  const password = formData.get("password")

  const submitBtn = e.target.querySelector('button[type="submit"]')
  submitBtn.disabled = true
  submitBtn.textContent = "جاري تسجيل الدخول..."

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error || email !== ADMIN_EMAIL) {
    alert("البريد الإلكتروني أو كلمة المرور غير صحيحة")
    submitBtn.disabled = false
    submitBtn.textContent = "تسجيل الدخول"
    return
  }

  currentAdmin = data.user
  showAdmin()
}

// Logout Admin
async function logoutAdmin() {
  if (confirm("هل أنت متأكد من تسجيل الخروج؟")) {
    await supabase.auth.signOut()
    currentAdmin = null
    document.getElementById("loginContainer").style.display = "flex"
    document.getElementById("adminContainer").style.display = "none"
  }
}

// Show Admin
function showAdmin() {
  document.getElementById("loginContainer").style.display = "none"
  document.getElementById("adminContainer").style.display = "flex"
  loadDashboard()
}

// Show Section
function showSection(section) {
  document.querySelectorAll(".admin-section").forEach((s) => (s.style.display = "none"))
  document.getElementById(section).style.display = "block"

  document.querySelectorAll(".sidebar-link").forEach((link) => link.classList.remove("active"))
  event.target.closest(".sidebar-link").classList.add("active")

  if (section === "dashboard") loadDashboard()
  if (section === "products") loadProducts()
  if (section === "pending-products") loadPendingProducts()
  if (section === "phone-users") loadPhoneUsers()
}

async function loadDashboard() {
  const { data: products } = await supabase.from("products").select("id")
  const { data: pendingProducts } = await supabase.from("user_products").select("id").eq("is_approved", false)
  const { data: approvedProducts } = await supabase.from("user_products").select("id").eq("is_approved", true)
  const { data: phoneUsers } = await supabase.from("phone_users").select("id")

  document.getElementById("totalProducts").textContent = products?.length || 0
  document.getElementById("totalUserProducts").textContent = approvedProducts?.length || 0
  document.getElementById("totalUsers").textContent = phoneUsers?.length || 0

  const pendingEl = document.getElementById("totalOrders")
  if (pendingEl) {
    pendingEl.textContent = pendingProducts?.length || 0
    pendingEl.parentElement.querySelector(".stat-label").textContent = "منتجات معلقة"
  }
}

async function loadProducts() {
  const { data: products, error } = await supabase
    .from("products")
    .select(`
      *,
      category:categories(*),
      images:product_images(*)
    `)
    .order("created_at", { ascending: false })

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
            <td><img src="${product.images?.[0]?.image_url || "/placeholder.svg"}" alt="${product.name}" class="table-image"></td>
            <td>${product.name}</td>
            <td>${product.category?.name || ""}</td>
            <td>${Number.parseFloat(product.cost || 0).toFixed(2)} د.أ</td>
            <td>${Number.parseFloat(product.price).toFixed(2)} د.أ</td>
            <td style="color: var(--primary); font-weight: bold;">${Number.parseFloat(product.profit || 0).toFixed(2)} د.أ</td>
            <td>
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

async function loadPendingProducts() {
  const { data: products, error } = await supabase
    .from("user_products")
    .select(`
      *,
      images:user_product_images(*)
    `)
    .eq("is_approved", false)
    .order("created_at", { ascending: false })

  const table = document.getElementById("pendingProductsTable")

  if (error || !products || products.length === 0) {
    table.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 2rem;">لا توجد منتجات معلقة</p>'
    return
  }

  // Update: إضافة اسم القسم من الكود
  const productsWithCategories = products.map((p) => {
    const category = getCategoryById(p.category_id)
    return {
      ...p,
      categoryName: category ? category.name : p.category_name || "غير محدد",
    }
  })

  table.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>الصورة</th>
          <th>الاسم</th>
          <th>القسم</th>
          <th>السعر</th>
          <th>البائع</th>
          <th>الهاتف</th>
          <th>IP Address</th>
          <th>التاريخ</th>
          <th>الإجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${productsWithCategories
          .map(
            (product) => `
          <tr>
            <td>
              <img src="${product.images?.[0]?.image_url || "/placeholder.svg"}" alt="${product.name}" class="table-image" style="cursor: pointer;" onclick="showProductImages(${product.id}, 'pending')">
              ${product.images?.length > 1 ? `<span style="font-size: 0.7rem; color: var(--primary);">(+${product.images.length - 1})</span>` : ""}
            </td>
            <td>${product.name}</td>
            <td>${product.categoryName}</td>
            <td>${Number.parseFloat(product.price).toFixed(2)} د.أ</td>
            <td>${product.seller_name}</td>
            <td>
              <a href="https://wa.me/962${product.phone_number.substring(1)}" target="_blank" style="color: #25D366;">
                <i class="fab fa-whatsapp"></i> ${product.phone_number}
              </a>
            </td>
            <td><code style="font-size: 0.8rem;">${product.ip_address || "N/A"}</code></td>
            <td>${new Date(product.created_at).toLocaleDateString("ar")}</td>
            <td style="white-space: nowrap;">
              <button class="action-btn" style="background: #27ae60;" onclick="approveProduct(${product.id})">
                <i class="fas fa-check"></i>
              </button>
              <button class="action-btn delete" onclick="rejectProduct(${product.id})">
                <i class="fas fa-times"></i>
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

async function showProductImages(productId, type = "pending") {
  const table = type === "pending" ? "user_products" : "products"
  const imagesTable = type === "pending" ? "user_product_images" : "product_images"
  const foreignKey = type === "pending" ? "user_product_id" : "product_id"

  const { data: product } = await supabase
    .from(table)
    .select(`
      *,
      images:${imagesTable}(*)
    `)
    .eq("id", productId)
    .single()

  if (!product || !product.images || product.images.length === 0) {
    alert("لا توجد صور لهذا المنتج")
    return
  }

  const modalBody = document.getElementById("adminModalBody")
  modalBody.innerHTML = `
    <h2 style="margin-bottom: 1.5rem;">صور المنتج: ${product.name}</h2>
    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem;">
      ${product.images
        .map(
          (img, index) => `
        <div style="position: relative;">
          <img src="${img.image_url}" alt="صورة ${index + 1}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 10px; cursor: pointer;" onclick="window.open('${img.image_url}', '_blank')">
          <span style="position: absolute; top: 5px; left: 5px; background: rgba(0,0,0,0.7); color: white; padding: 0.3rem 0.6rem; border-radius: 5px; font-size: 0.8rem;">${index + 1}/${product.images.length}</span>
        </div>
      `,
        )
        .join("")}
    </div>
    <p style="margin-top: 1rem; color: var(--text-light); font-size: 0.9rem;">انقر على أي صورة لعرضها بالحجم الكامل</p>
  `
  openAdminModal()
}

async function approveProduct(productId) {
  if (!confirm("هل تريد الموافقة على هذا المنتج؟ سيظهر للجميع.")) return

  const { error } = await supabase
    .from("user_products")
    .update({
      is_approved: true,
      approved_at: new Date().toISOString(),
      approved_by: currentAdmin.id,
    })
    .eq("id", productId)

  if (error) {
    console.error("[v0] Error approving product:", error)
    alert("حدث خطأ في الموافقة على المنتج")
    return
  }

  alert("تمت الموافقة على المنتج بنجاح!")
  loadPendingProducts()
  loadDashboard()
}

async function rejectProduct(productId) {
  if (!confirm("هل تريد رفض وحذف هذا المنتج؟ لا يمكن التراجع عن هذا الإجراء.")) return

  const { error } = await supabase.from("user_products").delete().eq("id", productId)

  if (error) {
    console.error("[v0] Error rejecting product:", error)
    alert("حدث خطأ في رفض المنتج")
    return
  }

  alert("تم رفض وحذف المنتج بنجاح")
  loadPendingProducts()
  loadDashboard()
}

async function loadPhoneUsers() {
  const { data: users, error } = await supabase
    .from("phone_users")
    .select("*")
    .order("created_at", { ascending: false })

  const table = document.getElementById("phoneUsersTable")

  if (error || !users || users.length === 0) {
    table.innerHTML = '<p style="text-align: center; color: var(--text-light); padding: 2rem;">لا يوجد مستخدمين</p>'
    return
  }

  table.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>رقم الهاتف</th>
          <th>عدد الأجهزة</th>
          <th>IP Addresses</th>
          <th>تاريخ التسجيل</th>
          <th>الحالة</th>
          <th>الإجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${users
          .map(
            (user) => `
          <tr>
            <td>
              <a href="https://wa.me/962${user.phone.substring(1)}" target="_blank" style="color: #25D366;">
                <i class="fab fa-whatsapp"></i> ${user.phone}
              </a>
            </td>
            <td>${user.device_count}/5</td>
            <td>
              <details style="cursor: pointer;">
                <summary style="color: var(--primary);">${user.ip_addresses?.length || 0} عناوين</summary>
                <div style="margin-top: 0.5rem; font-size: 0.85rem;">
                  ${user.ip_addresses?.map((ip) => `<code style="display: block; margin: 0.2rem 0;">${ip}</code>`).join("") || "لا توجد"}
                </div>
              </details>
            </td>
            <td>${new Date(user.created_at).toLocaleDateString("ar")}</td>
            <td>
              <span style="padding: 0.3rem 0.8rem; border-radius: 5px; font-size: 0.85rem; background: ${user.is_blocked ? "#e74c3c" : "#27ae60"}; color: white;">
                ${user.is_blocked ? "محظور" : "نشط"}
              </span>
            </td>
            <td style="white-space: nowrap;">
              <button class="action-btn ${user.is_blocked ? "" : "delete"}" onclick="toggleBlockUser('${user.phone}', ${!user.is_blocked})">
                <i class="fas fa-${user.is_blocked ? "unlock" : "ban"}"></i>
              </button>
              <button class="action-btn" onclick="showUserProducts('${user.phone}')">
                <i class="fas fa-box"></i>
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

async function toggleBlockUser(phone, block) {
  const action = block ? "حظر" : "إلغاء حظر"
  if (!confirm(`هل تريد ${action} هذا المستخدم؟`)) return

  const { error } = await supabase.from("phone_users").update({ is_blocked: block }).eq("phone", phone)

  if (error) {
    console.error("[v0] Error toggling block:", error)
    alert(`حدث خطأ في ${action} المستخدم`)
    return
  }

  alert(`تم ${action} المستخدم بنجاح`)
  loadPhoneUsers()
}

async function showUserProducts(phone) {
  const { data: products } = await supabase
    .from("user_products")
    .select(`
      *,
      category:categories(*),
      images:user_product_images(*)
    `)
    .eq("phone_number", phone)
    .order("created_at", { ascending: false })

  const modalBody = document.getElementById("adminModalBody")

  if (!products || products.length === 0) {
    modalBody.innerHTML = `
      <h2>منتجات ${phone}</h2>
      <p style="text-align: center; color: var(--text-light); padding: 2rem;">لا توجد منتجات لهذا المستخدم</p>
    `
  } else {
    modalBody.innerHTML = `
      <h2 style="margin-bottom: 1.5rem;">منتجات ${phone} (${products.length})</h2>
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1rem; max-height: 60vh; overflow-y: auto;">
        ${products
          .map(
            (product) => `
          <div style="border: 1px solid #e0e0e0; border-radius: 10px; padding: 1rem;">
            <img src="${product.images?.[0]?.image_url || "/placeholder.svg"}" alt="${product.name}" style="width: 100%; height: 150px; object-fit: cover; border-radius: 8px; margin-bottom: 0.8rem;">
            <h4 style="margin-bottom: 0.5rem; font-size: 1rem;">${product.name}</h4>
            <p style="color: var(--primary); font-weight: bold; margin-bottom: 0.5rem;">${Number.parseFloat(product.price).toFixed(2)} د.أ</p>
            <p style="font-size: 0.85rem; color: var(--text-light);">
              ${product.is_approved ? '<span style="color: #27ae60;">✓ مُوافَق عليه</span>' : '<span style="color: #e74c3c;">⏳ معلق</span>'}
            </p>
          </div>
        `,
          )
          .join("")}
      </div>
    `
  }
  openAdminModal()
}

// Delete Product
async function deleteProduct(id) {
  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return

  const { error } = await supabase.from("products").delete().eq("id", id)

  if (error) {
    console.error("[v0] Error deleting product:", error)
    alert("حدث خطأ في حذف المنتج")
    return
  }

  alert("تم حذف المنتج بنجاح")
  loadProducts()
  loadDashboard()
}

// Modal Functions
function openAdminModal() {
  document.getElementById("adminModal").classList.add("open")
}

function closeAdminModal() {
  document.getElementById("adminModal").classList.remove("open")
}

// Make functions global
window.loginAdmin = loginAdmin
window.logoutAdmin = logoutAdmin
window.showSection = showSection
window.loadProducts = loadProducts
window.loadPendingProducts = loadPendingProducts
window.loadPhoneUsers = loadPhoneUsers
window.deleteProduct = deleteProduct
window.approveProduct = approveProduct
window.rejectProduct = rejectProduct
window.toggleBlockUser = toggleBlockUser
window.showUserProducts = showUserProducts
window.showProductImages = showProductImages
window.openAdminModal = openAdminModal
window.closeAdminModal = closeAdminModal
