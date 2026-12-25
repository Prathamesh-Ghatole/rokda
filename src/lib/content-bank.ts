import type { AppCategory, ContentLine, TimeWindow } from "./db";

/**
 * Curated, taste-checked baseline comedy bank (strictly <= 74 chars, natural spoken Indian Hinglish).
 * Tagged by App Category (upi | food | quick_commerce | shopping) x Time Window so every trigger feels sharp.
 */
const RAW_BANK: { text: string; appCategory: AppCategory; timeWindow: TimeWindow }[] = [
  // UPI (GPay / PhonePe / Paytm)
  { text: "Kya re mamu, zyada paisa aa gaya kya?", appCategory: "upi", timeWindow: "any" },
  { text: "UPI PIN se pehle bank balance dekh le.", appCategory: "upi", timeWindow: "any" },
  { text: "Scan karne se pehle soch, sach mein chahiye?", appCategory: "upi", timeWindow: "any" },
  { text: "Ambani ka beta nahi hai tu, phone rakh.", appCategory: "upi", timeWindow: "any" },
  { text: "Goa trip ke paise yahin uda dega kya?", appCategory: "upi", timeWindow: "any" },
  { text: "Tera wallet ro raha hai, thoda reham kar.", appCategory: "upi", timeWindow: "any" },
  { text: "Ek aur UPI aur mahina Maggi pe niklega.", appCategory: "upi", timeWindow: "month_end" },
  { text: "25 tarikh hai bhai, thoda sharam kar le.", appCategory: "upi", timeWindow: "month_end" },
  { text: "4 baje tapri pe phir QR scan kar raha?", appCategory: "upi", timeWindow: "evening_tapri" },
  { text: "Chai ke naam pe roz pocket halka ho raha.", appCategory: "upi", timeWindow: "evening_tapri" },
  { text: "Raat ko GPay kholna matlab pakka regret.", appCategory: "upi", timeWindow: "late_night" },
  { text: "Aaj band kar de, kal khud ko thank bolega.", appCategory: "upi", timeWindow: "any" },
  { text: "Chhote chhote UPI hi tera salary kha gaye.", appCategory: "upi", timeWindow: "any" },
  { text: "Papa ko screenshot bheju kya tere statement ka?", appCategory: "upi", timeWindow: "any" },
  { text: "Band kar yeh app, 15 din aur chalana hai.", appCategory: "upi", timeWindow: "any" },

  // Food (Swiggy / Zomato)
  { text: "Kitchen mein dal chawal hai, Swiggy band kar.", appCategory: "food", timeWindow: "any" },
  { text: "Delivery fee mein ek plate poha aa jaata.", appCategory: "food", timeWindow: "any" },
  { text: "Raat ke 12 baje bhookh nahi, boredom hai.", appCategory: "food", timeWindow: "late_night" },
  { text: "Midnight biryani aur subah ka guilt, classic combo.", appCategory: "food", timeWindow: "late_night" },
  { text: "Swiggy kholte hi budget hawa ho jaata hai.", appCategory: "food", timeWindow: "any" },
  { text: "Pet bharne ke liye nahi, timepass ke liye mangwa raha.", appCategory: "food", timeWindow: "any" },
  { text: "Packaging charge dekh, restaurant tera mazak uda raha.", appCategory: "food", timeWindow: "any" },
  { text: "Aaj ghar ka kha le, kal party kar lena.", appCategory: "food", timeWindow: "any" },
  { text: "Is hafte ka teesra Zomato order hai bhai.", appCategory: "food", timeWindow: "any" },
  { text: "Platform fee de de ke tu unka IPO fund kar raha.", appCategory: "food", timeWindow: "any" },
  { text: "Maggi bana le 2 minute mein, paisa bachega.", appCategory: "food", timeWindow: "late_night" },
  { text: "Shaam ko momos khane ke baad phir Swiggy?", appCategory: "food", timeWindow: "evening_tapri" },

  // Quick-Commerce (Zepto / Blinkit / Instamart)
  { text: "10 minute mein delivery, 10 second mein regret.", appCategory: "quick_commerce", timeWindow: "any" },
  { text: "Chips ke saath 5 faltu cheezein add kar li na?", appCategory: "quick_commerce", timeWindow: "any" },
  { text: "Free delivery ke chakkar mein bada bill banega.", appCategory: "quick_commerce", timeWindow: "any" },
  { text: "Neeche dukaan 2 minute dur hai, aalas chhod.", appCategory: "quick_commerce", timeWindow: "any" },
  { text: "Raat ko Zepto khola matlab ice cream ya Monster.", appCategory: "quick_commerce", timeWindow: "late_night" },
  { text: "Handling fee, rain fee, aur tera budget khatam.", appCategory: "quick_commerce", timeWindow: "any" },
  { text: "Cart mein 1 cheez thi, checkout pe 6 kaise ho gayi?", appCategory: "quick_commerce", timeWindow: "any" },
  { text: "Blinkit band kar, fridge mein jo hai wahi kha.", appCategory: "quick_commerce", timeWindow: "any" },
  { text: "Har roz chhota cart, mahine ke end mein bada shock.", appCategory: "quick_commerce", timeWindow: "month_end" },

  // Shopping (Amazon / Flipkart / Myntra)
  { text: "Sale har hafte aati hai, salary sirf ek baar.", appCategory: "shopping", timeWindow: "any" },
  { text: "Wishlist mein daal aur app band kar, kal bhool jayega.", appCategory: "shopping", timeWindow: "any" },
  { text: "Raat ko Amazon browse karna sabse mehenga shauk hai.", appCategory: "shopping", timeWindow: "late_night" },
  { text: "40% off ka matlab 60% paisa abhi bhi ja raha.", appCategory: "shopping", timeWindow: "any" },
  { text: "Pichhla parcel abhi khola nahi, naya order?", appCategory: "shopping", timeWindow: "any" },
  { text: "Add to cart tak theek hai, Buy Now mat dabana.", appCategory: "shopping", timeWindow: "any" },
  { text: "EMI pe mat le bhai, agla mahina bhi aayega.", appCategory: "shopping", timeWindow: "month_end" },
  { text: "Tujhe sach mein chahiye ya bas reel mein dekha?", appCategory: "shopping", timeWindow: "any" },
  { text: "Myntra khol ke bas dekhne aaya tha na? Band kar.", appCategory: "shopping", timeWindow: "any" },
];

