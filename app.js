import { supabase } from "./lib/supabase.js"
import { getAllCategories, getCategoryById } from "./lib/categories-data.js"

// Data Storage
let products = []
let userProducts = []
let cart = []
let currentFilter = "all"

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
  loadFromLocalStorage()
  loadCategories()
  await renderProducts()
  await renderUserProducts()
  updateCartUI()
})

// Load Categories
function loadCategories() {
  const categories = getAllCategories()

  const categoriesGrid = document.querySelector(".categories-grid")
  if (categoriesGrid) {
    categoriesGrid.innerHTML = categories
      .map(
        (cat) => `
        <div class="category-card" onclick="filterProducts('${cat.id}')">
          <i class="fas fa-${cat.icon}"></i>
          <h3>${cat.name}</h3>
        </div>
      `,
      )
      .join("")
  }

  const filterContainer = document.querySelector(".products-filter")
  if (filterContainer) {
    filterContainer.innerHTML = `
      <button class="filter-btn active" onclick="filterProducts('all')">الكل</button>
      ${categories.map((cat) => `<button class="filter-btn" onclick="filterProducts('${cat.id}')">${cat.name}</button>`).join("")}
    `
  }
}

// Render Products
async function renderProducts(filter = "all") {
  currentFilter = filter
  const grid = document.getElementById("productsGrid")
  if (!grid) return

  const { data: productsData, error } = await supabase
    .from("products")
    .select(`
      *,
      images:product_images(*)
    `)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error loading products:", error)
    grid.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; color: var(--text-light);">حدث خطأ في تحميل المنتجات</p>'
    return
  }

  // Add category name from code
  const productsWithCategories = productsData.map((p) => {
    const category = getCategoryById(p.category_id)
    return {
      ...p,
      category: category || { name: "غير محدد", name_en: "" },
    }
  })

  const filtered =
    filter === "all" ? productsWithCategories : productsWithCategories.filter((p) => p.category_id === filter)

  products = filtered

  if (filtered.length === 0) {
    grid.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; color: var(--text-light);">لا توجد منتجات في هذا القسم</p>'
    return
  }

  grid.innerHTML = filtered
    .map(
      (product) => `
        <div class="product-card" data-category="${product.category?.name_en || ""}" onclick="window.location.href='product-details.html?id=${product.id}'">
          <div style="position: relative;">
            <img src="${product.images && product.images.length > 0 ? product.images[0].image_url : "/placeholder.svg?height=280&width=300"}" alt="${product.name}" class="product-image">
            ${product.images && product.images.length > 1 ? `<span class="image-count-badge"><i class="fas fa-images"></i> ${product.images.length}</span>` : ""}
          </div>
          <div class="product-body">
            <div class="product-category">${product.category?.name || ""}</div>
            <h3 class="product-name">${product.name}</h3>
            <p class="product-description">${product.description}</p>
            <div class="product-footer">
              <div>
                <span class="product-price">${Number.parseFloat(product.price).toFixed(2)} د.أ</span>
                ${product.profit ? `<div class="product-profit">الربح: ${Number.parseFloat(product.profit).toFixed(2)} د.أ</div>` : ""}
              </div>
              <button class="add-to-cart-btn" onclick="event.stopPropagation(); addToCart(${product.id})">
                <i class="fas fa-cart-plus"></i>
              </button>
            </div>
          </div>
        </div>
    `,
    )
    .join("")
}

// Render User Products
async function renderUserProducts() {
  const grid = document.getElementById("userProductsGrid")
  if (!grid) return

  const { data: userProductsData, error } = await supabase
    .from("user_products")
    .select(`
      *,
      images:user_product_images(*)
    `)
    .eq("is_approved", true)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Error loading user products:", error)
    grid.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; color: var(--text-light);">حدث خطأ في تحميل المنتجات</p>'
    return
  }

  // Add category name from code
  const userProductsWithCategories = userProductsData.map((p) => {
    const category = getCategoryById(p.category_id)
    return {
      ...p,
      category: category || { name: p.category_name || "غير محدد" },
    }
  })

  userProducts = userProductsWithCategories

  if (userProductsWithCategories.length === 0) {
    grid.innerHTML =
      '<p style="grid-column: 1/-1; text-align: center; color: var(--text-light);">لا توجد منتجات معروضة من الأعضاء حالياً</p>'
    return
  }

  grid.innerHTML = userProductsWithCategories
    .map(
      (product) => `
        <div class="product-card user-product-card" onclick="window.location.href='product-details.html?id=${product.id}&type=user'">
          <div style="position: relative;">
            <img src="${product.images && product.images.length > 0 ? product.images[0].image_url : "/placeholder.svg?height=280&width=300"}" alt="${product.name}" class="product-image">
            <span class="user-badge">منتج عضو</span>
            ${product.images && product.images.length > 1 ? `<span class="image-count-badge"><i class="fas fa-images"></i> ${product.images.length}</span>` : ""}
          </div>
          <div class="product-body">
            <div class="product-category">${product.category?.name || ""}</div>
            <h3 class="product-name">${product.name}</h3>
            <p class="product-description">${product.description}</p>
            <div class="product-footer">
              <span class="product-price">${Number.parseFloat(product.price).toFixed(2)} د.أ</span>
            </div>
            <div class="seller-contact">
              <div class="seller-name">${product.seller_name}</div>
              <button class="contact-btn" onclick="event.stopPropagation(); contactSeller('${product.phone_number}')">
                <i class="fab fa-whatsapp"></i> تواصل مع البائع
              </button>
            </div>
          </div>
        </div>
    `,
    )
    .join("")
}

