import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize Gemini API client
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "mock-api-key");

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const rawText = formData.get("text") as string;

    let textToAnalyze = "";

    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const pdf = require("pdf-parse");
      const pdfData = await pdf(buffer);
      textToAnalyze = pdfData.text;
    } else if (rawText) {
      textToAnalyze = rawText;
    } else {
      return NextResponse.json({ error: "No document file or text provided" }, { status: 400 });
    }

    if (!textToAnalyze.trim()) {
      return NextResponse.json({ error: "Document content is empty" }, { status: 400 });
    }

    // Limit text length to prevent overloading prompt in development
    const textLimit = 30000;
    if (textToAnalyze.length > textLimit) {
      textToAnalyze = textToAnalyze.substring(0, textLimit) + "... [Truncated]";
    }

    // Define the prompt for Gemini 2.5 Flash
    const systemPrompt = `
      You are an expert legal counsel under Indian Jurisprudence. Analyze the following legal document (contract, agreement, or notice) and provide a professional, structured analysis in JSON format.
      
      The JSON response MUST exactly match the following structure:
      {
        "summary": "Plain-English summary of the agreement, its purpose, and parties involved.",
        "riskLevel": "low" | "medium" | "high",
        "riskScore": 0-100 (where 100 is extremely high risk),
        "keyFindings": ["Point 1", "Point 2", "Point 3"],
        "riskyClauses": [
          {
            "clauseName": "Name of the clause or section reference",
            "threatLevel": "high" | "medium" | "low",
            "riskReason": "Why this clause poses a risk or liability to the signer.",
            "alternative": "Safer alternative language or suggestion."
          }
        ],
        "detectedLegalItems": [
          {
            "name": "Name of the Act, Clause type, or IP Right (e.g. Indian Contract Act 1872, Section 27, Copyright Act 1957, Indemnity Clause)",
            "type": "act" | "clause" | "ip",
            "status": "found" | "applicable",
            "description": "Short description of the item and how it applies or why it might apply to the document."
          }
        ],
        "jargon": [
          {
            "term": "Legal term used",
            "definition": "Simplified, beginner-friendly definition.",
            "context": "How it is applied in this specific document."
          }
        ]
      }
      
      Keep the JSON valid. Do not wrap it in markdown code blocks like \`\`\`json. Return only the raw JSON.
      
      Document text:
      ${textToAnalyze}
    `;

    // Instantiate Gemini 2.5 Flash
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: systemPrompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const responseText = result.response.text();
    const parsedData = JSON.parse(responseText);

    return NextResponse.json({
      success: true,
      data: parsedData,
      extractedText: textToAnalyze.substring(0, 1000) // return snippet
    });
  } catch (error: any) {
    console.error("API Analyzer error:", error);
    
    // Detailed fallback mock data if API Key is not configured
    if (process.env.GEMINI_API_KEY === "mock_gemini_api_key_to_be_replaced_by_user" || !process.env.GEMINI_API_KEY) {
      return NextResponse.json({
        success: true,
        isDemo: true,
        data: {
          summary: "This is a demo analysis of your document. To enable live AI analysis, please configure your GEMINI_API_KEY in the .env.local file.",
          riskLevel: "medium",
          riskScore: 65,
          keyFindings: [
            "Includes a standard indemnification clause favoring the draft provider.",
            "Specifies Delhi jurisdiction for judicial disputes under the Arbitration Act.",
            "Contains a 30-day termination notice requirement with no exit fee."
          ],
          riskyClauses: [
            {
              clauseName: "Section 8: Indemnity Obligations",
              threatLevel: "high",
              riskReason: "The clause requires the customer to indemnify the service provider for third-party IP claims without any cap on financial liability.",
              alternative: "Add a liability cap equal to 12 months of service fees and mutual indemnity protection."
            },
            {
              clauseName: "Section 12: Governing Law & Jurisdiction",
              threatLevel: "medium",
              riskReason: "Sole jurisdiction is assigned to Delhi courts, which might be inconvenient if you are located in another state.",
              alternative: "Request neutral jurisdiction or virtual arbitration under the Indian Arbitration and Conciliation Act."
            }
          ],
          detectedLegalItems: [
            {
              name: "Indian Contract Act, 1872",
              type: "act",
              status: "applicable",
              description: "Governs general principles of contract validity, offer, acceptance, and voidability of agreement terms (like restraint of trade under Section 27)."
            },
            {
              name: "Indemnity Clause",
              type: "clause",
              status: "found",
              description: "Requires the client to compensate the service provider for specific types of legal losses incurred during the service term."
            },
            {
              name: "Intellectual Property (IP) Rights Clause",
              type: "ip",
              status: "found",
              description: "Details ownership of software modules, deliverables, and designs created during the duration of this agreement."
            },
            {
              name: "Copyright Act, 1957",
              type: "act",
              status: "applicable",
              description: "May apply to protect ownership rights of literary, artistic, or software works generated as deliverables."
            },
            {
              name: "Arbitration and Conciliation Act, 1996",
              type: "act",
              status: "applicable",
              description: "Applies to govern the resolution of disputes outside of courts if an arbitration clause is executed."
            }
          ],
          jargon: [
            {
              term: "Indemnify",
              definition: "To compensate or secure a party against loss, damage, or legal liability.",
              context: "You agree to pay the provider's legal bills if they get sued because of your usage."
            },
            {
              term: "Arbitration",
              definition: "A private method of resolving legal disputes outside of formal court rooms using an independent arbitrator.",
              context: "Any dispute goes to a private hearing rather than a standard court of law."
            }
          ]
        }
      });
    }

    return NextResponse.json({ error: error.message || "Failed to analyze document" }, { status: 500 });
  }
}
