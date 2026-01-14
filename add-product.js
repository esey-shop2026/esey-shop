import { supabase } from "./lib/supabase.js"
import { getAllCategories, getSubcategories, getCategoryById } from "./lib/categories-data.js"

let selectedImages = []

// Initialize
document.addEventListener("DOMContentLoaded", async () => {
  loadCategories()
  setupEventListeners()
})

function loadCategories() {
  const categories = getAllCategories()
  const categorySelect = document.getElementById("category")

  categorySelect.innerHTML =
    '<option value="">اختر القسم</option>' +
    categories.map((cat) => `<option value="${cat.id}">${cat.name}</option>`).join("")
}

function loadSubcategories(parentId) {
  const subcategories = getSubcategories(parentId)
  const subcategoryGroup = document.getElementById("subcategoryGroup")
  const subcategorySelect = document.getElementById("subcategory")

  if (subcategories.length > 0) {
    subcategoryGroup.style.display = "block"
    subcategorySelect.innerHTML =
      '<option value="">اختر القسم الفرعي</option>' +
      subcategories.map((cat) => `<option value="${cat.id}">${cat.name}</option>`).join("")
    subcategorySelect.required = true
  } else {
    subcategoryGroup.style.display = "none"
    subcategorySelect.required = false
    subcategorySelect.value = ""
  }
}

// Setup event listeners
function setupEventListeners() {
  // Category change
  document.getElementById("category").addEventListener("change", (e) => {
    if (e.target.value) {
      loadSubcategories(e.target.value)
    } else {
      document.getElementById("subcategoryGroup").style.display = "none"
    }
  })

  // Image upload
  document.getElementById("images").addEventListener("change", handleImageSelect)

  // Form submit
  document.getElementById("addProductForm").addEventListener("submit", handleSubmit)
}

// Handle image selection
function handleImageSelect(e) {
  const files = Array.from(e.target.files)

  if (files.length > 10) {
    showNotification("يمكنك اختيار 10 صور كحد أقصى", "error")
    e.target.value = ""
    return
  }

  selectedImages = files
  displayImagePreviews()
}

// Display image previews
function displayImagePreviews() {
  const preview = document.getElementById("imagePreview")
  preview.innerHTML = ""

  selectedImages.forEach((file, index) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const div = document.createElement("div")
      div.className = "image-preview-item"
      div.innerHTML = `
        <img src="${e.target.result}" alt="Preview ${index + 1}">
        <button type="button" class="remove-image" onclick="removeImage(${index})">
          <i class="fas fa-times"></i>
        </button>
      `
      preview.appendChild(div)
    }
    reader.readAsDataURL(file)
  })
}

// Remove image
window.removeImage = (index) => {
  selectedImages.splice(index, 1)
  displayImagePreviews()

  const dataTransfer = new DataTransfer()
  selectedImages.forEach((file) => dataTransfer.items.add(file))
  document.getElementById("images").files = dataTransfer.files
}

// Get user IP
async function getUserIP() {
  try {
    const response = await fetch("https://api.ipify.org?format=json")
    const data = await response.json()
    return data.ip
  } catch (error) {
    console.error("Error getting IP:", error)
    return "unknown"
  }
}

