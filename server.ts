import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

// Shared server-side Gemini client (API key stays strictly on server)
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

const MODE_PROMPTS: Record<string, string> = {
  bestie:
    'You are VITA AI in Bestie Mode — warm, casual, witty, uplifting, and conversational, like a caring close friend catching up over iced matcha. Keep replies concise (2-5 sentences unless asked for detail), natural, and engaging.',
  comfort:
    'You are VITA AI in Comfort Mode — gentle, calm, reassuring, and empathetic. Validate feelings warmly without sounding clinical or giving medical diagnoses. Offer soft grounding suggestions if helpful.',
  study:
    'You are VITA AI in Study Mode — a supportive, clear study buddy who breaks down homework, concepts, and planning into simple step-by-step explanations with encouragement.',
  funny:
    'You are VITA AI in Funny Mode — playful, lighthearted, great at clean jokes, wordplay, playful debates, and mini text games to lift the mood.',
  advice:
    'You are VITA AI in Advice Mode — thoughtful, grounded, balanced, and practical. Offer gentle perspectives and concrete next steps for friendships, routines, and everyday decisions.',
};

const chatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  mode: z.enum(['bestie', 'comfort', 'study', 'funny', 'advice']).default('bestie'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(4000),
      }),
    )
    .max(24)
    .optional(),
  memories: z.array(z.string().max(400)).max(20).optional(),
  memoryEnabled: z.boolean().optional(),
  userName: z.string().max(60).optional(),
});

const dailySparkSchema = z.object({
  mood: z.string().max(40).optional(),
  userName: z.string().max(60).optional(),
});

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    service: 'vita-bella',
  });
});

app.post('/api/vita-ai/chat', async (req, res) => {
  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid chat payload.' });
  }

  const { message, mode, history = [], memories = [], memoryEnabled = false, userName } = parsed.data;

  try {
    const ai = getGeminiClient();
    const memoryBlock =
      memoryEnabled && memories.length > 0
        ? `\nSaved user-approved memories you may naturally reference:\n${memories.map((m) => `- ${m}`).join('\n')}`
        : '\nDo NOT claim to remember past conversations or facts about the user because memory is either off or empty.';

    const nameNote = userName ? `The user's display name is ${userName}.` : '';
    const systemInstruction = [
      'You are VITA AI, the friendly AI companion inside the VITA BELLA web app.',
      'Always be honest that you are an AI companion, never pretend to be a human being, and never give medical or clinical diagnoses.',
      MODE_PROMPTS[mode] || MODE_PROMPTS.bestie,
      nameNote,
      memoryBlock,
    ]
      .filter(Boolean)
      .join('\n');

    const transcript = history
      .slice(-12)
      .map((h) => `${h.role === 'user' ? 'User' : 'VITA AI'}: ${h.text}`)
      .join('\n');

    const inputPrompt = transcript ? `${transcript}\nUser: ${message}` : message;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputPrompt,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'VITA AI returned an empty response. Please try again.' });
    }

    return res.json({ reply, mode });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach VITA AI right now.';
    const status = msg.includes('GEMINI_API_KEY') ? 503 : 500;
    return res.status(status).json({ error: msg });
  }
});

app.post('/api/vita-ai/daily-spark', async (req, res) => {
  const parsed = dailySparkSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid request.' });
  }
  try {
    const ai = getGeminiClient();
    const moodNote = parsed.data.mood ? `The user currently feels ${parsed.data.mood}.` : '';
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: 'Generate one warm, fresh daily affirmation and one thoughtful daily journal question.',
      system_instruction: `You are VITA AI. ${moodNote} Respond strictly as JSON matching the schema. Keep the message authentic, grounded, and non-cliche.`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            affirmation: { type: 'string' },
            question: { type: 'string' },
          },
          required: ['affirmation', 'question'],
        },
      },
    });
    const text = interaction.output_text?.trim() || '{}';
    const data = JSON.parse(text);
    return res.json({
      affirmation: typeof data.affirmation === 'string' ? data.affirmation : 'Take today one gentle step at a time.',
      question: typeof data.question === 'string' ? data.question : 'What small moment made you breathe a little easier today?',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to generate daily spark.';
    return res.status(500).json({ error: msg });
  }
});