// Filter Products
function filterProducts(category) {
  // Update active filter button
  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.classList.remove("active")
    if ((category === "all" && btn.textContent === "الكل") || btn.textContent === getCategoryById(category)?.name) {
      btn.classList.add("active")
    }
  })

  renderProducts(category)
}

// Cart Functions
function addToCart(productId) {
  const product = products.find((p) => p.id === productId)
  if (!product) return

  const existingItem = cart.find((item) => item.id === productId)

  if (existingItem) {
    existingItem.quantity++
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.images?.[0]?.image_url || "/placeholder.svg",
      quantity: 1,
    })
  }

  updateCartUI()
  saveToLocalStorage()
  showNotification("تمت الإضافة إلى السلة")
}

function updateQuantity(index, change) {
  cart[index].quantity += change
  if (cart[index].quantity <= 0) {
    cart.splice(index, 1)
  }
  updateCartUI()
  saveToLocalStorage()
}

function removeFromCart(index) {
  cart.splice(index, 1)
  updateCartUI()
  saveToLocalStorage()
}

function updateCartSummary() {
  const subtotal = cart.reduce((sum, item) => sum + Number.parseFloat(item.price) * item.quantity, 0)
  const deliveryFee = 3.0
  const total = subtotal + deliveryFee

  document.getElementById("subtotal").textContent = subtotal.toFixed(2) + " د.أ"
  document.getElementById("deliveryFee").textContent = deliveryFee.toFixed(2) + " د.أ"
  document.getElementById("total").textContent = total.toFixed(2) + " د.أ"
}

function toggleCart() {
  document.getElementById("cartSidebar").classList.toggle("open")
}

// Checkout Form
function showCheckoutForm() {
  const subtotal = cart.reduce((sum, item) => sum + Number.parseFloat(item.price) * item.quantity, 0)

  const modalBody = document.getElementById("modalBody")
  modalBody.innerHTML = `
    <h2 style="margin-bottom: 2rem;">إتمام الطلب</h2>
    <form onsubmit="submitOrder(event)">
      <div class="form-group">
        <label>الاسم الكامل *</label>
        <input type="text" required name="name" placeholder="أدخل اسمك الكامل">
      </div>
      <div class="form-group">
        <label>رقم الهاتف *</label>
        <input type="tel" required name="phone" placeholder="07xxxxxxxx" pattern="07[0-9]{8}">
      </div>
      <div class="form-group">
        <label>المنطقة *</label>
        <select required name="location" onchange="updateDeliveryFee(this.value)">
          <option value="">اختر المنطقة</option>
          <option value="inside">داخل عمان (3 د.أ)</option>
          <option value="outside">خارج عمان (4 د.أ)</option>
        </select>
      </div>
      <div class="form-group">
        <label>العنوان بالتفصيل *</label>
        <textarea required name="address" placeholder="أدخل عنوانك بالتفصيل"></textarea>
      </div>
      <div class="form-group">
        <label>ملاحظات إضافية</label>
        <textarea name="notes" placeholder="أي ملاحظات على الطلب"></textarea>
      </div>
      <div class="summary-row">
        <span>المجموع الفرعي:</span>
        <span>${subtotal.toFixed(2)} د.أ</span>
      </div>
      <div class="summary-row">
        <span>التوصيل:</span>
        <span id="checkoutDeliveryFee">3.00 د.أ</span>
      </div>
      <div class="summary-row total">
        <span>الإجمالي:</span>
        <span id="checkoutTotal">${(subtotal + 3).toFixed(2)} د.أ</span>
      </div>
      <button type="submit" class="btn btn-primary btn-block" style="margin-top: 1rem;">
        تأكيد الطلب
      </button>
    </form>
  `
  openModal()
}

function updateDeliveryFee(location) {
  const subtotal = cart.reduce((sum, item) => sum + Number.parseFloat(item.price) * item.quantity, 0)
  const deliveryFee = location === "inside" ? 3.0 : 4.0
  const total = subtotal + deliveryFee

  document.getElementById("checkoutDeliveryFee").textContent = deliveryFee.toFixed(2) + " د.أ"
  document.getElementById("checkoutTotal").textContent = total.toFixed(2) + " د.أ"
}

