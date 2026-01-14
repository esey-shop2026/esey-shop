import { db, storage, supabase } from "./lib/supabase.js"
import { ImageUploader } from "./lib/image-uploader.js"

// Global image uploader
let imageUploader

document.addEventListener("DOMContentLoaded", async () => {
  console.log("[v0] Checking authentication...")
  const user = await checkAuth()
  if (user) {
    console.log("[v0] User authenticated:", user.email)
    const userName = document.getElementById("userName")
    if (userName) {
      userName.textContent = user.user_metadata?.name || user.email
    }
    await loadMyProducts()
  }
})

async function checkAuth() {
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error || !session) {
      console.log("[v0] No session found, redirecting to login")
      alert("يجب عليك تسجيل الدخول أولاً لإضافة منتجات")
      window.location.href = "login.html"
      return null
    }

    return session.user
  } catch (err) {
    console.error("[v0] Auth check error:", err)
    window.location.href = "login.html"
    return null
  }
}

// Get current user
async function getCurrentUser() {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession()
    return session?.user || null
  } catch (err) {
    console.error("[v0] Get user error:", err)
    return null
  }
}

// Logout
async function logoutUser() {
  try {
    await supabase.auth.signOut()
    showNotification("تم تسجيل الخروج بنجاح")
    setTimeout(() => (window.location.href = "index.html"), 500)
  } catch (err) {
    console.error("[v0] Logout error:", err)
    window.location.href = "index.html"
  }
}

