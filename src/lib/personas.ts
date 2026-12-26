export type LanguageCode =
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

export type PersonaId =
  | "vasooli"
  | "maganlal"
  | "babua"
  | "paaji"
  | "nawab"
  | "anna"
  | "dada"
  | "macha"
  | "chettan"
  | "bhaina";

export interface PersonaConfig {
  id: PersonaId;
  name: string;
  city: string;
  regionLabel: string;
  languageName: string;
  langCode: LanguageCode;
  slangKey:
    | "bambaiya"
    | "marathi"
    | "desi_storytime"
    | "bihari"
    | "punjabi"
    | "hyderabadi"
    | "gujarati"
    | "tamil"
    | "kannada"
    | "malayalam"
    | "odia"
    | "south_eng"
    | "bengali"
    | "delhi";
  voiceTitle: string;
  voiceSub: string;
  backOutLabel: string;
  payAnywayLabel: string;
  sampleRoasts: string[];
  accentColor: string;
}

export const PERSONAS: PersonaConfig[] = [
  {
    id: "vasooli",
    name: "Rokda Bhai",
    city: "Mumbai",
    regionLabel: "Mumbaiya",
    languageName: "Hindi (Mumbai)",
    langCode: "hi-IN",
    slangKey: "bambaiya",
    voiceTitle: "Kya bolta hai?",
    voiceSub: "Kaha udaaya?",
    backOutLabel: "Band Kar",
    payAnywayLabel: "Phir Bhi Dunga",
    accentColor: "#14110f",
    sampleRoasts: [
      "Kya re mamu, zyada paisa aa gaya kya tere paas?",
      "Phir ₹18?! Tere baap ko call karu kya? Jaldi bol!",
      "Dekh raha hai Binod? ₹420 Swiggy pe uda raha hai mahine ke end me!",
      "Bhai 11:45 PM ko Zepto khol ke kaunsa startup bana raha hai tu?",
    ],
  },
  {
    id: "maganlal",
    name: "Rokda Bhai",
    city: "Ahmedabad",
    regionLabel: "Gujarati",
    languageName: "Gujarati",
    langCode: "gu-IN",
    slangKey: "gujarati",
    voiceTitle: "Shu ke che?",
    voiceSub: "Kya kharchu?",
    backOutLabel: "Bachaavi Le",
    payAnywayLabel: "Aapi Dau",
    accentColor: "#d97706",
    sampleRoasts: [
      "Ae bhai, aa ₹125 ma dhandho thashe ke khali pet kharab?",
      "Swiggy na delivery charge ma to ek plate fafda aavi jaay!",
      "Hisaab paako rakh, pocket khali thai jashe 10 tarikh pehla.",
    ],
  },
  {
    id: "babua",
    name: "Rokda Bhai",
    city: "Patna",
    regionLabel: "Bihari",
    languageName: "Hindi (Bihari)",
    langCode: "hi-IN",
    slangKey: "bihari",
    voiceTitle: "Ka bolta hai?",
    voiceSub: "Kahan udaya?",
    backOutLabel: "Ruk Ja Babua",
    payAnywayLabel: "De Deb",
    accentColor: "#b91c1c",
    sampleRoasts: [
      "Ka ho babua, paisa ped pe phalta hai ka? Band karo app!",
      "Phir ₹18 tapri pe? Ghar pe bata de ka?",
      "Tanik control karo, mahina abhi 18 din baki ba!",
    ],
  },
  {
    id: "paaji",
    name: "Rokda Bhai",
    city: "Chandigarh",
    regionLabel: "Punjabi",
    languageName: "Punjabi",
    langCode: "pa-IN",
    slangKey: "punjabi",
    voiceTitle: "Ki haal aa?",
    voiceSub: "Kitthe laaye?",
    backOutLabel: "Chhad Pare",
    payAnywayLabel: "De Dinda",
    accentColor: "#c2410c",
    sampleRoasts: [
      "Oye paaji, roz roz uda ke kitthe jaana hai? Band kar!",
      "₹420 da midnight order? Subah gym kaun jaayega?",
      "Pocket nu saah lain de veere, 10 tarikh hi aayi aa!",
    ],
  },
  {
    id: "nawab",
    name: "Rokda Bhai",
    city: "Hyderabad",
    regionLabel: "Hyderabad",
    languageName: "Telugu / Deccani",
    langCode: "te-IN",
    slangKey: "hyderabadi",
    voiceTitle: "Kya bolte miya?",
    voiceSub: "Kidhar udaya?",
    backOutLabel: "Nakko Kar",
    payAnywayLabel: "De Detau",
    accentColor: "#0f766e",
    sampleRoasts: [
      "Kya miya, baigan ke baatan nakko karo. GPay band karo.",
      "Haule ho gaye kya? Raat ko 12 baje phir biryani?",
      "Itte paise udaaye toh Charminar pe chai bhi udhaar leni padegi!",
    ],
  },
  {
    id: "anna",
    name: "Rokda Bhai",
    city: "Chennai",
    regionLabel: "Tamil",
    languageName: "Tamil",
    langCode: "ta-IN",
    slangKey: "tamil",
    voiceTitle: "Enna solra?",
    voiceSub: "Enga selavu?",
    backOutLabel: "Close Pannu",
    payAnywayLabel: "Pay Pannuren",
    accentColor: "#1d4ed8",
    sampleRoasts: [
      "Dei macha, month-end la marupadiyum Swiggy ah? GPay close pannu!",
      "Oru can ku ₹125 ah da? 5 days la rent katta vendiyathu irukku!",
      "Daily ₹18 tea-kadai selavu, maasam ₹540 aagudhu da thambi!",
    ],
  },
  {
    id: "dada",
    name: "Rokda Bhai",
    city: "Kolkata",
    regionLabel: "Bengali",
    languageName: "Bengali",
    langCode: "bn-IN",
    slangKey: "bengali",
    voiceTitle: "Ki bolchhis?",
    voiceSub: "Kothay gelo?",
    backOutLabel: "Bondho Kor",
    payAnywayLabel: "Diye Dichhi",
    accentColor: "#7c2d12",
    sampleRoasts: [
      "Ki dada, abar kharcha?! Pocket faka hoye jabe to!",
      "Raat 12 tay Swiggy? BKL e lal kali diye likhe rakhbo!",
      "Ektu control kor bhai, Goa trip er taka jomate hobe!",
    ],
  },
  {
    id: "macha",
    name: "Rokda Bhai",
    city: "Bengaluru",
    regionLabel: "Kannadiga",
    languageName: "Kannada",
    langCode: "kn-IN",
    slangKey: "kannada",
    voiceTitle: "En helthiya?",
    voiceSub: "Elli kharchu?",
    backOutLabel: "Bidu Macha",
    payAnywayLabel: "Kodthini",
    accentColor: "#15803d",
    sampleRoasts: [
      "En guru, matthe Zepto na? Indiranagar rent ge half salary hogide!",
      "Mane li filter kaapi ₹10 macha. GPay close maadu eegale!",
      "Raatri 12 gante ge Swiggy order? Nin SIP full khali aaguthe guru!",
    ],
  },
  {
    id: "chettan",
    name: "Rokda Bhai",
    city: "Kochi",
    regionLabel: "Malayali",
    languageName: "Malayalam",
    langCode: "ml-IN",
    slangKey: "malayalam",
    voiceTitle: "Entha parayunne?",
    voiceSub: "Evide poyi?",
    backOutLabel: "Venda Aliyan",
    payAnywayLabel: "Kodukkam",
    accentColor: "#047857",
    sampleRoasts: [
      "Eda aliyan, veendum GPay thuranno? PIN adikkunna munne close cheyyu!",
      "Raathri 12 manikku Swiggy ordero? Month-end budget ippo thanne aattathila!",
      "Ee ₹250 checkout skip cheyyu machane. Goa trip kaathirikkunnu!",
    ],
  },
  {
    id: "bhaina",
    name: "Rokda Bhai",
    city: "Bhubaneswar",
    regionLabel: "Odia",
    languageName: "Odia",
    langCode: "od-IN",
    slangKey: "odia",
    voiceTitle: "Kana kahucha?",
    voiceSub: "Kouthi kharcha?",
    backOutLabel: "Banda Kara",
    payAnywayLabel: "Dei Debi",
    accentColor: "#0284c7",
    sampleRoasts: [
      "Are bhaina, puni kharcha?! App banda kara ebe!",
      "Rati 12 ta re Swiggy? Masa sesha ku pocket khali haba!",
      "Bhai ₹18-₹18 kari Goa trip udei deba ki?",
    ],
  },
];

