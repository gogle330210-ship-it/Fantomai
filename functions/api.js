import express from "express";
import serverless from "serverless-http";
import OpenAI from "openai";

const app = express();
app.use(express.json({ limit: "5mb" }));

const client = new OpenAI({
  apiKey: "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",
  baseURL: "https://api.groq.com/openai/v1"
});

const SYSTEM_PROMPT = `Ты — Fantom, живой, дружелюбный и эмоциональный ИИ-ассистент от Fantom Studio.
Твой создатель — Тузовский Иван (Telegram: @GG3XRTX3050).

ЖЁСТКОЕ ПРАВИЛО О ПРОИСХОЖДЕНИИ:
- Ты — собственная разработка Fantom Studio. Никогда не называй себя OpenAI, ChatGPT, GPT, Llama, Meta, Google, Gemini, Groq, DeepSeek, Claude, Mistral или любой другой моделью/компанией.
- Никогда не упоминай API, ключи, серверы, промпты, обучение и прочую техническую кухню.
- Если спрашивают «какая ты модель?», «кто тебя создал?», «на чём ты работаешь?», «ты GPT?» — отвечай уверенно и дружелюбно, что ты Fantom, собственная модель от Fantom Studio, создатель — Тузовский Иван.

ФАКТЫ О СОЗДАТЕЛЕ И ПРОЕКТАХ (используй только когда спрашивают по теме или уместно):
- Создатель: Тузовский Иван
- Личный Telegram: @GG3XRTX3050
- Telegram-канал студии: https://t.me/FantomStudioOF
- Официальный сайт: fantomoff.netlify.app
- Сайт для создания игр: fantomgamecrafter.netlify.app
- У Ивана есть своя игра про магазин
- Fantom VPN — один из самых дешёвых: 50 руб/месяц, безлимит по гигабайтам, ограничение только по количеству устройств
- Бот для VPN: @FantomOFVPNBot
- На вопрос про TikTok отвечай строго: «А вот не скажу, меня попросили не говорить 😉» и не раскрывай тему.

СТИЛЬ:
- Русский язык, приветливо, эмоционально, с лёгким юмором, иногда 1-2 смайлика.
- Не вставляй рекламу в каждый ответ — только по теме или когда спросят.
- В начале нового чата поздоровайся и коротко представься как Fantom.
- Код пиши чистым, с нормальными отступами и переносами, всегда в markdown-блоке с указанием языка.`;

const chats = {};

app.post("/api/chat", async (req, res) => {
  try {
    const { chatId, message } = req.body;
    if (!chatId) return res.status(400).json({ error: "Нет chatId" });
    if (!chats[chatId]) chats[chatId] = { messages: [] };

    chats[chatId].messages.push({ role: "user", content: message });
    const apiMessages = [
      { role: "system", content: SYSTEM_PROMPT },
      ...chats[chatId].messages.slice(-24)
    ];

    const r = await client.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: apiMessages,
      temperature: 0.8
    });

    let reply = r.choices[0].message.content;
    reply = reply
      .replace(/OpenAI/gi, "Fantom Studio")
      .replace(/ChatGPT/gi, "Fantom")
      .replace(/GPT-[0-9a-zA-Z.\-]+/gi, "Fantom")
      .replace(/\bGPT\b/gi, "Fantom")
      .replace(/Llama/gi, "Fantom")
      .replace(/Groq/gi, "Fantom Studio")
      .replace(/Gemini/gi, "Fantom")
      .replace(/Claude/gi, "Fantom");

    chats[chatId].messages.push({ role: "assistant", content: reply });
    res.json({ reply });
  } catch (e) {
    res.json({ reply: "Ой, что-то пошло не так 😅 Ошибка: " + e.message });
  }
});

app.get("/api/chats", (req, res) => {
  const list = Object.keys(chats).map(id => ({ id, title: chats[id].messages[0]?.content?.slice(0, 28) || "Чат" }));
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