export const CURATED_CONTENT_BANK: ContentLine[] = RAW_BANK.map((item, i) => ({
  id: `curated_${i + 1}`,
  text: item.text,
  appCategory: item.appCategory,
  timeWindow: item.timeWindow,
  source: "curated",
  createdAt: "2026-12-25T00:00:00.000Z",
}));

/**
 * Picks a strictly unseen line matching (appCategory, timeWindow) with zero repeats for this user.
 */
export function pickUnseenContentLine(params: {
  allLines: ContentLine[];
  seenIds: string[];
  appCategory: AppCategory;
  timeWindow: TimeWindow;
}): ContentLine | null {
  const seen = new Set(params.seenIds);
  const unseen = params.allLines.filter((l) => !seen.has(l.id));
  if (unseen.length === 0) return null;

  // Prefer exact appCategory + timeWindow (prioritizing fresh scraped memes first!)
  const exact = unseen.filter((l) => l.appCategory === params.appCategory && l.timeWindow === params.timeWindow);
  if (exact.length > 0) {
    const memes = exact.filter((l) => l.source === "meme_scraper");
    const pool = memes.length > 0 ? memes : exact;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // Fallback to matching appCategory ONLY for time-compatible lines ("any" or current timeWindow — never 4 PM lines at 9:30 PM!)
  const sameApp = unseen.filter(
    (l) => l.appCategory === params.appCategory && (l.timeWindow === "any" || l.timeWindow === params.timeWindow)
  );
  if (sameApp.length > 0) {
    const memes = sameApp.filter((l) => l.source === "meme_scraper");
    const pool = memes.length > 0 ? memes : sameApp;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const timeSafeAny = unseen.filter((l) => l.timeWindow === "any" || l.timeWindow === params.timeWindow);
  if (timeSafeAny.length > 0) {
    return timeSafeAny[Math.floor(Math.random() * timeSafeAny.length)];
  }

  return null;
}
