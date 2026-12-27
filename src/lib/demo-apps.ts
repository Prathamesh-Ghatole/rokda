export type DemoAppId =
  | "rokda"
  | "swiggy"
  | "zomato"
  | "blinkit"
  | "amazon"
  | "myntra"
  | "meesho";

export type PaymentAppId = "phonepe" | "gpay";

export type DemoItem = {
  name: string;
  price: number;
  /** Brand/vendor sub-label shown under item name (e.g. "Paradise", "Nike"). */
  vendor?: string;
};

export type DemoApp = {
  id: DemoAppId;
  label: string;
  /** Tile background on home screen (brand color). */
  tileColorBg: string;
  /** Tile foreground colour (letter). */
  tileColorFg: string;
  /** Top status/app bar colour inside the fake shopping app. */
  appBarBg: string;
  appBarFg: string;
  tileInitial: string;
  /** Hinglish Rokda-bhai intervention when user tries to add an item. */
  bhaiLineOnOpen: string;
  /** 3-4 shoppable items shown inside the app. */
  items: DemoItem[];

  /** Legacy single-product fields — kept as aliases to the first item. */
  productName: string;
  productPrice: number;
  productMerchant: string;
  bhaiLine?: string;
  demoAmount?: number;
  demoMerchant?: string;
};

export type PaymentApp = {
  id: PaymentAppId;
  label: string;
  /** Brand background used on tile + checkout header. */
  brandBg: string;
  /** Checkout screen background. */
  checkoutBg: string;
  /** Primary text colour on brand surface. */
  brandFg: string;
};

export const PAYMENT_APPS: PaymentApp[] = [
  {
    id: "phonepe",
    label: "PhonePe",
    brandBg: "#5f259f",
    checkoutBg: "#5f259f",
    brandFg: "#ffffff",
  },
  {
    id: "gpay",
    label: "Google Pay",
    brandBg: "#ffffff",
    checkoutBg: "#ffffff",
    brandFg: "#1a73e8",
  },
];

export function getPaymentApp(id: string): PaymentApp | undefined {
  return PAYMENT_APPS.find((a) => a.id === id);
}