// Handle form submit
async function handleSubmit(e) {
  e.preventDefault()

  const submitBtn = document.getElementById("submitBtn")
  submitBtn.disabled = true
  submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> جاري النشر...'

  try {
    const formData = new FormData(e.target)
    const phone = formData.get("phone")
    const sellerName = formData.get("sellerName")
    const productName = formData.get("productName")
    const description = formData.get("description")
    const price = formData.get("price")
    const categoryId = formData.get("subcategory") || formData.get("category")

    if (!categoryId) {
      throw new Error("يجب اختيار القسم")
    }

    const category = getCategoryById(categoryId)
    const categoryName = category ? category.name : "غير محدد"

    // Validate phone number
    if (!/^07[0-9]{8}$/.test(phone)) {
      throw new Error("رقم الهاتف غير صحيح. يجب أن يبدأ بـ 07 ويتكون من 10 أرقام")
    }

    // Validate images
    if (selectedImages.length === 0) {
      throw new Error("يجب اختيار صورة واحدة على الأقل")
    }

    // Get user IP
    const ipAddress = await getUserIP()

    // Check/Create phone user
    let { data: phoneUser, error: phoneError } = await supabase
      .from("phone_users")
      .select("*")
      .eq("phone", phone)
      .single()

    if (phoneError && phoneError.code !== "PGRST116") {
      throw phoneError
    }

    if (!phoneUser) {
      // Create new phone user
      const { data: newUser, error: createError } = await supabase
        .from("phone_users")
        .insert({
          phone: phone,
          ip_addresses: [ipAddress],
          device_count: 1,
        })
        .select()
        .single()

      if (createError) throw createError
      phoneUser = newUser
    } else {
      // Check if blocked
      if (phoneUser.is_blocked) {
        throw new Error("هذا الرقم محظور من النشر")
      }

      // Check device limit
      if (!phoneUser.ip_addresses.includes(ipAddress)) {
        if (phoneUser.device_count >= 5) {
          throw new Error("لقد وصلت للحد الأقصى من الأجهزة المسموح بها (5 أجهزة)")
        }

        // Add new IP
        const { error: updateError } = await supabase
          .from("phone_users")
          .update({
            ip_addresses: [...phoneUser.ip_addresses, ipAddress],
            device_count: phoneUser.device_count + 1,
            last_activity: new Date().toISOString(),
          })
          .eq("id", phoneUser.id)

        if (updateError) throw updateError
      } else {
        // Update last activity
        await supabase.from("phone_users").update({ last_activity: new Date().toISOString() }).eq("id", phoneUser.id)
      }
    }

    // Upload images to Supabase Storage
    const imageUrls = []
    for (let i = 0; i < selectedImages.length; i++) {
      const file = selectedImages[i]
      const fileName = `${Date.now()}_${i}_${file.name.replace(/[^a-zA-Z0-9.]/g, "_")}`

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, file)

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from("product-images").getPublicUrl(fileName)

      imageUrls.push(publicUrl)
    }

    // Create product
    const { data: product, error: productError } = await supabase
      .from("user_products")
      .insert({
        phone_user_id: phoneUser.id,
        name: productName,
        description: description,
        category_id: categoryId,
        category_name: categoryName,
        price: price,
        seller_name: sellerName,
        phone_number: phone,
        ip_address: ipAddress,
        is_approved: false,
      })
      .select()
      .single()

    if (productError) throw productError

    // Insert images
    for (let i = 0; i < imageUrls.length; i++) {
      await supabase.from("user_product_images").insert({
        user_product_id: product.id,
        image_url: imageUrls[i],
        display_order: i,
      })
    }

    // Send notification to admin via WhatsApp
    const adminPhone = "962799691748"
    const message = `
🆕 منتج جديد يحتاج موافقة!

📱 البائع: ${sellerName}
📞 الهاتف: ${phone}
🏷️ المنتج: ${productName}
📦 القسم: ${categoryName}
💰 السعر: ${price} د.أ
🌐 IP: ${ipAddress}

الرجاء المراجعة من لوحة التحكم
    `.trim()

    window.open(`https://wa.me/${adminPhone}?text=${encodeURIComponent(message)}`, "_blank")

    showNotification("تم نشر منتجك بنجاح! سيتم عرضه بعد موافقة الإدارة", "success")

    setTimeout(() => {
      window.location.href = "index.html"
    }, 2000)
  } catch (error) {
    console.error("Error submitting product:", error)
    showNotification(error.message || "حدث خطأ أثناء نشر المنتج", "error")
  } finally {
    submitBtn.disabled = false
    submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> نشر المنتج'
  }
}

// Show notification
function showNotification(message, type = "success") {
  const notification = document.createElement("div")
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: ${type === "success" ? "var(--gradient)" : "linear-gradient(135deg, #f44336, #e91e63)"};
    color: white;
    padding: 1rem 2rem;
    border-radius: 10px;
    box-shadow: 0 5px 20px rgba(0,0,0,0.2);
    z-index: 10000;
    animation: slideIn 0.3s ease-out;
  `
  notification.innerHTML = `<i class="fas fa-${type === "success" ? "check-circle" : "exclamation-circle"}"></i> ${message}`
  document.body.appendChild(notification)

  setTimeout(() => {
    notification.style.animation = "slideOut 0.3s ease-out"
    setTimeout(() => notification.remove(), 300)
  }, 4000)
}
