import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "mock-api-key");

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query) {
      return NextResponse.json({ error: "Empty search query provided" }, { status: 400 });
    }

    const systemPrompt = `
      You are an expert legal researcher specializing in Indian judicial precedents (Supreme Court and High Court judgments).
      Analyze the case query: "${query}" and return a structured case law briefing in JSON format.
      
      The JSON response MUST match this structure EXACTLY:
      {
        "caseTitle": "Full Case Title (e.g. K.S. Puttaswamy & Anr. v. Union of India & Ors.)",
        "citation": "Official Citation (e.g. (2017) 10 SCC 1)",
        "court": "Name of the Court (e.g. Supreme Court of India)",
        "bench": "Names of Judges (e.g. 9-Judge Bench)",
        "judgmentDate": "Date of Judgment (e.g. August 24, 2017)",
        "summary": "Clear, plain-English summary of the dispute, issues raised, and final decision.",
        "keyPrinciples": [
          "Principle 1 (e.g., Right to privacy is a fundamental right under Article 21)",
          "Principle 2"
        ],
        "similarCases": [
          {
            "title": "Title of similar case",
            "relationship": "Why this case is similar or how it relates."
          }
        ]
      }
      
      Return ONLY raw JSON. No markdown backticks.
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    });

    const parsedData = JSON.parse(result.response.text());
    return NextResponse.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("API Case Law error:", error);

    if (process.env.GEMINI_API_KEY === "mock_gemini_api_key_to_be_replaced_by_user" || !process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        success: true,
        isDemo: true,
        data: {
          caseTitle: "Justice K. S. Puttaswamy (Retd.) v. Union of India",
          citation: "(2017) 10 SCC 1",
          court: "Supreme Court of India",
          bench: "9-Judge Constitutional Bench",
          judgmentDate: "August 24, 2017",
          summary: "A landmark judgment in which the Supreme Court unanimously held that the Right to Privacy is a fundamental right protected under Part III of the Constitution of India, primarily as an intrinsic part of the right to life and personal liberty under Article 21.",
          keyPrinciples: [
            "Privacy is an inalienable right inherent in human dignity and is a part of Article 21.",
            "Any state intrusion into privacy must pass a three-fold test: legality, legitimate state aim, and proportionality.",
            "Overruled previous judgments in M.P. Sharma (1954) and Kharak Singh (1962) to the extent that they held privacy was not a fundamental right."
          ],
          similarCases: [
            {
              title: "Navtej Singh Johar v. Union of India (2018)",
              relationship: "Relied on Puttaswamy's privacy doctrine to strike down Section 377 of the IPC, recognizing sexual autonomy as an element of privacy."
            },
            {
              title: "Joseph Shine v. Union of India (2018)",
              relationship: "Used the fundamental right to privacy to strike down Section 497 of the IPC (adultery law), holding that the state cannot police private matrimonial choices."
            }
          ]
        }
      });
    }

    return NextResponse.json({ error: error.message || "Failed to search case law" }, { status: 500 });
  }
}
