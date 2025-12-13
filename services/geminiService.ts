import { GoogleGenAI, Type, Modality } from "@google/genai";
import { GradingResult, TestContent } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

// Helper to strip Markdown formatting from JSON responses
const cleanJSON = (text: string) => {
  if (!text) return "";
  return text.replace(/```json\n?|\n?```/g, "").replace(/```/g, "").trim();
};

export const generateTestContent = async (topic: string): Promise<TestContent> => {
  if (!ai) {
    return getPlaceholderContent(topic);
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate a short English mock test content based on the topic: "${topic}".
      Include:
      1. A short reading passage (approx 150 words).
      2. One open-ended reading comprehension question.
      3. A short script for a listening section (approx 100 words, dialogue or monologue).
      4. One open-ended listening comprehension question based on the script.
      5. A writing task prompt (IELTS Task 2 style).
      6. A speaking task prompt (a simple question for an interview).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            readingPassage: { type: Type.STRING },
            readingQuestion: { type: Type.STRING },
            listeningScript: { type: Type.STRING },
            listeningQuestion: { type: Type.STRING },
            writingPrompt: { type: Type.STRING },
            speakingPrompt: { type: Type.STRING },
          },
          required: ["readingPassage", "readingQuestion", "listeningScript", "listeningQuestion", "writingPrompt", "speakingPrompt"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    let content: TestContent;
    try {
        content = JSON.parse(cleanJSON(text)) as TestContent;
    } catch (parseError) {
        console.error("JSON Parse Error:", parseError, text);
        return getPlaceholderContent(topic);
    }

    // Generate Audio for Listening Script
    if (content.listeningScript) {
      try {
        const audioBase64 = await generateSpeech(content.listeningScript);
        content.listeningAudioBase64 = audioBase64;
      } catch (e) {
        console.error("Failed to generate audio", e);
      }
    }

    return content;

  } catch (error) {
    console.error("Error generating test:", error);
    return getPlaceholderContent(topic);
  }
};

const generateSpeech = async (text: string): Promise<string> => {
  if (!ai) return "";
  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: 'Kore' }, // 'Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr'
              },
          },
        },
      });
      
      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      return base64Audio || "";
  } catch (e) {
      console.error("TTS Error", e);
      return "";
  }
}

export const gradeTest = async (
    submission: { 
        readingAnswer: string, 
        writingAnswer: string, 
        listeningAnswer: string,
        speakingAnswer?: string,
        readingQuestion: string, 
        writingPrompt: string,
        listeningQuestion: string,
        speakingPrompt?: string
    },
    studentEmail: string,
    testId: string
): Promise<GradingResult> => {
  // Demo Mode: Return simulated results if no API Key is present
  if (!ai) {
    return {
      testId,
      studentEmail,
      readingScore: 7.5,
      writingScore: 6.0,
      listeningScore: 8.0,
      speakingScore: 7.0,
      overallBand: 7.0,
      feedback: "AI Feedback: This is a sample feedback from the AI grading system based on your performance.",
      readingFeedback: "Good comprehension of the main ideas, but missed some subtle details in the inference question.",
      listeningFeedback: "Excellent ability to track the conversation. Correctly identified the speakers' attitudes.",
      writingFeedback: "Strong argument structure. Vocabulary is varied. Watch out for minor punctuation errors.",
      speakingFeedback: "Clear pronunciation and good fluency. Try to expand your answers with more examples.",
      completedAt: new Date().toISOString()
    };
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Act as an expert English language examiner (similar to IELTS/TOEFL standards). Grade the following test submission strictly but fairly on a 0.0 to 9.0 scale.

      ### 1. Reading Assessment
      *Question*: "${submission.readingQuestion}"
      *Student Answer*: "${submission.readingAnswer}"
      *Criteria*: Evaluate comprehension, accuracy of details, and ability to infer meaning directly from the context.

      ### 2. Listening Assessment
      *Question*: "${submission.listeningQuestion}"
      *Student Answer*: "${submission.listeningAnswer}"
      *Criteria*: Evaluate how accurately the student captured key information and specific details from the implied audio context.

      ### 3. Writing Assessment
      *Prompt*: "${submission.writingPrompt}"
      *Student Essay*: "${submission.writingAnswer}"
      *Criteria*:
        - Task Response: Did they fully address the prompt?
        - Coherence & Cohesion: Is the essay logically organized into clear paragraphs? Is there a clear progression of ideas? Are linking words used effectively?
        - Lexical Resource: Is the vocabulary varied, precise, and appropriate for the context? Does it show an ability to paraphrase and avoid repetition?
        - Grammatical Range & Accuracy: Are sentences complex and error-free?

      ### 4. Speaking Assessment
      *Prompt*: "${submission.speakingPrompt || "N/A"}"
      *Student Transcript*: "${submission.speakingAnswer || "No answer provided"}"
      *Criteria*: Evaluate fluency, coherence, vocabulary usage, and grammatical structure based on the transcript provided.

      ### Output Instructions
      - Provide a numerical score (0.0 - 9.0) for each section.
      - Calculate the 'overallBand' as the average of the four scores, rounded to the nearest 0.5.
      - 'feedback': A professional summary of the student's overall performance.
      - 'readingFeedback', 'listeningFeedback', 'writingFeedback', 'speakingFeedback': Provide specific, actionable, and constructive feedback for each section individually, highlighting strengths and areas for improvement.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            readingScore: { type: Type.NUMBER },
            writingScore: { type: Type.NUMBER },
            listeningScore: { type: Type.NUMBER },
            speakingScore: { type: Type.NUMBER },
            overallBand: { type: Type.NUMBER },
            feedback: { type: Type.STRING },
            readingFeedback: { type: Type.STRING },
            listeningFeedback: { type: Type.STRING },
            writingFeedback: { type: Type.STRING },
            speakingFeedback: { type: Type.STRING }
          },
          required: ["readingScore", "writingScore", "listeningScore", "speakingScore", "overallBand", "feedback", "readingFeedback", "listeningFeedback", "writingFeedback", "speakingFeedback"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No grading response");
    
    let result;
    try {
        result = JSON.parse(cleanJSON(text));
    } catch (parseError) {
        console.error("JSON Parse Error on Grade:", parseError, text);
        // Fallback result structure to prevent crash
        result = {
            readingScore: 0, writingScore: 0, listeningScore: 0, speakingScore: 0, overallBand: 0,
            feedback: "Error parsing AI response. Please try again.",
            readingFeedback: "", listeningFeedback: "", writingFeedback: "", speakingFeedback: ""
        };
    }
    
    return {
        ...result,
        testId,
        studentEmail,
        completedAt: new Date().toISOString()
    };

  } catch (error) {
    console.error("Grading error:", error);
    return {
      testId,
      studentEmail,
      readingScore: 0,
      writingScore: 0,
      listeningScore: 0,
      speakingScore: 0,
      overallBand: 0,
      feedback: "Error during grading API call.",
      completedAt: new Date().toISOString()
    };
  }
};

const getPlaceholderContent = (topic: string): TestContent => ({
  readingPassage: "This is a placeholder passage about " + topic + ". The Gemini API key is missing or failed.",
  readingQuestion: "What is the main topic?",
  writingPrompt: "Write an essay about " + topic,
  listeningScript: "This is a placeholder audio script. Imagine someone speaking about " + topic + ".",
  listeningQuestion: "What did the speaker say?",
  listeningAudioBase64: "", // No audio in fallback
  speakingPrompt: "Describe a time you learned something new about " + topic
});