import { GoogleGenAI, Type } from '@google/genai';

export const handler = async function(event, context) {
  // Only allow POST
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: "Method Not Allowed" })
    };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { base64Data, mediaType } = body;

    if (!base64Data || !mediaType) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: "Missing base64Data or mediaType" })
      };
    }

    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: "GEMINI_API_KEY environment variable is not configured on Netlify." })
      };
    }

    const ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });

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

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: response.text
    };
  } catch (error) {
    console.error("Error in Netlify Function:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error.message || "Internal Server Error" })
    };
  }
};
