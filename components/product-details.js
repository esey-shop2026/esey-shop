import { db, auth } from "../lib/supabase.js"

// Get product ID from URL
const urlParams = new URLSearchParams(window.location.search)
const productId = urlParams.get("id")
const isUserProduct = urlParams.get("type") === "user"

let currentProduct = null

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
  if (!productId) {
    window.location.href = "index.html"
    return
  }

  await loadProductDetails()
  await loadReviews()
  initializeZoom()
})

// Load Product Details
async function loadProductDetails() {
  let product, error

  if (isUserProduct) {
    const result = await db.userProducts.getById(productId)
    product = result.data
    error = result.error
  } else {
    const result = await db.products.getById(productId)
    product = result.data
    error = result.error
  }

  if (error || !product) {
    console.error("[v0] Error loading product:", error)
    alert("حدث خطأ في تحميل المنتج")
    window.location.href = "index.html"
    return
  }

  currentProduct = product
  displayProduct(product)
}

// Display Product
function displayProduct(product) {
  document.getElementById("productCategory").textContent = product.category?.name || ""
  document.getElementById("productTitle").textContent = product.name
  document.getElementById("productDescription").textContent = product.description
  document.getElementById("productPrice").textContent = `${Number.parseFloat(product.price).toFixed(2)} د.أ`

  if (product.profit && !isUserProduct) {
    document.getElementById("productProfit").textContent = `الربح: ${Number.parseFloat(product.profit).toFixed(2)} د.أ`
  } else {
    document.getElementById("productProfit").style.display = "none"
  }

  // Display images
  const images = product.images || []
  const mainImage = document.getElementById("mainImage")

  if (images.length > 0) {
    mainImage.src = images[0].image_url
    mainImage.alt = product.name

    // Display thumbnails
    const thumbnailGrid = document.getElementById("thumbnailGrid")
    thumbnailGrid.innerHTML = images
      .map(
        (img, index) => `
      <div class="thumbnail-item ${index === 0 ? "active" : ""}" onclick="changeMainImage('${img.image_url}', ${index})">
        <img src="${img.image_url}" alt="${product.name} - ${index + 1}">
      </div>
    `,
      )
      .join("")
  } else {
    mainImage.src = "/placeholder.svg?height=400&width=400"
    mainImage.alt = product.name
  }

  // Add to cart button
  const addToCartBtn = document.getElementById("addToCartBtn")
  if (isUserProduct) {
    addToCartBtn.style.display = "none"
  } else {
    addToCartBtn.onclick = () => addToCart(product.id)
  }
}

// Change Main Image
window.changeMainImage = (imageUrl, index) => {
  document.getElementById("mainImage").src = imageUrl

  // Update active thumbnail
  document.querySelectorAll(".thumbnail-item").forEach((item, i) => {
    item.classList.toggle("active", i === index)
  })
}

// Initialize Zoom
function initializeZoom() {
  const mainImageContainer = document.querySelector(".main-image-container")
  const mainImage = document.getElementById("mainImage")
  const zoomLens = document.getElementById("zoomLens")
  const zoomResult = document.getElementById("zoomResult")

  mainImageContainer.addEventListener("mousemove", (e) => {
    const rect = mainImageContainer.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    // Calculate lens position
    const lensX = x - zoomLens.offsetWidth / 2
    const lensY = y - zoomLens.offsetHeight / 2

    // Keep lens inside image
    const maxX = rect.width - zoomLens.offsetWidth
    const maxY = rect.height - zoomLens.offsetHeight

    zoomLens.style.left = `${Math.max(0, Math.min(lensX, maxX))}px`
    zoomLens.style.top = `${Math.max(0, Math.min(lensY, maxY))}px`

    // Calculate zoom result position
    const cx = zoomResult.offsetWidth / zoomLens.offsetWidth
    const cy = zoomResult.offsetHeight / zoomLens.offsetHeight

    zoomResult.style.backgroundImage = `url('${mainImage.src}')`
    zoomResult.style.backgroundSize = `${rect.width * cx}px ${rect.height * cy}px`
    zoomResult.style.backgroundPosition = `-${lensX * cx}px -${lensY * cy}px`
  })
}

