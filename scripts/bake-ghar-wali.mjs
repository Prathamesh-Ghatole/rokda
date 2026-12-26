#!/usr/bin/env node
/**
 * Offline Demo Voice Baker for Ghar Wali Awaz (§3.5)
 *
 * Usage:
 *   node scripts/bake-ghar-wali.mjs --mummy ./local-voices/mummy.ogg --papa ./local-voices/papa.ogg
 *
 * Calls Sarvam POST /voices/create once per parent voice, then POST /voices/clone for
 * the demo line bank (5 Mummy + 5 Papa + test-call + farewells) and writes pre-baked audio
 * to public/audio/incoming-call/{mummy,papa}/{lineId}-{mood}.mp3 for instant zero-cost demo playback.
 * Never commit raw WhatsApp originals — keep them in a gitignored local folder.
 */
import fs from "node:fs";
import path from "node:path";

const SARVAM_BASE = "https://api.sarvam.ai";

function loadEnvKey() {
  if (process.env.SARVAM_API_KEY) return process.env.SARVAM_API_KEY.trim();
  if (process.env.Sarvam_key) return process.env.Sarvam_key.trim();
  const envPath = path.resolve(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    const raw = fs.readFileSync(envPath, "utf8");
    const match = raw.match(/^(?:SARVAM_API_KEY|Sarvam_key)\s*=\s*(.+)$/m);
    if (match) return match[1].trim().replace(/^["']|["']$/g, "");
  }
  throw new Error("Missing SARVAM_API_KEY in environment or .env");
}

function getArg(flag) {
  const idx = process.argv.indexOf(flag);
  return idx >= 0 ? process.argv[idx + 1] : null;
}

const DEMO_LINES = {
  mummy: [
    { id: "m1", mood: "concerned", text: "Itni raat ko Swiggy? Phir pet kharaab hoga beta." },
    { id: "m2", mood: "concerned", text: "Zomato pe itna kyun? Ghar ka khaana nahi pasand aa raha?" },
    { id: "m3", mood: "concerned", text: "Beta Goa jaane ke paise nahi bachenge iss haalat mein." },
    { id: "m4", mood: "concerned", text: "Phir se Zepto? Fridge khaali hai kya?" },
    { id: "m5", mood: "concerned", text: "Mera doodh ka account khaali hai, teri tapri ki chai kaise aati hai?" },
    { id: "farewell", mood: "concerned", text: "Beta, beta khatam ho gaya. Ab khud hi paisa bachaana seekh le, theek hai?" },
  ],
  papa: [
    { id: "p1", mood: "angry", text: "Tune phir se Zomato pe paise phenk diye? Dimaag ka istemal kar." },
    { id: "p2", mood: "angry", text: "Paise ped pe lage hain? Amazon pe itna kharcha?" },
    { id: "p3", mood: "angry", text: "Beta, salary se zyada kharcha? Ghar aake baat karte hain." },
    { id: "p4", mood: "angry", text: "Flipkart pe fir se? Jo cheez chahiye zarurat ki thi?" },
    { id: "p5", mood: "angry", text: "Rukh, main maa ko bulata hu ab." },
    { id: "test-call", mood: "angry", text: "Beta, yeh Rokda ka test call hai. Jab real mein tune galti ki, main sach mein shout karunga." },
    { id: "farewell", mood: "angry", text: "Beta khatam. Ab bina phone kiye hi samajhdari dikhaana. Shabash." },
  ],
};

async function createVoice(apiKey, filePath, caller) {
  const buf = fs.readFileSync(filePath);
  const form = new FormData();
  form.append("file", new Blob([buf]), path.basename(filePath));
  form.append("name", `rokda-demo-${caller}`);
  form.append("language", "hi-IN");
  form.append("gender", caller === "papa" ? "male" : "female");
  form.append("remove_background_noise", "true");

  const res = await fetch(`${SARVAM_BASE}/voices/create`, {
    method: "POST",
    headers: { "api-subscription-key": apiKey },
    body: form,
  });
  if (!res.ok) throw new Error(`Create ${caller} voice failed (${res.status}): ${await res.text()}`);
  const data = await res.json();
  const voiceId = data?.data?.voice_id || data?.voice_id;
  if (!voiceId) throw new Error(`No voice_id returned for ${caller}`);
  return voiceId;
}

async function bakeLine(apiKey, voiceId, text, outPath) {
  const res = await fetch(`${SARVAM_BASE}/voices/clone`, {
    method: "POST",
    headers: {
      "api-subscription-key": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      voice_id: voiceId,
      text,
      language_code: "hi-IN",
      output_audio_codec: "mp3",
    }),
  });
  if (!res.ok) throw new Error(`Bake failed (${res.status}) for ${outPath}: ${await res.text()}`);
  const data = await res.json();
  const b64 = data?.audios?.[0]?.audio || data?.audios?.[0] || data?.audio;
  if (!b64) throw new Error(`No audio returned for ${outPath}`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(b64, "base64"));
}

async function main() {
  const mummyPath = getArg("--mummy");
  const papaPath = getArg("--papa");
  if (!mummyPath && !papaPath) {
    console.log("Usage: node scripts/bake-ghar-wali.mjs --mummy <path> --papa <path>");
    process.exit(1);
  }
  const apiKey = loadEnvKey();
  const targets = [
    ...(mummyPath ? [["mummy", mummyPath]] : []),
    ...(papaPath ? [["papa", papaPath]] : []),
  ];

  for (const [caller, samplePath] of targets) {
    console.log(`Cloning ${caller} voice from ${samplePath}...`);
    const voiceId = await createVoice(apiKey, samplePath, caller);
    console.log(`  voice_id = ${voiceId}`);
    for (const item of DEMO_LINES[caller]) {
      const outPath = path.resolve(process.cwd(), "public/audio/incoming-call", caller, `${item.id}-${item.mood}.mp3`);
      await bakeLine(apiKey, voiceId, item.text, outPath);
      console.log(`  baked -> ${path.relative(process.cwd(), outPath)}`);
    }
  }
  console.log("Done baking Ghar Wali Awaz demo MP3s.");
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
