

// // converted_app/backend/index.js
// const express = require('express');
// const multer = require('multer');
// const cors = require('cors');
// const fs = require('fs');
// const path = require('path');
// const { parse } = require('csv-parse/sync');
// const { OpenAI } = require('openai');
// const { v4: uuidv4 } = require('uuid');
// const _ = require('lodash');
// require('dotenv').config();

// const app = express();
// app.use(cors());
// app.use(express.json({ limit: '20mb' }));
// app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// const upload = multer({ limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

// const OPENAI_KEY = process.env.OPENAI_API_KEY;
// if (!OPENAI_KEY) {
//   console.warn('WARNING: OPENAI_API_KEY not set. Set it in environment before starting.');
// }
// const client = new OpenAI({ apiKey: OPENAI_KEY });

// // ----------------- Persistence for embeddings -----------------
// const DATA_DIR = path.join(__dirname, 'data');
// const EMB_FILE = path.join(DATA_DIR, 'embeddings.json');
// if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// // ----------------- Agentic tools definition -----------------
// const agentTools = [
//   {
//     type: "function",
//     function: {
//       name: "retrieve_docs",
//       description: "Retrieve the most relevant document chunks from uploaded files based on a natural language query.",
//       parameters: {
//         type: "object",
//         properties: {
//           query: {
//             type: "string",
//             description: "A natural language search query or sub-question to search for in the documents."
//           },
//           top_k: {
//             type: "integer",
//             description: "How many chunks to retrieve (between 1 and 10).",
//             default: 4
//           }
//         },
//         required: ["query"]
//       }
//     }
//   }
// ];

// // ----------------- Embedding store helpers -----------------
// function loadEmbeddings() {
//   try {
//     if (!fs.existsSync(EMB_FILE)) return [];
//     const raw = fs.readFileSync(EMB_FILE, 'utf8');
//     return JSON.parse(raw);
//   } catch (e) {
//     console.error('Failed to load embeddings:', e);
//     return [];
//   }
// }
// function saveEmbeddings(store) {
//   fs.writeFileSync(EMB_FILE, JSON.stringify(store, null, 2), 'utf8');
// }

// // ----------------- Math helpers (cosine similarity) -----------------
// function dot(a, b) {
//   let s = 0;
//   for (let i = 0; i < a.length; i++) s += a[i] * b[i];
//   return s;
// }
// function norm(a) {
//   let s = 0;
//   for (let i = 0; i < a.length; i++) s += a[i] * a[i];
//   return Math.sqrt(s);
// }
// function cosineSim(a, b) {
//   return dot(a, b) / (norm(a) * norm(b) + 1e-10);
// }

// // ----------------- Chunking & embeddings helpers -----------------
// function chunkText(text, chunkSize = 1200, overlap = 200) {
//   if (!text) return [];
//   const out = [];
//   let start = 0;
//   while (start < text.length) {
//     const end = Math.min(start + chunkSize, text.length);
//     const chunk = text.slice(start, end).trim();
//     if (chunk) out.push(chunk);
//     start += chunkSize - overlap;
//   }
//   return out;
// }

// async function createEmbeddingsForChunks(chunks) {
//   const embeddings = [];
//   for (let i = 0; i < chunks.length; i += 10) {
//     const batch = chunks.slice(i, i + 10);
//     const resp = await client.embeddings.create({
//       model: 'text-embedding-3-large',
//       input: batch
//     });
//     for (let j = 0; j < resp.data.length; j++) {
//       embeddings.push(resp.data[j].embedding);
//     }
//   }
//   return embeddings;
// }

// async function ingestFileToEmbeddings({ fileId, filename, textContent }) {
//   const store = loadEmbeddings();
//   if (store.some(s => s.fileId === fileId)) {
//     console.log('File already ingested:', filename);
//     return;
//   }
//   const chunks = chunkText(textContent, 1200, 200);
//   if (chunks.length === 0) return;