export const DEMO_APPS: DemoApp[] = [
  {
    id: "rokda",
    label: "Rokda",
    tileColorBg: "#059669",
    tileColorFg: "#ffffff",
    appBarBg: "#059669",
    appBarFg: "#ffffff",
    tileInitial: "R",
    bhaiLineOnOpen: "",
    items: [],
    productName: "",
    productPrice: 0,
    productMerchant: "",
  },
  {
    id: "swiggy",
    label: "Swiggy",
    tileColorBg: "#fc8019",
    tileColorFg: "#ffffff",
    appBarBg: "#fc8019",
    appBarFg: "#ffffff",
    tileInitial: "S",
    bhaiLineOnOpen: "Ruk! Swiggy. Teesri baar is hafte.",
    items: [
      { name: "Hyderabadi Biryani", price: 499, vendor: "Paradise" },
      { name: "Butter Chicken + Naan", price: 389, vendor: "Punjabi Tadka" },
      { name: "Masala Dosa", price: 189, vendor: "Udupi Cafe" },
    ],
    productName: "Hyderabadi Biryani",
    productPrice: 499,
    productMerchant: "Paradise",
    bhaiLine: "Ruk! Swiggy. Teesri baar is hafte.",
    demoAmount: 499,
    demoMerchant: "Paradise",
  },
  {
    id: "zomato",
    label: "Zomato",
    tileColorBg: "#e23744",
    tileColorFg: "#ffffff",
    appBarBg: "#e23744",
    appBarFg: "#ffffff",
    tileInitial: "Z",
    bhaiLineOnOpen: "Zomato kyun? Ghar ka khaana ready hai bhai.",
    items: [
      { name: "Behrouz Biryani Royale", price: 620, vendor: "Behrouz" },
      { name: "McD McCrispy Meal", price: 359, vendor: "McDonald's" },
      { name: "Momos Platter", price: 249, vendor: "Wow! Momo" },
    ],
    productName: "Behrouz Biryani Royale",
    productPrice: 620,
    productMerchant: "Behrouz",
    bhaiLine: "Zomato kyun? Ghar ka khaana ready hai bhai.",
    demoAmount: 620,
    demoMerchant: "Behrouz",
  },
  {
    id: "blinkit",
    label: "Blinkit",
    tileColorBg: "#f8cb46",
    tileColorFg: "#0f1714",
    appBarBg: "#f8cb46",
    appBarFg: "#0f1714",
    tileInitial: "B",
    bhaiLineOnOpen: "Raat 1 baje Blinkit? Kal subah leta lena.",
    items: [
      { name: "Lays + Coke + Dairy Milk", price: 189, vendor: "Combo Pack" },
      { name: "Haldiram Bhujia 1kg", price: 240, vendor: "Haldiram's" },
      { name: "Amul Butter 500g", price: 270, vendor: "Amul" },
    ],
    productName: "Lays + Coke + Dairy Milk",
    productPrice: 189,
    productMerchant: "Blinkit",
    bhaiLine: "Raat 1 baje Blinkit? Kal subah leta lena.",
    demoAmount: 189,
    demoMerchant: "Blinkit",
  },
  {
    id: "amazon",
    label: "Amazon",
    tileColorBg: "#232f3e",
    tileColorFg: "#ff9900",
    appBarBg: "#232f3e",
    appBarFg: "#ff9900",
    tileInitial: "A",
    bhaiLineOnOpen: "Scroll kar raha tha? Add nahi karna tha bhai.",
    items: [
      { name: "Sony PS5 Slim", price: 49990, vendor: "Sony" },
      { name: "iPhone 17 Pro 256GB", price: 134900, vendor: "Apple" },
      { name: "boAt Rockerz 650 Headphones", price: 1999, vendor: "boAt" },
    ],
    productName: "Sony PS5 Slim",
    productPrice: 49990,
    productMerchant: "Amazon.in",
    bhaiLine: "Scroll kar raha tha? Add nahi karna tha bhai.",
    demoAmount: 49990,
    demoMerchant: "Amazon.in",
  },
  {
    id: "myntra",
    label: "Myntra",
    tileColorBg: "#ff3f6c",
    tileColorFg: "#ffffff",
    appBarBg: "#ff3f6c",
    appBarFg: "#ffffff",
    tileInitial: "M",
    bhaiLineOnOpen: "Sale hai matlab zaroori nahi hai.",
    items: [
      { name: "Levi's Slim Fit Jeans", price: 2199, vendor: "Levi's" },
      { name: "H&M Oversized Tee", price: 799, vendor: "H&M" },
      { name: "Nike Air Max 90", price: 8999, vendor: "Nike" },
    ],
    productName: "Levi's Slim Fit Jeans",
    productPrice: 2199,
    productMerchant: "Levi's",
    bhaiLine: "Sale hai matlab zaroori nahi hai.",
    demoAmount: 2199,
    demoMerchant: "Levi's",
  },
  {
    id: "meesho",
    label: "Meesho",
    tileColorBg: "#f43397",
    tileColorFg: "#ffffff",
    appBarBg: "#f43397",
    appBarFg: "#ffffff",
    tileInitial: "M",
    bhaiLineOnOpen: "Thrift karne gaya hai ya spend?",
    items: [
      { name: "Kurta Set Combo (3-pack)", price: 749, vendor: "Meesho Mall" },
      { name: "Jhumka Earrings Set", price: 199, vendor: "Local Crafts" },
      { name: "Smart Watch", price: 899, vendor: "FireBoltt" },
    ],
    productName: "Kurta Set Combo (3-pack)",
    productPrice: 749,
    productMerchant: "Meesho Mall",
    bhaiLine: "Thrift karne gaya hai ya spend?",
    demoAmount: 749,
    demoMerchant: "Meesho Mall",
  },
];

export const ROKDA_APP: DemoApp = DEMO_APPS.find((a) => a.id === "rokda")!;
export const SHOPPING_APPS: DemoApp[] = DEMO_APPS.filter((a) => a.id !== "rokda");

export function getDemoApp(id: string): DemoApp | undefined {
  return DEMO_APPS.find((a) => a.id === id);
}
