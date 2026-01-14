export const CATEGORIES = [
  {
    id: "cars",
    name: "سيارات",
    name_en: "cars",
    icon: "car",
    display_order: 1,
    has_subcategories: false,
  },
  {
    id: "games",
    name: "ألعاب",
    name_en: "games",
    icon: "gamepad",
    display_order: 2,
    has_subcategories: false,
  },
  {
    id: "subscriptions",
    name: "اشتراكات",
    name_en: "subscriptions",
    icon: "star",
    display_order: 3,
    has_subcategories: false,
  },
  {
    id: "houses",
    name: "منازل",
    name_en: "houses",
    icon: "home",
    display_order: 4,
    has_subcategories: false,
  },
  {
    id: "decor",
    name: "ديكور",
    name_en: "decor",
    icon: "couch",
    display_order: 5,
    has_subcategories: false,
  },
  {
    id: "electronics",
    name: "أجهزة إلكترونية",
    name_en: "electronics",
    icon: "laptop",
    display_order: 6,
    has_subcategories: false,
  },
  {
    id: "beauty",
    name: "زينة",
    name_en: "beauty",
    icon: "gem",
    display_order: 7,
    has_subcategories: false,
  },
  {
    id: "parties",
    name: "حفلات",
    name_en: "parties",
    icon: "birthday-cake",
    display_order: 8,
    has_subcategories: false,
  },
  {
    id: "web-subscriptions",
    name: "اشتراكات مواقع",
    name_en: "web_subscriptions",
    icon: "globe",
    display_order: 9,
    has_subcategories: false,
  },
  {
    id: "clothing",
    name: "ملابس",
    name_en: "clothing",
    icon: "tshirt",
    display_order: 10,
    has_subcategories: true,
  },
  {
    id: "clothing-women",
    name: "ملابس نساء",
    name_en: "clothing_women",
    icon: "female",
    parent_id: "clothing",
    display_order: 1,
  },
  {
    id: "clothing-men",
    name: "ملابس رجال",
    name_en: "clothing_men",
    icon: "male",
    parent_id: "clothing",
    display_order: 2,
  },
]

export function getAllCategories() {
  return CATEGORIES.filter((cat) => !cat.parent_id)
}

export function getSubcategories(parentId) {
  return CATEGORIES.filter((cat) => cat.parent_id === parentId)
}

export function getCategoryById(id) {
  return CATEGORIES.find((cat) => cat.id === id)
}
