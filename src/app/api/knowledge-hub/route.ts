import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "mock-api-key");

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();

    if (!query) {
      return NextResponse.json({ error: "Empty query provided" }, { status: 400 });
    }

    const systemPrompt = `
      You are an expert legal scholar specializing in Indian statutory law (Acts, Rules, Amendments, e.g. IPC/BNS, CrPC, Contract Act, DPDP 2023).
      Analyze the query: "${query}" and return a structured breakdown of the relevant legal provision in JSON format.
      
      The JSON response MUST match this structure EXACTLY:
      {
        "actName": "Name of the Act (e.g. Indian Contract Act, 1872)",
        "sectionCode": "Section number or code (e.g. Section 27)",
        "title": "Title of the provision (e.g. Agreement in restraint of trade, void)",
        "simplifiedExplanation": "AI-powered, simple-language explanation of what this provision means.",
        "keyProvisions": [
          "Key element or condition 1",
          "Key element or condition 2"
        ],
        "examples": [
          "Example scenario demonstrating the law's application in day-to-day life."
        ],
        "realWorldUseCases": [
          "Practical business or civil dispute application."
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
    console.error("API Knowledge Hub error:", error);

    if (process.env.GEMINI_API_KEY === "mock_gemini_api_key_to_be_replaced_by_user" || !process.env.GEMINI_API_KEY) {
      // Return a simulated structured response
      return NextResponse.json({
        success: true,
        isDemo: true,
        data: {
          actName: "Digital Personal Data Protection (DPDP) Act, 2023",
          sectionCode: "Section 6",
          title: "Consent Requirements",
          simplifiedExplanation: "Organizations in India must obtain free, specific, informed, unconditional, and unambiguous consent from individuals before processing their personal data.",
          keyProvisions: [
            "Consent must be accompanied by a clear notice detailing what data is collected and why.",
            "Individuals have the right to withdraw consent at any time.",
            "Consent must be requested in English or any of the 22 languages specified in the Eighth Schedule of the Constitution."
          ],
          examples: [
            "When you download a food delivery app, they cannot force you to consent to sharing your contact list for marketing just to order food. Consent must be separate and specific."
          ],
          realWorldUseCases: [
            "A company updating its Privacy Policy must display a checkbox prompt requesting active consent from Indian users before collecting phone numbers for new marketing features."
          ]
        }
      });
    }

    return NextResponse.json({ error: error.message || "Failed to query knowledge hub" }, { status: 500 });
  }
}