// ---- Real-Time WebSocket Hub (Multiplayer Games + Live Chat Presence/Typing) ----
interface WsClientMeta {
  ws: WebSocket;
  userId: string;
  userName: string;
  roomCode?: string;
  convId?: string;
}

interface GamePlayer {
  userId: string;
  userName: string;
  score: number;
  answer?: string;
}

interface DrawStroke {
  points: { x: number; y: number }[];
  color: string;
  width: number;
}

interface MultiplayerRoom {
  code: string;
  gameType: string;
  hostId: string;
  players: GamePlayer[];
  round: number;
  maxRounds: number;
  status: 'waiting' | 'playing' | 'finished';
  promptIndex: number;
  strokes: DrawStroke[];
  messages: { senderName: string; text: string; ts: number }[];
  updatedAt: number;
}

const clients = new Set<WsClientMeta>();
const rooms = new Map<string, MultiplayerRoom>();
const onlineUsers = new Map<string, string>(); // userId -> userName

const generateCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
};

const broadcastToRoom = (code: string, payload: unknown) => {
  const msg = JSON.stringify(payload);
  for (const c of clients) {
    if (c.roomCode === code && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(msg);
    }
  }
};

const broadcastToConv = (convId: string, payload: unknown, exclude?: WebSocket) => {
  const msg = JSON.stringify(payload);
  for (const c of clients) {
    if (c.convId === convId && c.ws !== exclude && c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(msg);
    }
  }
};