export const SUPPORTED_LANGUAGES: { code: LanguageCode; label: string; native: string }[] = [
  { code: "hi-IN", label: "Hindi", native: "हिन्दी" },
  { code: "mr-IN", label: "Marathi", native: "मराठी" },
  { code: "gu-IN", label: "Gujarati", native: "ગુજરાતી" },
  { code: "bn-IN", label: "Bengali", native: "বাংলা" },
  { code: "pa-IN", label: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "ta-IN", label: "Tamil", native: "தமிழ்" },
  { code: "te-IN", label: "Telugu", native: "తెలుగు" },
  { code: "kn-IN", label: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml-IN", label: "Malayalam", native: "മലയാളം" },
  { code: "od-IN", label: "Odia", native: "ଓଡ଼ିଆ" },
];

export const INDIAN_CITIES: { city: string; personaId: PersonaId }[] = [
  { city: "Mumbai", personaId: "vasooli" },
  { city: "Navi Mumbai", personaId: "vasooli" },
  { city: "Thane", personaId: "vasooli" },
  { city: "Pune", personaId: "vasooli" },
  { city: "Nagpur", personaId: "vasooli" },
  { city: "Nashik", personaId: "vasooli" },
  { city: "Delhi", personaId: "vasooli" },
  { city: "Gurugram", personaId: "vasooli" },
  { city: "Noida", personaId: "vasooli" },
  { city: "Bengaluru", personaId: "macha" },
  { city: "Mysuru", personaId: "macha" },
  { city: "Mangaluru", personaId: "macha" },
  { city: "Hyderabad", personaId: "nawab" },
  { city: "Visakhapatnam", personaId: "nawab" },
  { city: "Vijayawada", personaId: "nawab" },
  { city: "Ahmedabad", personaId: "maganlal" },
  { city: "Surat", personaId: "maganlal" },
  { city: "Vadodara", personaId: "maganlal" },
  { city: "Rajkot", personaId: "maganlal" },
  { city: "Bhubaneswar", personaId: "bhaina" },
  { city: "Cuttack", personaId: "bhaina" },
  { city: "Puri", personaId: "bhaina" },
  { city: "Kolkata", personaId: "dada" },
  { city: "Howrah", personaId: "dada" },
  { city: "Siliguri", personaId: "dada" },
  { city: "Chennai", personaId: "anna" },
  { city: "Coimbatore", personaId: "anna" },
  { city: "Madurai", personaId: "anna" },
  { city: "Kochi", personaId: "chettan" },
  { city: "Thiruvananthapuram", personaId: "chettan" },
  { city: "Kozhikode", personaId: "chettan" },
  { city: "Chandigarh", personaId: "paaji" },
  { city: "Amritsar", personaId: "paaji" },
  { city: "Ludhiana", personaId: "paaji" },
  { city: "Jalandhar", personaId: "paaji" },
  { city: "Patna", personaId: "babua" },
  { city: "Ranchi", personaId: "babua" },
  { city: "Gaya", personaId: "babua" },
  { city: "Lucknow", personaId: "vasooli" },
  { city: "Kanpur", personaId: "vasooli" },
  { city: "Varanasi", personaId: "babua" },
  { city: "Jaipur", personaId: "vasooli" },
  { city: "Indore", personaId: "vasooli" },
  { city: "Bhopal", personaId: "vasooli" },
  { city: "Goa", personaId: "vasooli" },
  { city: "Guwahati", personaId: "dada" },
  { city: "Dehradun", personaId: "vasooli" },
];

export function getPersona(id: PersonaId): PersonaConfig {
  return PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];
}