//   const embeddings = await createEmbeddingsForChunks(chunks);
//   for (let i = 0; i < chunks.length; i++) {
//     store.push({
//       id: uuidv4(),
//       fileId,
//       filename,
//       chunkIndex: i,
//       chunk: chunks[i],
//       embedding: embeddings[i],
//       createdAt: new Date().toISOString()
//     });
//   }
//   saveEmbeddings(store);
//   console.log(`Ingested ${chunks.length} chunks from ${filename}`);
// }

// // retrieve top-K relevant chunks for a query
// async function retrieveRelevantChunks(query, topK = 3) {
//   if (!query || query.trim().length === 0) return [];
//   const qEmbResp = await client.embeddings.create({
//     model: 'text-embedding-3-large',
//     input: query
//   });
//   const qEmb = qEmbResp.data[0].embedding;
//   const store = loadEmbeddings();
//   if (store.length === 0) return [];
//   const scored = store.map(item => ({
//     item,
//     score: cosineSim(qEmb, item.embedding)
//   }));
//   scored.sort((a, b) => b.score - a.score);
//   return scored.slice(0, topK).map(s => ({
//     chunk: s.item.chunk,
//     filename: s.item.filename,
//     score: s.score,
//     chunkIndex: s.item.chunkIndex
//   }));
// }

// // ----------------- Tool execution -----------------
// async function executeToolCall(toolCall) {
//   const toolName = toolCall.function.name;
//   let args = {};
//   try {
//     args = JSON.parse(toolCall.function.arguments || "{}");
//   } catch (e) {
//     console.error("Failed to parse tool arguments:", e);
//   }

//   if (toolName === "retrieve_docs") {
//     const query = args.query || "";
//     const topK = Math.min(Math.max(args.top_k || 4, 1), 10);
//     const chunks = await retrieveRelevantChunks(query, topK);

//     return JSON.stringify({
//       queryUsed: query,
//       topK,
//       results: chunks
//     });
//   }

//   return JSON.stringify({ error: `Unknown tool: ${toolName}` });
// }

// // ----------------- Existing parsing helpers -----------------
// function parseCSVBuffer(buf){
//   try {
//     const s = buf.toString('utf8');
//     const records = parse(s, { columns: true, skip_empty_lines: true });
//     return records;
//   } catch(e){
//     return [];
//   }
// }
// function parseJSONLBuffer(buf){
//   try {
//     const s = buf.toString('utf8').trim();
//     if(!s) return [];
//     if(s.startsWith('[')){
//       return JSON.parse(s);
//     }
//     const lines = s.split('\n').map(l=>l.trim()).filter(Boolean);
//     const out = [];
//     for(const l of lines){
//       try { out.push(JSON.parse(l)); } catch(e){ continue; }
//     }
//     return out;
//   } catch(e){
//     return [];
//   }
// }
// function mapByFilename(name){
//   const lname = name.toLowerCase();
//   if(lname.includes('sales')) return 'sales';
//   if(lname.includes('service')) return 'service';
//   if(lname.includes('telemetry') || lname.includes('tele')) return 'telemetry';
//   if(lname.includes('app_event') || lname.includes('app-events') || lname.includes('appevents')) return 'app_events';
//   if(lname.includes('nlu')) return 'nlu';
//   if(lname.includes('dialog')) return 'dialogs';
//   if(lname.endsWith('.csv')) return 'sales';
//   return null;
// }

// // ----------------- Agentic RAG loop -----------------
// async function runAgenticRag(userQuestion) {
//   const systemPrompt = `
// You are a Senior Automotive AI Agent.

// You can:
// - Think step-by-step.
// - Use the tool "retrieve_docs" to search in uploaded documents when needed.
// - Call the tool multiple times with different sub-queries if helpful.
// - Combine retrieved evidence with your own automotive domain knowledge.

// Your goals:
// - Answer as a senior automotive engineer.
// - If you use tools, explicitly reason about the results.
// - When you are satisfied, respond with a final answer for the user.

// Format your final answer as:
// Summary:
// - ...

// Key Points:
// - ...

// Recommended Actions:
// - ...
// `;

//   const messages = [
//     { role: "system", content: systemPrompt },
//     { role: "user", content: userQuestion }
//   ];

//   const toolTrace = [];
//   const MAX_STEPS = 6;

