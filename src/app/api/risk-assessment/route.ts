import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "mock-api-key");

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json();

    if (!text || !text.trim()) {
      return NextResponse.json({ error: "No document content provided for assessment" }, { status: 400 });
    }

    const systemPrompt = `
      You are a senior compliance officer and risk assessor under Indian law. Analyze the contract text below and perform a rigorous risk assessment.
      
      Generate a JSON response matching this structure EXACTLY:
      {
        "riskScore": 0-100 (where 100 is extremely high risk),
        "complianceScore": 0-100 (where 100 is fully compliant with Indian regulations),
        "detectedClauses": [
          {
            "type": "non-compete" | "indemnity" | "termination" | "confidentiality" | "liability" | "other",
            "title": "Name of the clause in contract",
            "content": "Brief snippet or description of the clause",
            "riskLevel": "high" | "medium" | "low",
            "recommendation": "Legal recommendation to improve or negotiate this clause."
          }
        ],
        "checklist": [
          {
            "name": "Standard check name (e.g., GST Registration clause, Labour compliance, Arbitration, DPDP compliance)",
            "status": "passed" | "warning" | "failed",
            "details": "Explanation of the verification result under Indian laws."
          }
        ]
      }
      
      Do not include markdown wrappers (like \`\`\`json). Return only the raw JSON.
      
      Contract text:
      ${text.substring(0, 20000)}
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const parsedData = JSON.parse(result.response.text());
    return NextResponse.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("API Risk assessment error:", error);

    // Fallback Mock Data for demo mode
    if (process.env.GEMINI_API_KEY === "mock_gemini_api_key_to_be_replaced_by_user" || !process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        success: true,
        isDemo: true,
        data: {
          riskScore: 68,
          complianceScore: 78,
          detectedClauses: [
            {
              type: "non-compete",
              title: "Article 4.1: Restrictive Covenant",
              content: "Employee shall not engage in any competitive business in India for 24 months post termination.",
              riskLevel: "high",
              recommendation: "Under Indian Contract Act Section 27, post-employment non-compete agreements are generally void as restraint of trade. Request removal or scope limitation to protect against litigation."
            },
            {
              type: "termination",
              title: "Article 9: Termination at Will",
              content: "Company can terminate immediately without cause. Employee must give 90 days notice.",
              riskLevel: "medium",
              recommendation: "Negotiate for reciprocal termination notice periods (e.g., 30 or 60 days for both parties)."
            },
            {
              type: "confidentiality",
              title: "Article 6: Proprietary Rights",
              content: "Receiving party must maintain strict confidentiality of materials for 5 years.",
              riskLevel: "low",
              recommendation: "Ensure exceptions are clearly listed: public domain, prior knowledge, or legally compelled disclosure."
            }
          ],
          checklist: [
            {
              name: "Validity of Restraints (Section 27 Contract Act)",
              status: "failed",
              details: "The 24-month post-employment non-compete clause is legally unenforceable in India."
            },
            {
              name: "Dispute Resolution & Indian Arbitration Clause",
              status: "passed",
              details: "Includes a valid arbitration clause referring disputes to arbitration under the Arbitration & Conciliation Act 1996."
            },
            {
              name: "Stamp Duty & Execution compliance",
              status: "warning",
              details: "Requires execution on appropriate non-judicial stamp paper corresponding to the state of execution."
            }
          ]
        }
      });
    }

    return NextResponse.json({ error: error.message || "Failed to assess risk" }, { status: 500 });
  }
}
