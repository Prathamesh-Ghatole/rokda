import type { AppLang } from "@/lib/i18n";

/** Words for the front page. Anything the app already says comes from lib/copy instead. */

const EN = {
  sub: "Say what you spent and I'll write it down. Waste money and I'll call you out.",
  open: "Open Rokda",
  live: "This is the real app. Go on, tap it.",
  frame: "Rokda app, live demo",
  skip: "Skip to content",

  voice: "You talk.\nI write it down.",
  voiceEg: "An example: three expenses, three languages, one breath.",
  play: "Play the example again",
  voiceTry: "Try your own voice",
  rows: ["Auto", "Dosa", "Momos"],

  mail: "Payments go in.\nOTPs stay out.",
  mailEg: "Sample messages. Tap one to see what I do.",
  mailTry: "Try your own message",

  nudge: "Pehle Bhai,\nphir pay.",
  lines: ["Raat ke 12 baje biryani? Ghar pe khana tha na?", "Pakka? Mummy ko phone lagaun?"],
  back: "Cancel",
  pay: "Pay anyway",
  kept: "saved. Shaabaash.",
  after: "Sun liya? Ab batao.",
  mummy: "Mummy",
  heard: "Arre beta, ye har roz Swiggy aur Zepto pe paisa kyun uda raha hai? Ghar mein daal chawal bana hai na? Bahut ho gaya ab. Abhi ke abhi wo app band kar, warna seedha tere papa ko batati hoon.",
  own: "This is a sample voice. In the app you can record your own Mummy, with her permission.",

  split: "Same party,\nfair split.",
  splitEg: "An example. Tap anyone who wasn't there.",
  night: "Saturday night",
  you: "You",
  paid: "Paid the bill",
  absent: "Wasn't there",
  each: "Each",

  brain: "Sarvam's brain.\nBhai's attitude.",
  does: ["I listen", "I understand", "I speak", "I become Mummy", "I read bills"],
  uses: ["Saaras, speech to text", "Sarvam 105B", "Bulbul, text to speech", "Voice cloning", "Document AI"],
};
type LandingCopy = typeof EN;

const HI: LandingCopy = {
  sub: "ख़र्चा बोलो, मैं लिख लूँगा। फ़िज़ूल हुआ तो टोकूँगा भी।",
  open: "रोकड़ा खोलो",
  live: "ये असली ऐप है। छूकर देखो।",
  frame: "रोकड़ा ऐप, चालू डेमो",
  skip: "सीधा कॉन्टेंट पे जाओ",

  voice: "बोलना तेरा,\nलिखना मेरा।",
  voiceEg: "मिसाल: तीन ख़र्चे, तीन भाषा, एक साँस।",
  play: "मिसाल फिर से चलाओ",
  voiceTry: "अपनी आवाज़ में बोलो",
  rows: ["ऑटो", "डोसा", "मोमो"],

  mail: "पेमेंट लिखूँगा,\nOTP नहीं।",
  mailEg: "सैंपल मैसेज। दबाओ, देखो मैं क्या करता हूँ।",
  mailTry: "अपना मैसेज दो",

  nudge: "पहले भाई,\nफिर पे।",
  lines: ["रात के 12 बजे बिरयानी? घर पे खाना था ना?", "पक्का? मम्मी को फ़ोन लगाऊँ?"],
  back: "रहने दो",
  pay: "फिर भी दूँगा",
  kept: "बच गए। शाबाश।",
  after: "सुन लिया? अब बताओ।",
  mummy: "मम्मी",
  heard: "अरे बेटा, ये हर रोज़ Swiggy और Zepto पे पैसा क्यों उड़ा रहा है? घर में दाल चावल बना है ना? बहुत हो गया अब। अभी के अभी वो ऐप बंद कर, वरना सीधा तेरे पापा को बताती हूँ।",
  own: "ये सैंपल आवाज़ है। ऐप में अपनी मम्मी की रिकॉर्ड करो, उनसे पूछ के।",

  split: "पार्टी सबकी,\nहिस्सा सबका।",
  splitEg: "मिसाल। जो नहीं आया, उसका नाम दबाओ।",
  night: "शनिवार की रात",
  you: "तू",
  paid: "बिल भरा",
  absent: "नहीं था",
  each: "हर एक",

  brain: "दिमाग़ Sarvam का,\nअंदाज़ मेरा।",
  does: ["सुनता हूँ", "समझता हूँ", "बोलता हूँ", "मम्मी बन जाता हूँ", "बिल पढ़ता हूँ"],
  uses: EN.uses,
};

