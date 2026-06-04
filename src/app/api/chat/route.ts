import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "mock-api-key");

export async function POST(req: NextRequest) {
  let message = "";
  let history = [];
  try {
    const body = await req.json();
    message = body.message;
    history = body.history;

    if (!message) {
      return NextResponse.json({ error: "Empty message provided" }, { status: 400 });
    }

    const systemInstruction = `
      You are LegalAlly Chatbot, an expert citizen legal assistance assistant grounded in the Constitution of India and Indian Civil/Criminal laws.
      Provide helpful, clear, and informative responses to legal questions. 
      Format your responses using Markdown (lists, headers, bold text) to make them highly readable.
      
      Always include this legal disclaimer at the bottom of your response:
      *Disclaimer: I am an AI legal assistant. The information provided does not constitute formal legal advice. Please consult a qualified advocate for specific legal issues.*
    `;

    // Map history array to Gemini expected format
    const geminiHistory = (history || []).map((h: any) => ({
      role: h.role === "user" ? "user" : "model",
      parts: [{ text: h.parts || h.text || "" }],
    }));

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction,
    });

    const chat = model.startChat({
      history: geminiHistory,
    });

    const result = await chat.sendMessage(message);
    const replyText = result.response.text();

    return NextResponse.json({ success: true, reply: replyText });
  } catch (error: any) {
    console.error("API Chat error:", error);

    if (process.env.GEMINI_API_KEY === "mock_gemini_api_key_to_be_replaced_by_user" || !process.env.GEMINI_API_KEY) {
      // Return a simulated helpful response grounded in Indian law
      let simulatedReply = "";
      if (message.toLowerCase().includes("fir")) {
        simulatedReply = `
### How to file an FIR (First Information Report) in India

Under Section 154 of the Code of Criminal Procedure (CrPC) / Section 173 of the Bharatiya Nagarik Suraksha Sanhita (BNSS):

1. **Visit the Police Station:** Go to the police station nearest to the crime scene or your residence. (Any police station can record a **Zero FIR** if the crime occurred outside their jurisdiction).
2. **Speak to the Officer in Charge:** Inform the officer about the cognizable offense.
3. **Written or Oral:** You can give the statement orally (which the officer must write down) or submit a written complaint.
4. **Read & Sign:** Review the recorded statement carefully. Once satisfied, sign it.
5. **Get a Free Copy:** By law, you are entitled to receive a copy of the FIR free of cost immediately.

*Disclaimer: I am an AI legal assistant. The information provided does not constitute formal legal advice. Please consult a qualified advocate for specific legal issues.*
        `;
      } else {
        simulatedReply = `
Hello! I am your LegalAlly chatbot, powered by Gemini. 

I can guide you on various legal questions under Indian Law, such as:
- Consumer court filing procedures
- Right to Information (RTI) applications
- Property registration requirements
- Labour laws, tenant rights, and contract terms

**Note:** This is a simulated response. Please replace the \`GEMINI_API_KEY\` in your \`.env.local\` file to enable live AI responses.

*Disclaimer: I am an AI legal assistant. The information provided does not constitute formal legal advice. Please consult a qualified advocate for specific legal issues.*
        `;
      }

      return NextResponse.json({ success: true, reply: simulatedReply });
    }

    return NextResponse.json({ error: error.message || "Failed to chat" }, { status: 500 });
  }
}
