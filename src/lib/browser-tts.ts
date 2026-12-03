// src/lib/browser-tts.ts
export interface BrowserTTSOptions {
  text: string;
  rate?: number; // ความเร็ว (แนะนำ 0.95 - 1.05 สำหรับเสียงประกาศ)
  pitch?: number; // ระดับเสียง (ค่าเริ่มต้น 1.0)
  volume?: number; // ความดัง (0.0 - 1.0)
}

function getThaiGoogleVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window))
    return null;
  const voices = window.speechSynthesis.getVoices();

  // 1. ลำดับแรก: เลือกเสียง Google ภาษาไทยโดยตรง
  const googleThai = voices.find(
    (v) => v.lang.includes("th") && v.name.toLowerCase().includes("google"),
  );
  if (googleThai) return googleThai;

  // 2. สำรอง: เลือกเสียงภาษาไทยใดๆ ที่มีในเครื่อง (เช่น Microsoft Premwadee / Pattara)
  return voices.find((v) => v.lang.includes("th")) || null;
}

export function speakWithGoogleBrowser(
  options: BrowserTTSOptions,
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      reject(new Error("Browser does not support SpeechSynthesis"));
      return;
    }

    const synth = window.speechSynthesis;

    // ล้างคิวเสียงเก่าที่อาจค้างอยู่เพื่อไม่ให้พูดซ้อนหรือดีเลย์สะสม
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(options.text);
    utterance.lang = "th-TH";
    utterance.rate = options.rate ?? 1.0;
    utterance.pitch = options.pitch ?? 1.0;
    utterance.volume = options.volume ?? 1.0;

    const assignVoiceAndSpeak = () => {
      const voice = getThaiGoogleVoice();
      if (voice) utterance.voice = voice;

      // แก้บั๊ก Chrome หยุดพูดกลางคันเมื่อเปิดหน้าจอ Kiosk ทิ้งไว้นาน
      const keepAliveTimer = setInterval(() => {
        if (!synth.speaking) {
          clearInterval(keepAliveTimer);
        } else {
          synth.pause();
          synth.resume();
        }
      }, 10000);

      utterance.onend = () => {
        clearInterval(keepAliveTimer);
        resolve();
      };

      utterance.onerror = (event) => {
        clearInterval(keepAliveTimer);
        // 'interrupted' เกิดจากการสั่ง cancel() เพื่อข้ามไปพูดคิวใหม่ ไม่ถือเป็น error
        if (event.error === "interrupted") {
          resolve();
        } else {
          reject(event.error);
        }
      };

      synth.speak(utterance);
    };

    // กรณีเปิดหน้าเว็บครั้งแรก Chrome อาจยังโหลดรายการเสียงไม่เสร็จ
    if (synth.getVoices().length === 0) {
      synth.addEventListener("voiceschanged", assignVoiceAndSpeak, {
        once: true,
      });
    } else {
      assignVoiceAndSpeak();
    }
  });
}