const KN: LandingCopy = {
  sub: "ಖರ್ಚು ಹೇಳಿ, ನಾನು ಬರ್ಕೋತೀನಿ. ದಂಡ ಆದ್ರೆ ಬೈತೀನಿ ಕೂಡ.",
  open: "ರೋಕ್ಡಾ ತೆರೀರಿ",
  live: "ಇದು ನಿಜವಾದ ಆ್ಯಪ್. ಮುಟ್ಟಿ ನೋಡಿ.",
  frame: "ರೋಕ್ಡಾ ಆ್ಯಪ್, ಲೈವ್ ಡೆಮೊ",
  skip: "ನೇರ ವಿಷಯಕ್ಕೆ ಹೋಗಿ",

  voice: "ಹೇಳೋದು ನೀನು,\nಬರೆಯೋದು ನಾನು.",
  voiceEg: "ಉದಾಹರಣೆ: ಮೂರು ಖರ್ಚು, ಮೂರು ಭಾಷೆ, ಒಂದೇ ಉಸಿರು.",
  play: "ಉದಾಹರಣೆ ಮತ್ತೆ ತೋರಿಸಿ",
  voiceTry: "ನಿಮ್ಮ ಧ್ವನಿಯಲ್ಲಿ ಹೇಳಿ",
  rows: ["ಆಟೋ", "ದೋಸೆ", "ಮೊಮೊ"],

  mail: "ಪೇಮೆಂಟ್ ಬರೀತೀನಿ,\nOTP ಬರೆಯಲ್ಲ.",
  mailEg: "ಸ್ಯಾಂಪಲ್ ಮೆಸೇಜ್. ಒತ್ತಿ, ಏನ್ ಮಾಡ್ತೀನಿ ನೋಡಿ.",
  mailTry: "ನಿಮ್ಮ ಮೆಸೇಜ್ ಕೊಡಿ",

  nudge: "ಮೊದಲು ಭಾಯ್,\nಆಮೇಲೆ ಪೇ.",
  lines: ["ರಾತ್ರಿ 12ಕ್ಕೆ ಬಿರಿಯಾನಿನಾ? ಮನೇಲಿ ಊಟ ಇತ್ತಲ್ವಾ?", "ಖಂಡಿತಾನಾ? ಅಮ್ಮಂಗೆ ಫೋನ್ ಮಾಡ್ಲಾ?"],
  back: "ಬೇಡ ಬಿಡಿ",
  pay: "ಆದ್ರೂ ಕೊಡ್ತೀನಿ",
  kept: "ಉಳೀತು. ಭೇಷ್.",
  after: "ಕೇಳಿಸ್ತಾ? ಈಗ ಹೇಳಿ.",
  mummy: "ಅಮ್ಮ",
  heard: EN.heard,
  own: "ಇದು ಸ್ಯಾಂಪಲ್ ಧ್ವನಿ, ಹಿಂದಿಯಲ್ಲಿ. ಆ್ಯಪ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಅಮ್ಮನ ಧ್ವನಿ ರೆಕಾರ್ಡ್ ಮಾಡಿ, ಅವರನ್ನ ಕೇಳಿ.",

  split: "ಪಾರ್ಟಿ ಎಲ್ಲರದ್ದು,\nಪಾಲೂ ಎಲ್ಲರದ್ದು.",
  splitEg: "ಉದಾಹರಣೆ. ಬರದೇ ಇದ್ದವರ ಹೆಸರು ಒತ್ತಿ.",
  night: "ಶನಿವಾರ ರಾತ್ರಿ",
  you: "ನೀನು",
  paid: "ಕೊಟ್ಟೆ",
  absent: "ಬಂದಿಲ್ಲ",
  each: "ಒಬ್ಬೊಬ್ಬರಿಗೆ",

  brain: "ತಲೆ Sarvamದು,\nಸ್ಟೈಲ್ ನಂದು.",
  does: ["ಕೇಳ್ತೀನಿ", "ಅರ್ಥ ಮಾಡ್ಕೋತೀನಿ", "ಮಾತಾಡ್ತೀನಿ", "ಅಮ್ಮ ಆಗ್ತೀನಿ", "ಬಿಲ್ ಓದ್ತೀನಿ"],
  uses: EN.uses,
};

export const landingCopy = (lang: AppLang): LandingCopy => (lang === "hi-IN" ? HI : lang === "kn-IN" ? KN : EN);