// Load Reviews
async function loadReviews() {
  if (isUserProduct) {
    document.querySelector(".reviews-section").style.display = "none"
    return
  }

  const { data: reviews, error } = await db.reviews.getByProduct(productId)

  if (error) {
    console.error("[v0] Error loading reviews:", error)
    return
  }

  const reviewsList = document.getElementById("reviewsList")

  if (!reviews || reviews.length === 0) {
    reviewsList.innerHTML = `
      <div class="empty-reviews">
        <i class="fas fa-star"></i>
        <p>لا توجد تقييمات بعد. كن أول من يقيّم هذا المنتج!</p>
      </div>
    `
    return
  }

  // Calculate average rating
  const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
  displayStars(avgRating, reviews.length)

  reviewsList.innerHTML = reviews
    .map(
      (review) => `
    <div class="review-card">
      <div class="review-header">
        <div class="reviewer-info">
          <div class="reviewer-avatar">${review.user?.name?.[0] || "?"}</div>
          <div class="reviewer-details">
            <h4>${review.user?.name || "مستخدم"}</h4>
            <span class="review-date">${new Date(review.created_at).toLocaleDateString("ar-JO")}</span>
          </div>
        </div>
        <div class="review-stars">
          ${Array.from({ length: 5 }, (_, i) => `<i class="fas fa-star${i < review.rating ? "" : " far"}"></i>`).join("")}
        </div>
      </div>
      ${review.comment ? `<p class="review-comment">${review.comment}</p>` : ""}
    </div>
  `,
    )
    .join("")
}

// Display Stars
function displayStars(rating, count) {
  const starsContainer = document.getElementById("productStars")
  const fullStars = Math.floor(rating)
  const hasHalfStar = rating % 1 >= 0.5

  let starsHTML = ""
  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      starsHTML += '<i class="fas fa-star"></i>'
    } else if (i === fullStars && hasHalfStar) {
      starsHTML += '<i class="fas fa-star-half-alt"></i>'
    } else {
      starsHTML += '<i class="far fa-star"></i>'
    }
  }

  starsContainer.innerHTML = starsHTML
  document.getElementById("ratingCount").textContent = `(${count} تقييم)`
}

// Show Add Review Form
window.showAddReviewForm = async () => {
  const { user } = await auth.getUser()

  if (!user) {
    alert("يجب تسجيل الدخول لإضافة تقييم")
    window.location.href = "login.html"
    return
  }

  const modalBody = document.getElementById("modalBody")
  modalBody.innerHTML = `
    <h2 style="margin-bottom: 2rem;">إضافة تقييم</h2>
    <form onsubmit="submitReview(event)">
      <div class="form-group">
        <label>التقييم *</label>
        <div class="rating-input">
          ${Array.from({ length: 5 }, (_, i) => `<i class="far fa-star" data-rating="${i + 1}" onclick="selectRating(${i + 1})"></i>`).join("")}
        </div>
        <input type="hidden" name="rating" id="ratingInput" required>
      </div>
      <div class="form-group">
        <label>تعليقك</label>
        <textarea name="comment" placeholder="شاركنا رأيك في المنتج"></textarea>
      </div>
      <button type="submit" class="btn btn-primary btn-block">إضافة التقييم</button>
    </form>
  `
  openModal()
}

// Select Rating
window.selectRating = (rating) => {
  document.getElementById("ratingInput").value = rating
  document.querySelectorAll(".rating-input i").forEach((star, index) => {
    if (index < rating) {
      star.classList.remove("far")
      star.classList.add("fas")
    } else {
      star.classList.remove("fas")
      star.classList.add("far")
    }
  })
}

// Submit Review
window.submitReview = async (e) => {
  e.preventDefault()
  const formData = new FormData(e.target)

  const { user } = await auth.getUser()
  if (!user) return

  const reviewData = {
    product_id: productId,
    user_id: user.id,
    rating: Number.parseInt(formData.get("rating")),
    comment: formData.get("comment") || null,
  }

  const { error } = await db.reviews.create(reviewData)

  if (error) {
    console.error("[v0] Error adding review:", error)
    alert("حدث خطأ في إضافة التقييم")
    return
  }

  closeModal()
  await loadReviews()
  showNotification("تم إضافة تقييمك بنجاح")
}

// Add to Cart
async function addToCart(productId) {
  const { user } = await auth.getUser()

  if (!user) {
    alert("يجب تسجيل الدخول لإضافة منتجات للسلة")
    window.location.href = "login.html"
    return
  }

  const { error } = await db.cart.addItem(user.id, productId, 1)

  if (error) {
    console.error("[v0] Error adding to cart:", error)
    alert("حدث خطأ في إضافة المنتج للسلة")
    return
  }

  showNotification("تمت الإضافة إلى السلة")
  updateCartCount()
}

// Contact WhatsApp
window.contactWhatsApp = () => {
  const message = `مرحباً، أريد الاستفسار عن المنتج: ${currentProduct.name}`
  const whatsappUrl = `https://wa.me/962799691748?text=${encodeURIComponent(message)}`
  window.open(whatsappUrl, "_blank")
}

// Helper Functions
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

async function updateCartCount() {
  const { user } = await auth.getUser()
  if (!user) return

  const { data: cartItems } = await db.cart.getByUser(user.id)
  const count = cartItems?.reduce((sum, item) => sum + item.quantity, 0) || 0

  document.querySelector(".cart-count").textContent = count
}

function toggleCart() {
  document.getElementById("cartSidebar").classList.toggle("open")
}
