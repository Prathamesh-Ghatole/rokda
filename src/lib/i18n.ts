export type AppLang =
  | "en"
  | "hinglish"
  | "hi-IN"
  | "mr-IN"
  | "gu-IN"
  | "bn-IN"
  | "pa-IN"
  | "ta-IN"
  | "te-IN"
  | "kn-IN"
  | "ml-IN"
  | "od-IN";

export const APP_LANGUAGES: { code: AppLang; label: string }[] = [
  { code: "hinglish", label: "Hinglish (Default India)" },
  { code: "en", label: "English" },
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
  { code: "mr-IN", label: "मराठी (Marathi)" },
  { code: "gu-IN", label: "ગુજરાતી (Gujarati)" },
  { code: "bn-IN", label: "বাংলা (Bengali)" },
  { code: "pa-IN", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "ta-IN", label: "தமிழ் (Tamil)" },
  { code: "te-IN", label: "తెలుగు (Telugu)" },
  { code: "kn-IN", label: "ಕನ್ನಡ (Kannada)" },
  { code: "ml-IN", label: "മലയാളം (Malayalam)" },
  { code: "od-IN", label: "ଓଡ଼ିଆ (Odia)" },
];

export interface UiCopy {
  brand: string;
  navHome: string;
  navBkl: string;
  navVasooli: string;
  settings: string;
  savedThisMonth: string;
  scanBill: string;
  instantSplit: string;
  pendingVasooli: string;
  watchedApps: string;
  language: string;
  personality: string;
  spendAlerts: string;
  clearData: string;
  age: string;
  streakUnit: string;
  streakDecayedHint: string;
  couldHaveSaved: string;
  couldHaveSavedDeva: string;
  dailyCapBreached: string;
  leftThisWeek: string;
  roundUpLabel: string;
  roundUpSub: string;
  devanagariDigitsLabel: string;
  devanagariDigitsSub: string;
  weeklyBudgetLabel: string;
  emptyBklPrompt: string;
  emptyVasooliPrompt: string;
}

const EN: UiCopy = {
  brand: "ROKDA",
  navHome: "Home",
  navBkl: "BKL",
  navVasooli: "Vasooli",
  settings: "Settings",
  savedThisMonth: "SAVED THIS MONTH",
  scanBill: "Scan Bill",
  instantSplit: "Split a bill",
  pendingVasooli: "PENDING VASOOLI",
  watchedApps: "WATCHED APPS",
  language: "Language",
  personality: "Accent",
  spendAlerts: "Spend Alerts",
  clearData: "Clear All Data",
  age: "Age",
  streakUnit: "d streak",
  streakDecayedHint: "Daily cap crossed, streak tilting",
  couldHaveSaved: "You could've saved this week",
  couldHaveSavedDeva: "इस हफ्ते बच सकते थे",
  dailyCapBreached: "Aaj ka limit cross ho gaya,",
  leftThisWeek: "left this week",
  roundUpLabel: "Bachat auto-mode (₹10 round-up)",
  roundUpSub: "Rounds every parsed UPI spend up to ₹10 into your goal.",
  devanagariDigitsLabel: "Devanagari numerals (१,२,३)",
  devanagariDigitsSub: "Render all ₹ amounts in Devanagari digits.",
  weeklyBudgetLabel: "Weekly budget (₹)",
  emptyBklPrompt: "No transactions yet. UPI and bank email alerts appear here.",
  emptyVasooliPrompt: "No active splits yet. Scan a bill above to split with friends.",
};

const HINGLISH: UiCopy = {
  ...EN,
  brand: "ROKDA",
  navHome: "Home",
  navBkl: "BKL",
  navVasooli: "Vasooli",
  scanBill: "Bill Scan Kar",
  instantSplit: "Turant split bana",
  watchedApps: "Nazar Wale Apps",
  language: "Bhasha / Language",
  personality: "Bhai ka Accent",
  spendAlerts: "Kharcha Alerts",
  clearData: "Saara Data Saaf Karo",
  age: "Umar",
  streakUnit: "d streak",
  streakDecayedHint: "Aaj ka limit cross, streak hil rahi hai",
  couldHaveSaved: "Is hafte itna bach sakta tha",
  couldHaveSavedDeva: "इस हफ्ते बच सकते थे",
  dailyCapBreached: "Aaj ka limit cross ho gaya,",
  leftThisWeek: "is hafte bache hain",
  roundUpLabel: "Bachat auto-mode (₹10 round-up)",
  roundUpSub: "Har UPI spend ko ₹10 tak round-up karke goal mein jodega.",
  devanagariDigitsLabel: "Devanagari ank (१,२,३)",
  devanagariDigitsSub: "Saare ₹ numbers Devanagari ank mein dikhao.",
  weeklyBudgetLabel: "Hafte ka budget (₹)",
  emptyBklPrompt: "Abhi koi kharcha nahi. UPI aur bank alerts yahaan aayenge.",
  emptyVasooliPrompt: "Koi active split nahi. Upar bill scan karke doston mein baanto.",
};

