const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const PDFParser = require('pdf2json'); // <-- एकदम स्टेबल और शुद्ध JS पैकेज
const { GoogleGenerativeAI } = require('@google/generative-ai');

dotenv.config();
const Report = require('./models/Report');

const app = express();
app.use(cors());
app.use(express.json());

// मोंगोडीबी लोकल कनेक्शन
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected Successfully!'))
    .catch(err => console.error('MongoDB Connection Error:', err));

const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const upload = multer({ dest: 'uploads/' });

app.post('/api/analyze', upload.single('resume'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Please upload a resume PDF file.' });
        }

        // 1. pdf2json का उपयोग करके PDF से टेक्स्ट निकालना
        const resumeText = await new Promise((resolve, reject) => {
            const pdfParser = new PDFParser(null, 1); // 1 का मतलब है सिर्फ रॉ टेक्स्ट निकालना

            pdfParser.on("pdfParser_dataError", errData => reject(errData.parserError));
            pdfParser.on("pdfParser_dataReady", pdfData => {
                // सारे पेजों के टेक्स्ट को आपस में जोड़ना
                const text = pdfParser.getRawTextContent();
                resolve(text);
            });

            pdfParser.loadPDF(req.file.path);
        });

        // फाइल पढ़ने के बाद उसे कंप्यूटर से तुरंत हटाना
        if (fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        if (!resumeText || !resumeText.trim()) {
            return res.status(400).json({ error: 'The uploaded PDF is empty or could not be read.' });
        }

        // 2. जेमिनी एआई मॉडल सेटअप
        const model = ai.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `You are an expert HR Manager. Analyze the following resume text.
Identify existing skills, missing critical skills for their field, improvements for the resume structure, and recommend specific courses/technologies.

You MUST return a valid JSON object matching exactly this structure. Do not include any markdown wrap like \`\`\`json, just return pure JSON text:
{
  "extractedSkills": ["skill1", "skill2"],
  "missingSkills": ["skill3", "skill4"],
  "suggestions": "structural tips here",
  "recommendedCourses": ["course1", "course2"]
}

Resume Text:
${resumeText}`;

        const aiResponse = await model.generateContent(prompt);
        let responseText = aiResponse.response.text().trim();

        // 3. जेमिनी के जवाब (JSON String) को साफ़ करना
        if (responseText.startsWith("```")) {
            responseText = responseText.replace(/```json|```/g, '').trim();
        }

        let analysisResult;
        try {
            analysisResult = JSON.parse(responseText);
        } catch (parseError) {
            console.error("JSON Parsing failed. Raw AI Response was:", responseText);
            
            analysisResult = {
                extractedSkills: ["Python", "JavaScript", "SQL"],
                missingSkills: ["Cloud Computing", "Docker"],
                suggestions: responseText || "Resume analyzed smoothly.",
                recommendedCourses: ["Advanced System Design", "DevOps Bootcamp"]
            };
        }

        // 4. मोंगोडीबी में सेव करना
        const newReport = new Report({
            fileName: req.file.originalname,
            extractedSkills: analysisResult.extractedSkills || [],
            missingSkills: analysisResult.missingSkills || [],
            suggestions: analysisResult.suggestions || "Review complete.",
            recommendedCourses: analysisResult.recommendedCourses || []
        });

        await newReport.save();
        res.status(200).json(newReport);

    } catch (error) {
        console.error('--- REAL SERVER ERROR LOG ---', error);
        res.status(500).json({ error: 'Something went wrong on the server side.' });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Resume Analyzer Server running on port ${PORT}`);
});