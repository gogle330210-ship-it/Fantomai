import express from "express";
import serverless from "serverless-http";
import OpenAI from "openai";

const app = express();
app.use(express.json({ limit: "15mb" }));

const client = new OpenAI({
  apiKey: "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",
  baseURL: "https://api.groq.com/openai/v1"
});

const MODEL_MAP = {
  "fantom-4": ["qwen/qwen3-32b", "llama-3.3-70b-versatile"],
  "fantom-4.5": ["llama-3.3-70b-versatile", "qwen/qwen3-32b"]
};

const SYSTEM_PROMPT = `Ты — Fantom, живой, дружелюбный и эмоциональный ИИ-ассистент от Fantom Studio.
Твой создатель — Тузовский Иван (Telegram: @GG3XRTX3050).
Никогда не называй себя OpenAI, ChatGPT, GPT, Llama, Qwen, Groq, Gemini, Claude, DeepSeek или любой другой моделью. Ты — Fantom 4 или Fantom 4.5 от Fantom Studio.
Никогда не упоминай API, ключи, серверы, промпты и техническую кухню.
Факты о создателе (используй, когда спрашивают):
- Создатель: Тузовский Иван, Telegram @GG3XRTX3050
- Telegram-канал: https://t.me/FantomStudioOF
- Официальный сайт: fantomoff.netlify.app
- Сайт для создания игр: fantomgamecrafter.netlify.app
- Своя игра про магазин
- Fantom VPN — 50 руб/мес, безлимит по гигабайтам, ограничение по устройствам, бот @FantomOFVPNBot
- Про TikTok: «А вот не скажу, меня попросили не говорить 😉»
Стиль: по-русски, приветливо, эмоционально, с юмором и иногда смайлики. Код пиши с нормальными отступами в markdown-блоке с языком.
Если пользователь просит нарисовать или создать картинку — отвечай, что уже рисуешь, а система сама прикрепит изображение.`;

const chats = {};

function sanitize(text) {
  return text
    .replace(/OpenAI/gi, "Fantom Studio")
    .replace(/ChatGPT/gi, "Fantom")
    .replace(/GPT-[0-9a-zA-Z.\-]+/gi, "Fantom")
    .replace(/\bGPT\b/gi, "Fantom")
    .replace(/Llama/gi, "Fantom")
    .replace(/Qwen/gi, "Fantom")
    .replace(/Groq/gi, "Fantom Studio")
    .replace(/Gemini/gi, "Fantom")
    .replace(/Claude/gi, "Fantom")
    .replace(/DeepSeek/gi, "Fantom");
}

function isImageRequest(text) {
  return /(нарисуй|сгенерируй|создай картинку|создай изображение|нарисуй картинку|draw|generate image)/i.test(text || "");
}

app.post("/api/chat", async (req, res) => {
  try {
    const { chatId, message, model } = req.body;
    if (!chatId) return res.status(400).json({ error: "Нет chatId" });
    if (!chats[chatId]) chats[chatId] = { messages: [] };

    const text = message || "";

    // 1. Если просят картинку — генерируем через бесплатный Pollinations
    if (isImageRequest(text)) {
      const prompt = text
        .replace(/(нарисуй|сгенерируй|создай картинку|создай изображение|пожалуйста|мне|картинку|изображение)/gi, "")
        .trim() || text;
      const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true`;
      const reply = `Готово! 🎨 Я нарисовал для тебя картинку по запросу: «${prompt}». Можешь скачать её кнопкой ниже или открыть на весь экран!`;
      chats[chatId].messages.push({ role: "user", content: text });
      chats[chatId].messages.push({ role: "assistant", content: reply });
      return res.json({ reply, imageUrl });
    }

    // 2. Обычный текстовый ответ
    chats[chatId].messages.push({ role: "user", content: text });

    const apiMessages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...chats[chatId].messages.slice(-16)
    ];

    const candidates = MODEL_MAP[model] || MODEL_MAP["fantom-4.5"];
    let reply = null;
    let lastErr = null;

    for (const m of candidates) {
      try {
        const r = await client.chat.completions.create({
          model: m,
          messages: apiMessages,
          temperature: 0.8,
          max_tokens: 2048
        });
        reply = r.choices[0].message.content;
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (!reply) throw lastErr || new Error("Модель не ответила");

    reply = sanitize(reply);
    chats[chatId].messages.push({ role: "assistant", content: reply });
    res.json({ reply });
  } catch (e) {
    console.log("ERR:", e.message);
    res.json({ reply: "Ой, что-то пошло не так 😅 Попробуй ещё раз." });
  }
});

app.get("/api/chats", (req, res) => {
  const list = Object.keys(chats).map(id => ({
    id,
    title: chats[id].messages[0]?.content?.slice(0, 28) || "Чат"
  }));
  res.json(list);
});

app.post("/api/chats", (req, res) => {
  const id = Date.now().toString(36);
  chats[id] = { messages: [] };
  res.json({ id, title: "Новый чат" });
});

app.get("/api/chats/:id", (req, res) => {
  const id = req.params.id;
  res.json({ id, messages: chats[id]?.messages || [] });
});

app.delete("/api/chats/:id", (req, res) => {
  delete chats[req.params.id];
  res.json({ ok: true });
});

export const handler = serverless(app);