const DICT: Record<AppLang, Partial<UiCopy>> = {
  en: EN,
  hinglish: HINGLISH,
  "hi-IN": {
    brand: "रोकड़ा",
    navHome: "होम",
    navBkl: "बही-खाता",
    navVasooli: "वसूली",
    settings: "सेटिंग्स",
    savedThisMonth: "इस महीने बचाया",
    scanBill: "बिल स्कैन करें",
    instantSplit: "तुरंत वसूली स्प्लिट",
    pendingVasooli: "बाकी वसूली",
    watchedApps: "निगरानी वाले ऐप्स",
    language: "भाषा",
    personality: "पर्सनैलिटी",
    spendAlerts: "खर्चा अलर्ट",
    clearData: "सारा डेटा साफ़ करें",
    age: "उम्र",
    streakUnit: "दिन स्ट्रीक",
    streakDecayedHint: "आज की सीमा पार, स्ट्रीक खतरे में",
    couldHaveSaved: "इस हफ्ते इतना बच सकता था",
    couldHaveSavedDeva: "इस हफ्ते बच सकते थे",
    dailyCapBreached: "आज की सीमा पार हो गई,",
    leftThisWeek: "इस हफ्ते बाकी",
    roundUpLabel: "बचत ऑटो-मोड (₹10 राउंड-अप)",
    roundUpSub: "हर UPI खर्च को ₹10 तक राउंड-अप कर लक्ष्य में जोड़े।",
    devanagariDigitsLabel: "देवनागरी अंक (१,२,३)",
    devanagariDigitsSub: "सभी ₹ राशि देवनागरी अंकों में दिखाएं।",
    weeklyBudgetLabel: "साप्ताहिक बजट (₹)",
    emptyBklPrompt: "अभी कोई लेन-देन नहीं। UPI अलर्ट यहाँ दिखेंगे।",
    emptyVasooliPrompt: "कोई सक्रिय स्प्लिट नहीं। ऊपर बिल स्कैन करें।",
  },
  "mr-IN": {
    brand: "रोकडा",
    navHome: "होम",
    navBkl: "वही-खाते",
    navVasooli: "वसुली",
    settings: "सेटिंग्ज",
    savedThisMonth: "या महिन्यात वाचवले",
    scanBill: "बिल स्कॅन करा",
    instantSplit: "झटपट वसुली स्प्लिट",
    pendingVasooli: "बाकी वसुली",
    watchedApps: "नजरेखालील अ‍ॅप्स",
    language: "भाषा",
    personality: "पर्सनॅलिटी",
    spendAlerts: "खर्च अलर्ट",
    clearData: "सर्व डेटा काढा",
    age: "वय",
    streakUnit: "दिवस स्ट्रीक",
    streakDecayedHint: "आजची मर्यादा ओलांडली",
    couldHaveSaved: "या आठवड्यात इतके वाचले असते",
    couldHaveSavedDeva: "या आठवड्यात वाचले असते",
    dailyCapBreached: "आजची मर्यादा ओलांडली,",
    leftThisWeek: "आठवड्यात शिल्लक",
    roundUpLabel: "बचत ऑटो-मोड (₹10 राउंड-अप)",
    roundUpSub: "प्रत्येक UPI खर्च ₹10 पर्यंत राउंड-अप करून ध्येयात जमा.",
    devanagariDigitsLabel: "देवनागरी अंक (१,२,३)",
    devanagariDigitsSub: "सर्व ₹ रक्कम देवनागरी अंकांत दाखवा.",
    weeklyBudgetLabel: "आठवड्याचे बजेट (₹)",
    emptyBklPrompt: "अजून कोणताही व्यवहार नाही. UPI अलर्ट इथे दिसतील.",
    emptyVasooliPrompt: "कोणतेही सक्रिय स्प्लिट नाही. वर बिल स्कॅन करा.",
  },
  "gu-IN": {
    brand: "રોકડા",
    navHome: "હોમ",
    navBkl: "ચોપડો",
    navVasooli: "વસૂલી",
    settings: "સેટિંગ્સ",
    savedThisMonth: "આ મહિને બચાવ્યા",
    scanBill: "બિલ સ્કેન કરો",
    instantSplit: "તરત વસૂલી સ્પ્લિટ",
    pendingVasooli: "બાકી વસૂલી",
    watchedApps: "નજર હેઠળ એપ્સ",
    language: "ભાષા",
    personality: "પર્સનાલિટી",
    spendAlerts: "ખર્ચ એલર્ટ",
    clearData: "બધો ડેટા સાફ કરો",
    age: "ઉંમર",
    streakUnit: "દિવસ સ્ટ્રીક",
    streakDecayedHint: "આજની મર્યાદા પાર",
  },
  "bn-IN": {
    brand: "রোকড়া",
    navHome: "হোম",
    navBkl: "খাতা",
    navVasooli: "উসুল",
    settings: "সেটিংস",
    savedThisMonth: "এই মাসে সঞ্চয়",
    scanBill: "বিল স্ক্যান",
    instantSplit: "তাৎক্ষণিক ভাগ",
    pendingVasooli: "বাকি পাওনা",
    watchedApps: "নজরদারি অ্যাপ",
    language: "ভাষা",
    personality: "পার্সোনালিটি",
    spendAlerts: "খরচের অ্যালার্ট",
    clearData: "সব ডেটা মুছুন",
    age: "বয়স",
    streakUnit: "দিন স্ট্রিক",
    streakDecayedHint: "আজকের সীমা পার হয়েছে",
  },
  "pa-IN": {
    brand: "ਰੋਕੜਾ",
    navHome: "ਹੋਮ",
    navBkl: "ਖਾਤਾ",
    navVasooli: "ਵਸੂਲੀ",
    settings: "ਸੈਟਿੰਗਾਂ",
    savedThisMonth: "ਇਸ ਮਹੀਨੇ ਬਚਾਏ",
    scanBill: "ਬਿੱਲ ਸਕੈਨ ਕਰੋ",
    instantSplit: "ਤੁਰੰਤ ਵਸੂਲੀ ਵੰਡ",
    pendingVasooli: "ਬਾਕੀ ਵਸੂਲੀ",
    watchedApps: "ਨਿਗਰਾਨੀ ਐਪਸ",
    language: "ਭਾਸ਼ਾ",
    personality: "ਪਰਸਨੈਲਿਟੀ",
    spendAlerts: "ਖਰਚਾ ਅਲਰਟ",
    clearData: "ਸਾਰਾ ਡਾਟਾ ਮਿਟਾਓ",
    age: "ਉਮਰ",
    streakUnit: "ਦਿਨ ਸਟ੍ਰੀਕ",
    streakDecayedHint: "ਅੱਜ ਦੀ ਹੱਦ ਪਾਰ",
  },
  "ta-IN": {
    brand: "ரோக்டா",
    navHome: "முகப்பு",
    navBkl: "கணக்கு",
    navVasooli: "வசூல்",
    settings: "அமைப்புகள்",
    savedThisMonth: "இந்த மாதம் சேமிப்பு",
    scanBill: "பில் ஸ்கேன்",
    instantSplit: "உடனடி பகிர்வு",
    pendingVasooli: "நிலுவை வசூல்",
    watchedApps: "கண்காணிப்பு செயலிகள்",
    language: "மொழி",
    personality: "ஆளுமை",
    spendAlerts: "செலவு எச்சரிக்கை",
    clearData: "அனைத்து தரவையும் அழி",
    age: "வயது",
    streakUnit: "நாள் ஸ்ட்ரீக்",
    streakDecayedHint: "இன்றைய வரம்பு தாண்டியது",
  },
  "te-IN": {
    brand: "రోక్డా",
    navHome: "హోమ్",
    navBkl: "ఖాతా",
    navVasooli: "వసూలు",
    settings: "సెట్టింగ్స్",
    savedThisMonth: "ఈ నెల ఆదా",
    scanBill: "బిల్ స్కాన్",
    instantSplit: "తక్షణ బిల్ స్ప్లిట్",
    pendingVasooli: "బాకీ వసూలు",
    watchedApps: "పర్యవేక్షణ యాప్స్",
    language: "భాష",
    personality: "పర్సనాలిటీ",
    spendAlerts: "ఖర్చు అలర్ట్స్",
    clearData: "మొత్తం డేటా క్లియర్",
    age: "వయసు",
    streakUnit: "రోజుల స్ట్రీక్",
    streakDecayedHint: "నేటి పరిమితి దాటింది",
  },
  "kn-IN": {
    brand: "ರೋಕ್ಡಾ",
    navHome: "ಹೋಮ್",
    navBkl: "ಖಾತೆ",
    navVasooli: "ವಸೂಲಿ",
    settings: "ಸೆಟ್ಟಿಂಗ್ಸ್",
    savedThisMonth: "ಈ ತಿಂಗಳ ಉಳಿತಾಯ",
    scanBill: "ಬಿಲ್ ಸ್ಕ್ಯಾನ್",
    instantSplit: "ತಕ್ಷಣದ ಬಿಲ್ ವಿಭಜನೆ",
    pendingVasooli: "ಬಾಕಿ ವಸೂಲಿ",
    watchedApps: "ಗಮನಿಸುವ ಆ್ಯಪ್ಸ್",
    language: "ಭಾಷೆ",
    personality: "ಪರ್ಸನಾಲಿಟಿ",
    spendAlerts: "ವೆಚ್ಚದ ಎಚ್ಚರಿಕೆ",
    clearData: "ಎಲ್ಲಾ ಡೇಟಾ ಅಳಿಸಿ",
    age: "ವಯಸ್ಸು",
    streakUnit: "ದಿನದ ಸ್ಟ್ರೀಕ್",
    streakDecayedHint: "ಇಂದಿನ ಮಿತಿ ಮೀರಿದೆ",
  },
  "ml-IN": {
    brand: "റോക്ഡ",
    navHome: "ഹോം",
    navBkl: "കണക്ക്",
    navVasooli: "വസൂലി",
    settings: "സെറ്റിംഗ്സ്",
    savedThisMonth: "ഈ മാസത്തെ സമ്പാദ്യം",
    scanBill: "ബിൽ സ്കാൻ",
    instantSplit: "ഉടൻ ബിൽ പങ്കിടൽ",
    pendingVasooli: "ബാക്കി തുക",
    watchedApps: "നിരീക്ഷിക്കുന്ന ആപ്പുകൾ",
    language: "ഭാഷ",
    personality: "പേഴ്സണാലിറ്റി",
    spendAlerts: "ചെലവ് അലർട്ട്",
    clearData: "എല്ലാ ഡാറ്റയും മായ്ക്കുക",
    age: "പ്രായം",
    streakUnit: "ദിവസം സ്ട്രീക്ക്",
    streakDecayedHint: "ഇന്നത്തെ പരിധി കടന്നു",
  },
  "od-IN": {
    brand: "ରୋକଡ଼ା",
    navHome: "ହୋମ୍",
    navBkl: "ଖାତା",
    navVasooli: "ଅସୁଲ",
    settings: "ସେଟିଂସ୍",
    savedThisMonth: "ଏହି ମାସର ସଞ୍ଚୟ",
    scanBill: "ବିଲ୍ ସ୍କାନ୍",
    instantSplit: "ତୁରନ୍ତ ବିଲ୍ ଭାଗ",
    pendingVasooli: "ବାକି ଅସୁଲ",
    watchedApps: "ନଜରରେ ଥିବା ଆପ୍",
    language: "ଭାଷା",
    personality: "ପର୍ସନାଲିଟି",
    spendAlerts: "ଖର୍ଚ୍ଚ ଆଲର୍ଟ",
    clearData: "ସବୁ ଡାଟା ସଫା କରନ୍ତୁ",
    age: "ବୟସ",
    streakUnit: "ଦିନ ଷ୍ଟ୍ରିକ୍",
    streakDecayedHint: "ଆଜିର ସୀମା ଅତିକ୍ରମ",
  },
};

export function getUiCopy(lang: AppLang): UiCopy {
  const entry = DICT[lang];
  return entry ? { ...EN, ...entry } : EN;
}