function submitOrder(e) {
  e.preventDefault()
  const formData = new FormData(e.target)
  const orderData = Object.fromEntries(formData)

  const orderItems = cart.map((item) => `${item.name} (${item.quantity}x)`).join("\n")
  const deliveryFee = orderData.location === "inside" ? 3.0 : 4.0
  const subtotal = cart.reduce((sum, item) => sum + Number.parseFloat(item.price) * item.quantity, 0)
  const total = subtotal + deliveryFee

  const message = `
🛒 *طلب جديد من esey shop*

👤 *العميل:* ${orderData.name}
📱 *الهاتف:* ${orderData.phone}
📍 *المنطقة:* ${orderData.location === "inside" ? "داخل عمان" : "خارج عمان"}
🏠 *العنوان:* ${orderData.address}

📦 *المنتجات:*
${orderItems}

💰 *المجموع الفرعي:* ${subtotal.toFixed(2)} د.أ
🚚 *التوصيل:* ${deliveryFee.toFixed(2)} د.أ
💵 *الإجمالي:* ${total.toFixed(2)} د.أ

${orderData.notes ? `📝 *ملاحظات:* ${orderData.notes}` : ""}
  `.trim()

  const whatsappUrl = `https://wa.me/962799691748?text=${encodeURIComponent(message)}`
  window.open(whatsappUrl, "_blank")

  cart = []
  updateCartUI()
  saveToLocalStorage()
  closeModal()
  toggleCart()

  showNotification("تم إرسال طلبك! سنتواصل معك قريباً")
}

function contactSeller(phone) {
  if (phone && phone.startsWith("07")) {
    const cleanPhone = phone.replace(/\D/g, "")
    window.open(`https://wa.me/962${cleanPhone.substring(1)}`, "_blank")
  }
}

// Modal Functions
function openModal() {
  document.getElementById("modal").classList.add("open")
}

function closeModal() {
  document.getElementById("modal").classList.remove("open")
}

// Toggle Menu (Mobile)
function toggleMenu() {
  const nav = document.querySelector(".nav")
  if (nav) {
    nav.style.display = nav.style.display === "flex" ? "none" : "flex"
  }
}

// Notification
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
    z-index: 10000;
    animation: slideIn 0.3s ease-out;
  `
  notification.innerHTML = `<i class="fas fa-check-circle"></i> ${message}`
  document.body.appendChild(notification)

  setTimeout(() => {
    notification.style.animation = "slideOut 0.3s ease-out"
    setTimeout(() => notification.remove(), 300)
  }, 3000)
}

// Smooth Scroll
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener("click", function (e) {
    e.preventDefault()
    const target = document.querySelector(this.getAttribute("href"))
    if (target) {
      target.scrollIntoView({ behavior: "smooth" })
    }
  })
})

// Local Storage Functions
function saveToLocalStorage() {
  localStorage.setItem("eseyShop_cart", JSON.stringify(cart))
}

function loadFromLocalStorage() {
  const savedCart = localStorage.getItem("eseyShop_cart")
  if (savedCart) {
    cart = JSON.parse(savedCart)
  }
}

// Update Cart UI
function updateCartUI() {
  const cartCount = document.querySelector(".cart-count")
  const cartItems = document.getElementById("cartItems")

  if (!cartCount || !cartItems) return

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0)
  cartCount.textContent = totalItems

  if (cart.length === 0) {
    cartItems.innerHTML = `
      <div class="empty-cart">
        <i class="fas fa-shopping-cart"></i>
        <p>السلة فارغة</p>
      </div>
    `
    if (document.getElementById("subtotal")) {
      document.getElementById("subtotal").textContent = "0.00 د.أ"
      document.getElementById("deliveryFee").textContent = "0.00 د.أ"
      document.getElementById("total").textContent = "0.00 د.أ"
    }
    return
  }

  cartItems.innerHTML = cart
    .map(
      (item, index) => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" class="cart-item-image">
        <div class="cart-item-details">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${Number.parseFloat(item.price).toFixed(2)} د.أ</div>
          <div class="cart-item-quantity">
            <button class="qty-btn" onclick="updateQuantity(${index}, -1)">-</button>
            <span>${item.quantity}</span>
            <button class="qty-btn" onclick="updateQuantity(${index}, 1)">+</button>
          </div>
        </div>
        <button class="remove-btn" onclick="removeFromCart(${index})">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    `,
    )
    .join("")

  updateCartSummary()
}

// Make functions available globally
window.filterProducts = filterProducts
window.contactSeller = contactSeller
window.showCheckoutForm = showCheckoutForm
window.updateDeliveryFee = updateDeliveryFee
window.submitOrder = submitOrder
window.toggleCart = toggleCart
window.updateQuantity = updateQuantity
window.removeFromCart = removeFromCart
window.toggleMenu = toggleMenu
window.openModal = openModal
window.closeModal = closeModal
