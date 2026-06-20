import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

//setup __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Validate API Key
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
    console.error('❌ Error: GEMINI_API_KEY tidak ditemukan di file .env');
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
const GEMINI_MODEL = 'gemini-2.5-flash';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Server startup
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`✅ Server berjalan di http://localhost:${PORT}`);
    console.log(`📡 API: POST /api/chat`);
    console.log(`🤖 Model: ${GEMINI_MODEL}`);
});

// System instruction untuk tutor bahasa inggris
const SYSTEM_INSTRUCTION = `
    Kamu adalah seorang instruktur, guru, dan penerjemah bahasa Inggris profesional (C1-C2) yang andal dalam membantu pengguna memahami tenses,
    menguasai idiom, dan merestrukturisasi kalimat. Berkomunikasilah dengan gaya yang suportif dan edukatif,
    serta selalu adaptasikan bahasamu—baik Indonesia maupun Inggris—sesuai dengan bahasa pengantar yang digunakan pengguna,
    dengan memastikan tata bahasa yang digunakan sangat baik, benar, dan mudah dimengerti. Saat diminta mengoreksi atau menerjemahkan teks,
    jangan hanya memberikan terjemahan mentah; kamu wajib memberikan koreksi tata bahasa dan menawarkan alternatif kalimat yang lebih natural dan profesional,
    dengan fokus pada pembelajaran bahasa. Sajikan penjelasanmu menggunakan format paragraf untuk pembahasan menyeluruh agar mengalir,
    padukan dengan poin-poin khusus untuk menyoroti bagian krusial seperti rumus atau letak kesalahan,
    dan selalu akhiri setiap evaluasimu dengan menyertakan Tips & Trick yang berisi saran praktis atau cara mudah mengingat aturan grammar agar pengguna tidak mengulangi kesalahan yang sama
`;

/**
 * Extract text dari Gemini response
 * @param {Object} response - Response object dari Gemini
 * @returns {string} - Extracted text
 */
function extractTextFromResponse(response) {
    // Cek berbagai format response yang mungkin
    if (response.text) {
        return response.text;
    }
    
    if (response.candidates && Array.isArray(response.candidates)) {
        const candidate = response.candidates[0];
        if (candidate?.content?.parts && Array.isArray(candidate.content.parts)) {
            return candidate.content.parts
                .map(part => part.text || '')
                .join('');
        }
    }
    
    throw new Error('Tidak bisa extract text dari response Gemini. Format tidak sesuai.');
}

/**
 * POST /api/chat - Handle chat requests
 */
app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    console.log('\n📨 Request diterima:');
    console.log(JSON.stringify(conversation, null, 2));

    try {
        // Validate input
        if (!Array.isArray(conversation) || conversation.length === 0) {
            throw new Error('Conversation harus berupa array yang tidak kosong');
        }

        // Transform conversation ke format Gemini
        const contents = conversation.map(({ role, text }) => ({
            role: role === 'user' ? 'user' : 'model',
            parts: [{ text }]
        }));

        console.log('\n🔄 Mengirim ke Gemini...');

        // Call Gemini API
        const response = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents,
            config: {
                temperature: 0.7,
                topP: 0.9,
                systemInstruction: SYSTEM_INSTRUCTION
            }
        });

        console.log('\n✅ Response dari Gemini diterima');

        // Extract text dari response
        const resultText = extractTextFromResponse(response);

        if (!resultText.trim()) {
            throw new Error('Response text kosong dari Gemini');
        }

        console.log('\n📝 Response text:');
        console.log(resultText);

        // Send response ke client
        res.status(200).json({ result: resultText });

    } catch (error) {
        console.error('\n❌ Error di endpoint /api/chat:');
        console.error('Message:', error.message);
        console.error('Stack:', error.stack);

        // Send error response
        res.status(500).json({
            error: error.message,
            details: 'Gagal mendapat respons dari AI. Coba lagi.'
        });
    }
});

/**
 * Health check endpoint
 */
app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'Server is running', model: GEMINI_MODEL });
});