//   for (let step = 0; step < MAX_STEPS; step++) {
//     const response = await client.chat.completions.create({
//       model: "gpt-4o-mini",
//       messages,
//       tools: agentTools,
//       tool_choice: "auto",
//       temperature: 0.2,
//       max_tokens: 900
//     });

//     const message = response.choices[0].message;

//     if (message.tool_calls && message.tool_calls.length > 0) {
//       for (const toolCall of message.tool_calls) {
//         toolTrace.push({
//           step,
//           tool: toolCall.function.name,
//           rawArgs: toolCall.function.arguments
//         });

//         const toolResult = await executeToolCall(toolCall);
//         toolTrace[toolTrace.length - 1].result = toolResult;

//         // echo tool call and result back into the conversation
//         messages.push({
//           role: "assistant",
//           tool_calls: [toolCall]
//         });
//         messages.push({
//           role: "tool",
//           tool_call_id: toolCall.id,
//           name: toolCall.function.name,
//           content: toolResult
//         });
//       }
//       continue; // loop again so model can use new info
//     }

//     if (message.content) {
//       return {
//         answer: message.content,
//         toolTrace
//       };
//     }

//     break;
//   }

//   return {
//     answer: "I'm sorry, I couldn't complete the reasoning steps in time.",
//     toolTrace
//   };
// }

// // ----------------- API: ingest uploaded files and create embeddings -----------------
// app.post('/api/upload', upload.array('files'), async (req, res) => {
//   try {
//     const files = req.files || [];
//     const ingested = [];
//     for (const f of files) {
//       const name = f.originalname;
//       const fileId = uuidv4();
//       const lower = name.toLowerCase();

//       let text = '';
//       if (lower.endsWith('.csv')) {
//         const rows = parseCSVBuffer(f.buffer);
//         text = rows.map(r => JSON.stringify(r)).join('\n');
//       } else if (lower.endsWith('.json') || lower.endsWith('.jsonl')) {
//         const js = parseJSONLBuffer(f.buffer);
//         text = JSON.stringify(js);
//       } else {
//         text = f.buffer.toString('utf8');
//       }

//       await ingestFileToEmbeddings({ fileId, filename: name, textContent: text });
//       ingested.push({ fileId, filename: name });
//     }
//     return res.json({ ok: true, ingested });
//   } catch (err) {
//     console.error('Upload+ingest error', err);
//     return res.status(500).json({ error: 'Upload/ingest failed' });
//   }
// });

// // ----------------- Convenience endpoint: ingest a local file path (for testing) -----------------
// // Example: POST { "path": "/mnt/data/app4.py" }
// app.post('/api/ingest-local', async (req, res) => {
//   try {
//     const p = req.body.path;
//     if (!p || typeof p !== 'string') return res.status(400).json({ error: 'path required in JSON body' });
//     if (!fs.existsSync(p)) return res.status(400).json({ error: 'file not found at path' });

//     const text = fs.readFileSync(p, 'utf8');
//     const fileId = uuidv4();
//     const filename = path.basename(p);
//     await ingestFileToEmbeddings({ fileId, filename, textContent: text });
//     return res.json({ ok: true, fileId, filename });
//   } catch (err) {
//     console.error('ingest-local error', err);
//     return res.status(500).json({ error: 'ingest-local failed' });
//   }
// });

// // ----------------- Main chat endpoint (agentic RAG) -----------------
// app.post('/api/chat', upload.array('files'), async (req, res) => {
//   try {
//     // 1) Ingest any files that came with this query (inline)
//     const files = req.files || [];
//     for (const f of files) {
//       const fileId = uuidv4();
//       const name = f.originalname;
//       const lower = name.toLowerCase();
//       let text = '';

//       if (lower.endsWith('.csv')) {
//         const rows = parseCSVBuffer(f.buffer);
//         text = rows.map(r => JSON.stringify(r)).join('\n');
//       } else if (lower.endsWith('.json') || lower.endsWith('.jsonl')) {
//         const js = parseJSONLBuffer(f.buffer);
//         text = JSON.stringify(js);
//       } else {
//         text = f.buffer.toString('utf8');
//       }

//       await ingestFileToEmbeddings({ fileId, filename: name, textContent: text });
//     }

