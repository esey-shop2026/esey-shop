// مكون رفع الصور المتعددة
class ImageUploader {
  constructor(containerId, options = {}) {
    this.container = document.getElementById(containerId)
    this.maxFiles = options.maxFiles || 30
    this.maxSizePerFile = options.maxSizePerFile || 5 * 1024 * 1024 // 5MB
    this.allowedTypes = options.allowedTypes || ["image/jpeg", "image/png", "image/webp", "image/jpg"]
    this.images = []
    this.onChange = options.onChange || (() => {})

    this.init()
  }

  init() {
    this.render()
  }

  render() {
    this.container.innerHTML = `
      <div class="image-uploader">
        <div class="image-uploader-preview" id="imagePreviewGrid"></div>
        <div class="image-uploader-input">
          <input 
            type="file" 
            id="imageInput" 
            multiple 
            accept="${this.allowedTypes.join(",")}"
            style="display: none"
          >
          <label for="imageInput" class="image-upload-label">
            <i class="fas fa-cloud-upload-alt"></i>
            <span>اضغط لرفع الصور (حتى ${this.maxFiles} صورة)</span>
            <small>الصور المسموحة: JPG, PNG, WEBP (حد أقصى ${this.maxSizePerFile / (1024 * 1024)}MB لكل صورة)</small>
          </label>
        </div>
        <div class="image-uploader-info">
          <span id="imageCount">0</span> / ${this.maxFiles} صورة
        </div>
      </div>
    `

    const input = document.getElementById("imageInput")
    input.addEventListener("change", (e) => this.handleFiles(e.target.files))

    this.updatePreview()
  }

  async handleFiles(files) {
    const fileArray = Array.from(files)

    // التحقق من عدد الصور
    if (this.images.length + fileArray.length > this.maxFiles) {
      alert(`يمكنك رفع ${this.maxFiles} صورة كحد أقصى`)
      return
    }

    // معالجة كل ملف
    for (const file of fileArray) {
      // التحقق من النوع
      if (!this.allowedTypes.includes(file.type)) {
        alert(`نوع الملف ${file.name} غير مدعوم`)
        continue
      }

      // التحقق من الحجم
      if (file.size > this.maxSizePerFile) {
        alert(`حجم الملف ${file.name} كبير جداً (حد أقصى ${this.maxSizePerFile / (1024 * 1024)}MB)`)
        continue
      }

      // قراءة الصورة وإضافتها
      const preview = await this.readFileAsDataURL(file)
      this.images.push({
        file,
        preview,
        uploaded: false,
      })
    }

    this.updatePreview()
    this.onChange(this.images)
  }

  readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e) => resolve(e.target.result)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  updatePreview() {
    const grid = document.getElementById("imagePreviewGrid")
    const countSpan = document.getElementById("imageCount")

    if (this.images.length === 0) {
      grid.innerHTML = ""
      countSpan.textContent = "0"
      return
    }

    grid.innerHTML = this.images
      .map(
        (img, index) => `
      <div class="image-preview-item" data-index="${index}">
        <img src="${img.preview}" alt="صورة ${index + 1}">
        <div class="image-preview-overlay">
          <button type="button" class="image-preview-delete" onclick="imageUploader.removeImage(${index})">
            <i class="fas fa-trash"></i>
          </button>
          <button type="button" class="image-preview-move" onclick="imageUploader.moveImage(${index}, -1)" ${index === 0 ? "disabled" : ""}>
            <i class="fas fa-arrow-right"></i>
          </button>
          <button type="button" class="image-preview-move" onclick="imageUploader.moveImage(${index}, 1)" ${index === this.images.length - 1 ? "disabled" : ""}>
            <i class="fas fa-arrow-left"></i>
          </button>
        </div>
        <div class="image-preview-number">${index + 1}</div>
        ${img.uploaded ? '<div class="image-preview-uploaded"><i class="fas fa-check"></i></div>' : ""}
      </div>
    `,
      )
      .join("")

    countSpan.textContent = this.images.length
  }

  removeImage(index) {
    this.images.splice(index, 1)
    this.updatePreview()
    this.onChange(this.images)
  }

  moveImage(index, direction) {
    const newIndex = index + direction
    if (newIndex < 0 || newIndex >= this.images.length) return

    const temp = this.images[index]
    this.images[index] = this.images[newIndex]
    this.images[newIndex] = temp

    this.updatePreview()
    this.onChange(this.images)
  }

  getImages() {
    return this.images
  }

  clear() {
    this.images = []
    this.updatePreview()
    this.onChange(this.images)
  }

  setImages(images) {
    this.images = images.map((url) => ({
      file: null,
      preview: url,
      uploaded: true,
    }))
    this.updatePreview()
  }
}

// تصدير للاستخدام العام
window.ImageUploader = ImageUploader
