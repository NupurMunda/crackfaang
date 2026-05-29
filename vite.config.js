import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import 'dotenv/config';

// Buffer reader for JSON body
function getRequestBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', err => reject(err));
  });
}

let aiClient = null;

function getGeminiClient() {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY environment variable is required. Please set it in Settings > Secrets.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

const geminiResumeParserPlugin = () => ({
  name: 'gemini-resume-parser',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url === '/api/parse-resume' && req.method === 'POST') {
        try {
          const body = await getRequestBody(req);
          const { base64Data, mediaType } = body;

          if (!base64Data || !mediaType) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing base64Data or mediaType' }));
            return;
          }

          const ai = getGeminiClient();

          const systemPrompt = `You are a resume parser for a FAANG Software Engineer roadmap tool. Extract structured data and return ONLY valid JSON matching the schema.

Rules:
- college: full college/university name
- cgpa: numeric GPA/CGPA out of 10 (if 4.0 scale, multiply by 2.5)
- leetcode: number of LeetCode problems solved if mentioned, else ""
- internships: count of internships (number only, e.g. "0" or "1" or "2" based on mentioned internships)
- paper: "yes" if research paper published, else "no"
- achievements: comma-separated notable achievements (hackathons, ranks, awards)
- company: current company name if working, else ""
- yoe: years of total work experience as number, else ""
- pastCompanies: previous employers comma-separated, else ""`;

          const contentPart = {
            inlineData: {
              mimeType: mediaType,
              data: base64Data,
            },
          };

          const textPromptPart = {
            text: "Parse this resume and return the extracted JSON structure matching the schema.",
          };

          const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: [contentPart, textPromptPart],
            config: {
              systemInstruction: systemPrompt,
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  college: { type: Type.STRING },
                  cgpa: { type: Type.STRING },
                  leetcode: { type: Type.STRING },
                  internships: { type: Type.STRING },
                  paper: { type: Type.STRING },
                  achievements: { type: Type.STRING },
                  company: { type: Type.STRING },
                  yoe: { type: Type.STRING },
                  pastCompanies: { type: Type.STRING },
                },
                required: [
                  "college", "cgpa", "leetcode", "internships", "paper",
                  "achievements", "company", "yoe", "pastCompanies"
                ],
              },
            },
          });

          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(response.text);
        } catch (error) {
          console.error('Error in gemini-resume-parser middleware:', error);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: error.message || 'Internal Server Error' }));
        }
      } else {
        next();
      }
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), geminiResumeParserPlugin()],
  server: {
    port: 3000,
    host: '0.0.0.0',
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