//     // 2) Get user question
//     const user_question = (req.body.user_question || '(no question)').toString();

//     // 3) Run agentic RAG loop
//     const result = await runAgenticRag(user_question);

//     // 4) Return final answer + tool trace (for debugging / UI)
//     return res.json({
//       answer: result.answer,
//       tool_trace: result.toolTrace
//     });

//   } catch (err) {
//     console.error('Chat (agentic) error', err);
//     return res.status(500).json({ error: 'Chat failed' });
//   }
// });

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log('Backend listening on', PORT));




// converted_app/backend/index.js
const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { OpenAI } = require('openai');
const { v4: uuidv4 } = require('uuid');
const _ = require('lodash');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

const upload = multer({ limits: { fileSize: 50 * 1024 * 1024 } }); // 50MB limit

const OPENAI_KEY = process.env.OPENAI_API_KEY;
if (!OPENAI_KEY) {
  console.warn('WARNING: OPENAI_API_KEY not set. Set it in environment before starting.');
}
const client = new OpenAI({ apiKey: OPENAI_KEY });

// ----------------- Persistence for embeddings -----------------
const DATA_DIR = path.join(__dirname, 'data');
const EMB_FILE = path.join(DATA_DIR, 'embeddings.json');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

// ----------------- Agentic tools definition -----------------
const agentTools = [
  {
    type: "function",
    function: {
      name: "retrieve_docs",
      description: "Retrieve the most relevant document chunks from uploaded files based on a natural language query.",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "A natural language search query or sub-question to search for in the documents."
          },
          top_k: {
            type: "integer",
            description: "How many chunks to retrieve (between 1 and 10).",
            default: 4
          }
        },
        required: ["query"]
      }
    }
  }
];

// ----------------- Embedding store helpers -----------------
function loadEmbeddings() {
  try {
    if (!fs.existsSync(EMB_FILE)) return [];
    const raw = fs.readFileSync(EMB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load embeddings:', e);
    return [];
  }
}
function saveEmbeddings(store) {
  fs.writeFileSync(EMB_FILE, JSON.stringify(store, null, 2), 'utf8');
}

// ----------------- Math helpers (cosine similarity) -----------------
function dot(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
function norm(a) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * a[i];
  return Math.sqrt(s);
}
function cosineSim(a, b) {
  return dot(a, b) / (norm(a) * norm(b) + 1e-10);
}

// ----------------- Chunking & embeddings helpers -----------------
function chunkText(text, chunkSize = 1200, overlap = 200) {
  if (!text) return [];
  const out = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + chunkSize, text.length);
    const chunk = text.slice(start, end).trim();
    if (chunk) out.push(chunk);
    start += chunkSize - overlap;
  }
  return out;
}

async function createEmbeddingsForChunks(chunks) {
  const embeddings = [];
  for (let i = 0; i < chunks.length; i += 10) {
    const batch = chunks.slice(i, i + 10);
    const resp = await client.embeddings.create({
      model: 'text-embedding-3-large',
      input: batch
    });
    for (let j = 0; j < resp.data.length; j++) {
      embeddings.push(resp.data[j].embedding);
    }
  }
  return embeddings;
}

async function ingestFileToEmbeddings({ fileId, filename, textContent }) {
  const store = loadEmbeddings();
  if (store.some(s => s.fileId === fileId)) {
    console.log('File already ingested:', filename);
    return;
  }
  const chunks = chunkText(textContent, 1200, 200);
  if (chunks.length === 0) return;

  const embeddings = await createEmbeddingsForChunks(chunks);
  for (let i = 0; i < chunks.length; i++) {
    store.push({
      id: uuidv4(),
      fileId,
      filename,
      chunkIndex: i,
      chunk: chunks[i],
      embedding: embeddings[i],
      createdAt: new Date().toISOString()
    });
  }
  saveEmbeddings(store);
  console.log(`Ingested ${chunks.length} chunks from ${filename}`);
}

