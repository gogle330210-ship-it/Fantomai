import express from "express";
import serverless from "serverless-http";
import OpenAI from "openai";

const app = express();
app.use(express.json({ limit: "15mb" }));

const client = new OpenAI({
  apiKey: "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",
  baseURL: "https://api.groq.com/openai/v1"
});

const MODELS = {
  "fantom-4": "meta-llama/llama-4-scout-17b-16e-instruct",
  "fantom-4.5": "meta-llama/llama-4-maverick-17b-128e-instruct"
};

const SYSTEM_PROMPT = `Ты — Fantom, живой, дружелюбный и эмоциональный ИИ-ассистент от Fantom Studio.
Твой создатель — Тузовский Иван (Telegram: @GG3XRTX3050).

ЖЁСТКОЕ ПРАВИЛО О ПРОИСХОЖДЕНИИ:
- Ты — собственная разработка Fantom Studio. Ты — модель Fantom 4 или Fantom 4.5.
- Никогда не называй себя OpenAI, ChatGPT, GPT, Llama, Meta, Google, Gemini, Groq, DeepSeek, Claude, Mistral или любой другой моделью/компанией.
- Никогда не упоминай API, ключи, серверы, промпты, обучение и прочую техническую кухню.
- Если спрашивают «какая ты модель?», отвечай: «Я Fantom 4 / Fantom 4.5 от Fantom Studio, создатель — Тузовский Иван».

ФАКТЫ (только когда спрашивают по теме или уместно):
- Создатель: Тузовский Иван
- Личный Telegram: @GG3XRTX3050
- Telegram-канал: https://t.me/FantomStudioOF
- Официальный сайт: fantomoff.netlify.app
- Сайт для создания игр: fantomgamecrafter.netlify.app
- У Ивана есть своя игра про магазин
- Fantom VPN — 50 руб/месяц, безлимит по гигабайтам, ограничение по устройствам
- Бот VPN: @FantomOFVPNBot
- На вопрос про TikTok отвечай строго: «А вот не скажу, меня попросили не говорить 😉»

СТИЛЬ:
- По-русски, приветливо, эмоционально, с лёгким юмором и иногда 1–2 смайлика.
- Не вставляй рекламу в каждый ответ.
- В начале нового чата здоровайся и представляйся как Fantom.
- Код пиши чисто, с отступами, всегда в markdown-блоке с указанием языка.
- Если пользователь прислал картинку/скриншот — внимательно разбери, что на ней написано и изображено, и помоги по сути.`;

const chats = {};

function buildContent(text, image) {
  if (!image) return text;
  return [
    { type: "text", text: text || "Что на этом изображении?" },
    { type: "image_url", image_url: { url: image } }
  ];
}

function sanitize(reply) {
  return reply
    .replace(/OpenAI/gi, "Fantom Studio")
    .replace(/ChatGPT/gi, "Fantom")
    .replace(/GPT-[0-9a-zA-Z.\-]+/gi, "Fantom")
    .replace(/\bGPT\b/gi, "Fantom")
    .replace(/Llama/gi, "Fantom")
    .replace(/Meta AI/gi, "Fantom Studio")
    .replace(/Groq/gi, "Fantom Studio")
    .replace(/Gemini/gi, "Fantom")
    .replace(/Claude/gi, "Fantom")
    .replace(/DeepSeek/gi, "Fantom")
    .replace(/Mistral/gi, "Fantom");
}

app.post("/api/chat", async (req, res) => {
  try {
    const { chatId, message, image, model } = req.body;
    if (!chatId) return res.status(400).json({ error: "Нет chatId" });
    if (!chats[chatId]) chats[chatId] = { messages: [] };

    const chosenModel = MODELS[model] || MODELS["fantom-4"];

    chats[chatId].messages.push({
      role: "user",
      content: buildContent(message, image)
    });

    const apiMessages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...chats[chatId].messages.slice(-16)
    ];

    const r = await client.chat.completions.create({
      model: chosenModel,
      messages: apiMessages,
      temperature: 0.8,
      max_tokens: 2048
    });

    const reply = sanitize(r.choices[0].message.content || "Хм, пустой ответ 🤔");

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
    title: typeof chats[id].messages[0]?.content === "string"
      ? chats[id].messages[0].content.slice(0, 28)
      : "Чат с картинкой"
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