// Load My Products
async function loadMyProducts() {
  const user = await getCurrentUser()
  if (!user) return

  const { data: myProducts, error } = await db.userProducts.getByUser(user.id)

  if (error) {
    console.error("[v0] Error loading products:", error)
    showNotification("حدث خطأ في تحميل المنتجات")
    return
  }

  const grid = document.getElementById("myProductsGrid")

  if (!myProducts || myProducts.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
        <i class="fas fa-box-open" style="font-size: 4rem; color: var(--text-light); margin-bottom: 1rem;"></i>
        <p style="color: var(--text-light); font-size: 1.2rem;">لا توجد منتجات. ابدأ بإضافة منتجك الأول!</p>
      </div>
    `
    return
  }

  grid.innerHTML = myProducts
    .map(
      (product) => `
      <div class="product-card">
        <div style="position: relative;">
          <img src="${product.images && product.images.length > 0 ? product.images[0].image_url : "/placeholder.svg?height=280&width=300"}" alt="${product.name}" class="product-image">
          <span class="user-badge">منتجك</span>
          ${product.images && product.images.length > 1 ? `<span class="image-count-badge">${product.images.length} صورة</span>` : ""}
        </div>
        <div class="product-body">
          <div class="product-category">${product.category?.name || ""}</div>
          <h3 class="product-name">${product.name}</h3>
          <p class="product-description">${product.description}</p>
          <div class="product-footer">
            <span class="product-price">${Number.parseFloat(product.price).toFixed(2)} د.أ</span>
          </div>
          <div class="product-actions" style="display: flex; gap: 0.5rem; margin-top: 1rem;">
            <button class="btn btn-secondary" onclick="editMyProduct(${product.id})" style="flex: 1;">
              <i class="fas fa-edit"></i> تعديل
            </button>
            <button class="btn btn-danger" onclick="deleteMyProduct(${product.id})" style="flex: 1;">
              <i class="fas fa-trash"></i> حذف
            </button>
          </div>
        </div>
      </div>
    `,
    )
    .join("")
}

// Add Product Form
async function showAddMyProductForm() {
  const { data: categories } = await db.categories.getAll()

  const modalBody = document.getElementById("modalBody")
  modalBody.innerHTML = `
    <h2 style="margin-bottom: 2rem;">إضافة منتج جديد</h2>
    <form onsubmit="addMyProduct(event)" id="addProductForm">
      <div class="form-group">
        <label>اسم المنتج *</label>
        <input type="text" required name="name" placeholder="أدخل اسم المنتج">
      </div>
      <div class="form-group">
        <label>القسم *</label>
        <select required name="category_id">
          <option value="">اختر القسم</option>
          ${categories.map((cat) => `<option value="${cat.id}">${cat.name}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label>وصف المنتج *</label>
        <textarea required name="description" placeholder="صف منتجك بالتفصيل"></textarea>
      </div>
      <div class="form-group">
        <label>السعر (د.أ) *</label>
        <input type="number" required name="price" step="0.01" min="0" placeholder="0.00">
      </div>
      <div class="form-group">
        <label>صور المنتج * (حتى 30 صورة)</label>
        <div id="productImageUploader"></div>
      </div>
      <button type="submit" class="btn btn-primary btn-block" id="submitBtn">
        <i class="fas fa-spinner fa-spin" style="display: none;" id="submitSpinner"></i>
        إضافة المنتج
      </button>
    </form>
  `
  openModal()

  imageUploader = new ImageUploader("productImageUploader", {
    maxFiles: 30,
    onChange: (images) => {
      console.log("[v0] Images changed:", images.length)
    },
  })

  window.imageUploader = imageUploader
}

async function addMyProduct(e) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const user = await getCurrentUser()
  if (!user) {
    alert("يجب تسجيل الدخول أولاً")
    window.location.href = "login.html"
    return
  }

  const submitBtn = document.getElementById("submitBtn")
  const submitSpinner = document.getElementById("submitSpinner")

  const images = imageUploader.getImages()
  if (images.length === 0) {
    alert("يجب إضافة صورة واحدة على الأقل")
    return
  }

  submitBtn.disabled = true
  submitSpinner.style.display = "inline-block"

  try {
    const imageUrls = []
    for (const img of images) {
      if (!img.uploaded) {
        const { data, error } = await storage.uploadProductImage(img.file, user.id)
        if (error) throw error
        imageUrls.push(data.url)
      }
    }

    const productData = {
      user_id: user.id,
      name: formData.get("name"),
      description: formData.get("description"),
      category_id: Number.parseInt(formData.get("category_id")),
      price: Number.parseFloat(formData.get("price")),
      seller_name: user.user_metadata?.name || user.email,
      seller_contact: user.user_metadata?.phone || "",
    }

    const { data, error } = await db.userProducts.create(productData, imageUrls)

    if (error) throw error

    await loadMyProducts()
    closeModal()
    showNotification("تم إضافة المنتج بنجاح")
  } catch (error) {
    console.error("[v0] Error adding product:", error)
    alert("حدث خطأ في إضافة المنتج: " + error.message)
  } finally {
    submitBtn.disabled = false
    submitSpinner.style.display = "none"
  }
}

// Delete Product
async function deleteMyProduct(productId) {
  if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return

  const { error } = await db.userProducts.delete(productId)

  if (error) {
    console.error("[v0] Error deleting product:", error)
    showNotification("حدث خطأ في حذف المنتج")
    return
  }

  await loadMyProducts()
  showNotification("تم حذف المنتج بنجاح")
}

// Modal Functions
function openModal() {
  document.getElementById("modal").classList.add("open")
}

function closeModal() {
  document.getElementById("modal").classList.remove("open")
}

function showNotification(message) {
  const notification = document.createElement("div")
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--gradient);
    color: white;
    padding: 1rem 2rem;
    border-radius: 10px;
    box-shadow: 0 5px 20px rgba(0,0,0,0.2);
    z-index: 400;
    animation: slideIn 0.3s ease-out;
  `
  notification.textContent = message
  document.body.appendChild(notification)

  setTimeout(() => {
    notification.style.animation = "slideOut 0.3s ease-out"
    setTimeout(() => notification.remove(), 300)
  }, 3000)
}

// Make functions globally accessible
window.showAddMyProductForm = showAddMyProductForm
window.addMyProduct = addMyProduct
window.deleteMyProduct = deleteMyProduct
window.logoutUser = logoutUser
window.openModal = openModal
window.closeModal = closeModal