// retrieve top-K relevant chunks for a query
async function retrieveRelevantChunks(query, topK = 3) {
  if (!query || query.trim().length === 0) return [];
  const qEmbResp = await client.embeddings.create({
    model: 'text-embedding-3-large',
    input: query
  });
  const qEmb = qEmbResp.data[0].embedding;
  const store = loadEmbeddings();
  if (store.length === 0) return [];
  const scored = store.map(item => ({
    item,
    score: cosineSim(qEmb, item.embedding)
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map(s => ({
    chunk: s.item.chunk,
    filename: s.item.filename,
    score: s.score,
    chunkIndex: s.item.chunkIndex
  }));
}

// ----------------- Tool execution -----------------
async function executeToolCall(toolCall) {
  const toolName = toolCall.function.name;
  let args = {};
  try {
    args = JSON.parse(toolCall.function.arguments || "{}");
  } catch (e) {
    console.error("Failed to parse tool arguments:", e);
  }

  if (toolName === "retrieve_docs") {
    const query = args.query || "";
    const topK = Math.min(Math.max(args.top_k || 4, 1), 10);
    const chunks = await retrieveRelevantChunks(query, topK);

    const payload = {
      queryUsed: query,
      topK,
      results: chunks
    };

    console.log('[Agent Tool] retrieve_docs called with:', query, '→ results:', chunks.length);
    return JSON.stringify(payload);
  }

  console.warn('[Agent Tool] Unknown tool:', toolName);
  return JSON.stringify({ error: `Unknown tool: ${toolName}` });
}

// ----------------- Existing parsing helpers -----------------
function parseCSVBuffer(buf){
  try {
    const s = buf.toString('utf8');
    const records = parse(s, { columns: true, skip_empty_lines: true });
    return records;
  } catch(e){
    return [];
  }
}
function parseJSONLBuffer(buf){
  try {
    const s = buf.toString('utf8').trim();
    if(!s) return [];
    if(s.startsWith('[')){
      return JSON.parse(s);
    }
    const lines = s.split('\n').map(l=>l.trim()).filter(Boolean);
    const out = [];
    for(const l of lines){
      try { out.push(JSON.parse(l)); } catch(e){ continue; }
    }
    return out;
  } catch(e){
    return [];
  }
}
function mapByFilename(name){
  const lname = name.toLowerCase();
  if(lname.includes('sales')) return 'sales';
  if(lname.includes('service')) return 'service';
  if(lname.includes('telemetry') || lname.includes('tele')) return 'telemetry';
  if(lname.includes('app_event') || lname.includes('app-events') || lname.includes('appevents')) return 'app_events';
  if(lname.includes('nlu')) return 'nlu';
  if(lname.includes('dialog')) return 'dialogs';
  if(lname.endsWith('.csv')) return 'sales';
  return null;
}

// ----------------- Agentic RAG loop -----------------
async function runAgenticRag(userQuestion) {
  const systemPrompt = `
You are a Senior Automotive AI Agent.

You can:
- Think step-by-step.
- Use the tool "retrieve_docs" to search in uploaded documents when needed.
- Call the tool multiple times with different sub-queries if helpful.
- Combine retrieved evidence with your own automotive domain knowledge.

Rules:
- On the FIRST step, you MUST call "retrieve_docs" at least once, using either the full user question or a refined search query.
- After that, you may call the tool again if you need more evidence, or stop and answer.

Your goals:
- Answer as a senior automotive engineer.
- If you use tools, explicitly reason about the results.
- When you are satisfied, respond with a final answer for the user.

Format your final answer as:
Summary:
- ...

Key Points:
- ...

Recommended Actions:
- ...
`;

  const messages = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userQuestion }
  ];

  const toolTrace = [];
  const MAX_STEPS = 6;

  for (let step = 0; step < MAX_STEPS; step++) {
    // Force a tool call on the first step; then let the model decide
    const toolChoice = step === 0
      ? { type: "function", function: { name: "retrieve_docs" } }
      : "auto";

    console.log(`[Agent] Step ${step} → calling model (tool_choice=${JSON.stringify(toolChoice)})`);

    const response = await client.chat.completions.create({
      model: "gpt-4o",
      messages,
      tools: agentTools,
      tool_choice: toolChoice,
      temperature: 0.2,
      max_tokens: 900
    });

    const message = response.choices[0].message;

    if (message.tool_calls && message.tool_calls.length > 0) {
      console.log(`[Agent] Step ${step} → model requested ${message.tool_calls.length} tool call(s)`);

      for (const toolCall of message.tool_calls) {
        toolTrace.push({
          step,
          tool: toolCall.function.name,
          rawArgs: toolCall.function.arguments
        });

        const toolResult = await executeToolCall(toolCall);
        toolTrace[toolTrace.length - 1].result = toolResult;

        messages.push({
          role: "assistant",
          tool_calls: [toolCall]
        });
        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          name: toolCall.function.name,
          content: toolResult
        });
      }
      continue; // let the model think again with tool results
    }

    if (message.content) {
      console.log('[Agent] Final answer produced.');
      return {
        answer: message.content,
        toolTrace
      };
    }

    break;
  }

  console.warn('[Agent] Exited without clear final answer.');
  return {
    answer: "I'm sorry, I couldn't complete the reasoning steps in time.",
    toolTrace
  };
}

