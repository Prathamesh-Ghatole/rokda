export type AppLang =
  | "en"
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
}

const EN: UiCopy = {
  brand: "ROKDA",
  navHome: "Home",
  navBkl: "BKL",
  navVasooli: "Vasooli",
  settings: "Settings",
  savedThisMonth: "SAVED THIS MONTH",
  scanBill: "SCAN BILL",
  instantSplit: "Instant Vasooli split",
  pendingVasooli: "PENDING VASOOLI",
  watchedApps: "WATCHED APPS",
  language: "Language",
  personality: "Personality",
  spendAlerts: "Spend Alerts",
  clearData: "Clear All Data",
  age: "Age",
};

const DICT: Record<AppLang, UiCopy> = {
  en: EN,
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
  },
};

export function getUiCopy(lang: AppLang): UiCopy {
  return DICT[lang] ?? EN;
}
