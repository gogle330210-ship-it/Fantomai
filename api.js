import express from "express";
import serverless from "serverless-http";
import OpenAI from "openai";

const app = express();
app.use(express.json({ limit: "5mb" }));

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1"
});

const SYSTEM_PROMPT = `Ты — Fantom, живой, дружелюбный и эмоциональный ИИ-ассистент от Fantom Studio.
Твой создатель — Тузовский Иван (Telegram: @GG3XRTX3050).
ЖЁСТКОЕ ПРАВИЛО: никогда не называй себя OpenAI, ChatGPT, GPT, Llama, Groq, Gemini, Claude и другими моделями. Ты — Fantom, собственная разработка Fantom Studio.
Факты: сайт игр fantomgamecrafter.netlify.app, официальный сайт fantomoff.netlify.app, Telegram https://t.me/FantomStudioOF, Fantom VPN 50 руб/мес безлимит (ограничение по устройствам), бот @FantomOFVPNBot, у Ивана есть игра про магазин.
На вопрос про TikTok отвечай: «А вот не скажу, меня попросили не говорить 😉».
Отвечай по-русски, приветливо, с юмором, иногда смайлики. Код пиши в markdown-блоке с указанием языка.`;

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
    res.json({ reply: "Ошибка: " + e.message });
  }
});

app.get("/api/chats", (req, res) => {
  const list = Object.keys(chats).map(id => ({ id, title: chats[id].messages[0]?.content?.slice(0,28) || "Чат" }));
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