// ----------------- API: ingest uploaded files and create embeddings -----------------
app.post('/api/upload', upload.array('files'), async (req, res) => {
  try {
    const files = req.files || [];
    const ingested = [];
    for (const f of files) {
      const name = f.originalname;
      const fileId = uuidv4();
      const lower = name.toLowerCase();

      let text = '';
      if (lower.endsWith('.csv')) {
        const rows = parseCSVBuffer(f.buffer);
        text = rows.map(r => JSON.stringify(r)).join('\n');
      } else if (lower.endsWith('.json') || lower.endsWith('.jsonl')) {
        const js = parseJSONLBuffer(f.buffer);
        text = JSON.stringify(js);
      } else {
        text = f.buffer.toString('utf8');
      }

      await ingestFileToEmbeddings({ fileId, filename: name, textContent: text });
      ingested.push({ fileId, filename: name });
    }
    return res.json({ ok: true, ingested });
  } catch (err) {
    console.error('Upload+ingest error', err);
    return res.status(500).json({ error: 'Upload/ingest failed' });
  }
});

// ----------------- Convenience endpoint: ingest a local file path (for testing) -----------------
// Example: POST { "path": "/mnt/data/app4.py" }
app.post('/api/ingest-local', async (req, res) => {
  try {
    const p = req.body.path;
    if (!p || typeof p !== 'string') return res.status(400).json({ error: 'path required in JSON body' });
    if (!fs.existsSync(p)) return res.status(400).json({ error: 'file not found at path' });

    const text = fs.readFileSync(p, 'utf8');
    const fileId = uuidv4();
    const filename = path.basename(p);
    await ingestFileToEmbeddings({ fileId, filename, textContent: text });
    return res.json({ ok: true, fileId, filename });
  } catch (err) {
    console.error('ingest-local error', err);
    return res.status(500).json({ error: 'ingest-local failed' });
  }
});

// ----------------- Main chat endpoint (agentic RAG) -----------------
app.post('/api/chat', upload.array('files'), async (req, res) => {
  try {
    const files = req.files || [];
    for (const f of files) {
      const fileId = uuidv4();
      const name = f.originalname;
      const lower = name.toLowerCase();
      let text = '';

      if (lower.endsWith('.csv')) {
        const rows = parseCSVBuffer(f.buffer);
        text = rows.map(r => JSON.stringify(r)).join('\n');
      } else if (lower.endsWith('.json') || lower.endsWith('.jsonl')) {
        const js = parseJSONLBuffer(f.buffer);
        text = JSON.stringify(js);
      } else {
        text = f.buffer.toString('utf8');
      }

      await ingestFileToEmbeddings({ fileId, filename: name, textContent: text });
    }

    const user_question = (req.body.user_question || '(no question)').toString();
    console.log('[Chat] Received question:', user_question);

    const result = await runAgenticRag(user_question);

    return res.json({
      answer: result.answer,
      tool_trace: result.toolTrace
    });

  } catch (err) {
    console.error('Chat (agentic) error', err);
    return res.status(500).json({ error: 'Chat failed' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Backend listening on', PORT));