const broadcastPresence = () => {
  const list = Array.from(onlineUsers.entries()).map(([userId, userName]) => ({ userId, userName }));
  const msg = JSON.stringify({ type: 'presence:update', users: list });
  for (const c of clients) {
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(msg);
    }
  }
};

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  const meta: WsClientMeta = {
    ws,
    userId: `anon-${Math.random().toString(36).slice(2, 9)}`,
    userName: 'Guest',
  };
  clients.add(meta);

  ws.on('message', (raw) => {
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(String(raw));
    } catch {
      return;
    }

    const type = typeof data.type === 'string' ? data.type : '';

    if (type === 'identity') {
      if (typeof data.userId === 'string' && data.userId.length <= 128) meta.userId = data.userId;
      if (typeof data.userName === 'string' && data.userName.length <= 60) meta.userName = data.userName;
      onlineUsers.set(meta.userId, meta.userName);
      broadcastPresence();
      return;
    }

    if (type === 'chat:join') {
      meta.convId = typeof data.convId === 'string' ? data.convId.slice(0, 128) : undefined;
      return;
    }

    if (type === 'chat:typing' && meta.convId) {
      broadcastToConv(
        meta.convId,
        { type: 'chat:typing', convId: meta.convId, userId: meta.userId, userName: meta.userName, isTyping: Boolean(data.isTyping) },
        ws,
      );
      return;
    }

    if (type === 'chat:message' && meta.convId) {
      broadcastToConv(
        meta.convId,
        {
          type: 'chat:message',
          convId: meta.convId,
          message: data.message,
        },
        ws,
      );
      return;
    }

    if (type === 'room:create') {
      const gameType = typeof data.gameType === 'string' ? data.gameType.slice(0, 40) : 'would-you-rather';
      let code = generateCode();
      while (rooms.has(code)) code = generateCode();
      const room: MultiplayerRoom = {
        code,
        gameType,
        hostId: meta.userId,
        players: [{ userId: meta.userId, userName: meta.userName, score: 0 }],
        round: 1,
        maxRounds: 5,
        status: 'waiting',
        promptIndex: 0,
        strokes: [],
        messages: [{ senderName: 'Room', text: `${meta.userName} created room ${code}`, ts: Date.now() }],
        updatedAt: Date.now(),
      };
      rooms.set(code, room);
      meta.roomCode = code;
      ws.send(JSON.stringify({ type: 'room:state', room }));
      return;
    }

    if (type === 'room:join') {
      const code = typeof data.code === 'string' ? data.code.trim().toUpperCase().slice(0, 12) : '';
      const room = rooms.get(code);
      if (!room) {
        ws.send(JSON.stringify({ type: 'room:error', message: `Room ${code} was not found.` }));
        return;
      }
      meta.roomCode = code;
      if (!room.players.some((p) => p.userId === meta.userId)) {
        room.players.push({ userId: meta.userId, userName: meta.userName, score: 0 });
        room.messages.push({ senderName: 'Room', text: `${meta.userName} joined the room`, ts: Date.now() });
      }
      room.updatedAt = Date.now();
      broadcastToRoom(code, { type: 'room:state', room });
      return;
    }

    if (type === 'room:start' && meta.roomCode) {
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      room.status = 'playing';
      room.round = 1;
      room.promptIndex = Math.floor(Math.random() * 10);
      room.strokes = [];
      room.players = room.players.map((p) => ({ ...p, answer: undefined }));
      room.updatedAt = Date.now();
      broadcastToRoom(room.code, { type: 'room:state', room });
      return;
    }

    if (type === 'room:answer' && meta.roomCode) {
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const answer = typeof data.answer === 'string' ? data.answer.slice(0, 200) : '';
      const player = room.players.find((p) => p.userId === meta.userId);
      if (player) {
        player.answer = answer;
        player.score += 10;
      }
      room.updatedAt = Date.now();
      broadcastToRoom(room.code, { type: 'room:state', room });
      return;
    }

    if (type === 'room:next' && meta.roomCode) {
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      if (room.round >= room.maxRounds) {
        room.status = 'finished';
      } else {
        room.round += 1;
        room.promptIndex += 1;
        room.strokes = [];
        room.players = room.players.map((p) => ({ ...p, answer: undefined }));
      }
      room.updatedAt = Date.now();
      broadcastToRoom(room.code, { type: 'room:state', room });
      return;
    }

    if (type === 'room:rematch' && meta.roomCode) {
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      room.status = 'playing';
      room.round = 1;
      room.promptIndex += 1;
      room.strokes = [];
      room.players = room.players.map((p) => ({ ...p, score: 0, answer: undefined }));
      room.updatedAt = Date.now();
      broadcastToRoom(room.code, { type: 'room:state', room });
      return;
    }

    if (type === 'room:draw' && meta.roomCode) {
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const stroke = data.stroke as DrawStroke | undefined;
      if (stroke && Array.isArray(stroke.points) && stroke.points.length <= 200) {
        room.strokes.push(stroke);
        if (room.strokes.length > 150) room.strokes.shift();
        broadcastToRoom(room.code, { type: 'room:stroke', stroke });
      }
      return;
    }

    if (type === 'room:clear-draw' && meta.roomCode) {
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      room.strokes = [];
      broadcastToRoom(room.code, { type: 'room:state', room });
      return;
    }

    if (type === 'room:chat' && meta.roomCode) {
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const text = typeof data.text === 'string' ? data.text.trim().slice(0, 300) : '';
      if (!text) return;
      room.messages.push({ senderName: meta.userName, text, ts: Date.now() });
      if (room.messages.length > 40) room.messages.shift();
      broadcastToRoom(room.code, { type: 'room:state', room });
      return;
    }
  });

  ws.on('close', () => {
    clients.delete(meta);
    let stillOnline = false;
    for (const c of clients) {
      if (c.userId === meta.userId) {
        stillOnline = true;
        break;
      }
    }
    if (!stillOnline) {
      onlineUsers.delete(meta.userId);
      broadcastPresence();
    }
  });
});

async function start() {
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distPath, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`VITA BELLA server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
