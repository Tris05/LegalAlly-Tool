"use client";

import React, { useState } from "react";
import {
  FileEdit,
  ClipboardList,
  CheckCircle,
  Copy,
  Download,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";

const FORM_TYPES = [
  { id: "rent", name: "Rent Agreement Draft" },
  { id: "affidavit", name: "General Affidavit" },
  { id: "rti", name: "RTI Request Application" },
  { id: "consumer", name: "Consumer Court Complaint" },
];

export default function SmartForms() {
  const [activeForm, setActiveForm] = useState(FORM_TYPES[0].id);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<any>({
    // Rent Agreement details
    landlordName: "",
    tenantName: "",
    propertyAddress: "",
    monthlyRent: "",
    durationMonths: "11",
    // Affidavit details
    deponentName: "",
    deponentFather: "",
    deponentAge: "",
    deponentAddress: "",
    declarations: "",
    // RTI details
    authorityName: "",
    authorityAddress: "",
    informationRequested: "",
  });
  const [generatedDraft, setGeneratedDraft] = useState("");
  const [copied, setCopied] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleGenerate = () => {
    let draftText = "";

    if (activeForm === "rent") {
      draftText = `
DEED OF RENT AGREEMENT

THIS DEED OF RENT AGREEMENT is made on this ${new Date().toLocaleDateString("en-IN")} at [City, State].

BETWEEN:
Shri/Smt. ${formData.landlordName || "[Landlord Name]"}, hereinafter called the "LANDLORD" (which expression shall mean and include their heirs, successors, legal representatives, and assigns) of the FIRST PART.

AND:
Shri/Smt. ${formData.tenantName || "[Tenant Name]"}, hereinafter called the "TENANT" (which expression shall mean and include their heirs, successors, legal representatives, and assigns) of the SECOND PART.

WHEREAS the Landlord is the absolute owner of the property situated at ${formData.propertyAddress || "[Property Address]"}. And whereas the Tenant has requested the Landlord to let out the said premises for residential purposes for a period of ${formData.durationMonths || "11"} months.

NOW THIS DEED WITNESSETH AS UNDER:
1. That the Tenant shall pay a monthly rent of Rs. ${formData.monthlyRent || "[Rent Amount]"} (Rupees Only) excluding electricity and water charges.
2. The rent shall be paid on or before the 5th day of every calendar month.
3. This agreement is valid for a period of ${formData.durationMonths || "11"} months from the effective date.
4. The Tenant shall not sublet or assign the premises to any third party.
5. The Tenant shall maintain the premises in good condition.

IN WITNESS WHEREOF, both parties have set their signatures below.

LANDLORD: __________________________        TENANT: __________________________
Witness 1: __________________________        Witness 2: __________________________
`;
    } else if (activeForm === "affidavit") {
      draftText = `
AFFIDAVIT

I, Smt./Shri ${formData.deponentName || "[Deponent Name]"}, son/daughter of Shri ${formData.deponentFather || "[Father's Name]"}, aged about ${formData.deponentAge || "[Age]"} years, residing at ${formData.deponentAddress || "[Full Address]"}, do hereby solemnly affirm and declare on oath as under:

1. That I am a permanent resident of India at the address mentioned above.
2. That I declare that:
   ${formData.declarations || "[Insert Declarations Here]"}
3. That the contents of this affidavit are true and correct to the best of my knowledge, and nothing material has been concealed therefrom.

DEPONENT
__________________________

VERIFICATION
Verified at [Place] on this ${new Date().toLocaleDateString("en-IN")} that the contents of my above affidavit are true and correct.

DEPONENT
__________________________
`;
    } else if (activeForm === "rti") {
      draftText = `
FORM 'A'
Form of Application for seeking Information under Right to Information Act, 2005

To,
The Public Information Officer (PIO)
Office of: ${formData.authorityName || "[Department/Authority Name]"}
Address: ${formData.authorityAddress || "[Department Address]"}

1. Full Name of the Applicant: [Your Name]
2. Address: [Your Address]
3. Particulars of information required:
   Please provide the following details under the RTI Act:
   ${formData.informationRequested || "[Describe information requested here]"}
4. Whether the applicant belongs to Below Poverty Line (BPL) category: No
5. Detail of Fee Paid:
   Postal Order / Demand Draft No: [DD/IPO Number] dated [Date] for Rs. 10/-.

Place: [City]
Date: ${new Date().toLocaleDateString("en-IN")}

SIGNATURE OF THE APPLICANT
__________________________
`;
    } else {
      draftText = `
BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL FORUM AT [CITY, STATE]

Consumer Complaint No. _______ of ${new Date().getFullYear()}

IN THE MATTER OF:
[Your Name]
Residing at: [Your Address]
... COMPLAINANT

VERSUS
${formData.landlordName || "[Opposite Party/Vendor Name]"}
Located at: ${formData.propertyAddress || "[Vendor Address]"}
... OPPOSITE PARTY

COMPLAINT UNDER SECTION 35 OF THE CONSUMER PROTECTION ACT, 2019

MOST RESPECTFULLY SHOWETH:
1. That the Complainant purchased goods/services from the Opposite Party on [Date] for a consideration of Rs. [Amount Paid].
2. That the said goods/services suffered from defects/deficiency as detailed below:
   [Specify details of product defects or service deficiency]
3. That despite multiple requests and notices, the Opposite Party has failed to resolve the issue.

PRAYER:
It is therefore prayed that this Hon'ble Forum may be pleased to direct the Opposite Party to:
- Refund the amount of Rs. [Amount Paid] along with interest.
- Pay compensation of Rs. [Amount] for mental harassment.
- Pay litigation costs of Rs. [Amount].

COMPLAINANT
__________________________
`;
    }

    setGeneratedDraft(draftText.trim());
    setStep(3);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedDraft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <DashboardShell>
      <div className="border-b border-border-color pb-6">
        <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
          Smart Legal Form Filling
        </h1>
        <p className="text-text-muted text-sm mt-1 font-light">
          Follow guided wizards to generate ready-to-print legal drafts, affidavits, RTI applications, and rental deeds.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side Form Selection and Steps */}
        <div className="lg:col-span-1 space-y-6">
          <div className="glass-card p-6 rounded-xl space-y-4">
            <h3 className="font-semibold text-foreground flex items-center gap-2">
              <FileEdit className="w-5 h-5 text-accent-gold" />
              Select Template
            </h3>
            <div className="space-y-2">
              {FORM_TYPES.map((t) => (
                <button
                  key={t.id}
                  disabled={step > 1}
                  onClick={() => {
                    setActiveForm(t.id);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-all ${
                    activeForm === t.id
                      ? "bg-accent-gold/10 border-accent-gold text-foreground font-semibold"
                      : "bg-card-bg/40 border-border-color text-text-muted hover:text-foreground"
                  } disabled:opacity-50`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Side Wizard */}
        <div className="lg:col-span-2 glass-card p-6 rounded-xl min-h-[400px] flex flex-col justify-between">
          {step === 1 && (
            <div className="space-y-6">
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold">
                Step 1: General Parties Information
              </h3>

              {activeForm === "rent" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Landlord's Full Name</label>
                    <input
                      type="text"
                      name="landlordName"
                      value={formData.landlordName}
                      onChange={handleInputChange}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Tenant's Full Name</label>
                    <input
                      type="text"
                      name="tenantName"
                      value={formData.tenantName}
                      onChange={handleInputChange}
                      placeholder="e.g. Suresh Singh"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {activeForm === "affidavit" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Deponent's Name</label>
                    <input
                      type="text"
                      name="deponentName"
                      value={formData.deponentName}
                      onChange={handleInputChange}
                      placeholder="e.g. Anand Sharma"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Father's Name</label>
                    <input
                      type="text"
                      name="deponentFather"
                      value={formData.deponentFather}
                      onChange={handleInputChange}
                      placeholder="e.g. Om Prakash Sharma"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Age (Years)</label>
                    <input
                      type="text"
                      name="deponentAge"
                      value={formData.deponentAge}
                      onChange={handleInputChange}
                      placeholder="e.g. 35"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {activeForm === "rti" && (
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Public Authority Name (PIO)</label>
                    <input
                      type="text"
                      name="authorityName"
                      value={formData.authorityName}
                      onChange={handleInputChange}
                      placeholder="e.g. Public Information Officer, Municipal Corporation"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Authority Address</label>
                    <input
                      type="text"
                      name="authorityAddress"
                      value={formData.authorityAddress}
                      onChange={handleInputChange}
                      placeholder="e.g. Civic Centre, Minto Road, New Delhi"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {activeForm === "consumer" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Vendor/Opposite Party Name</label>
                    <input
                      type="text"
                      name="landlordName" // mapped to landlordName for simplicity
                      value={formData.landlordName}
                      onChange={handleInputChange}
                      placeholder="e.g. Mega Electronics Ltd."
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Vendor Address</label>
                    <input
                      type="text"
                      name="propertyAddress" // mapped for simplicity
                      value={formData.propertyAddress}
                      onChange={handleInputChange}
                      placeholder="e.g. Connaught Place, New Delhi"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-6">
                <button
                  onClick={() => setStep(2)}
                  className="btn-gold-gradient px-5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  Next Step
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold">
                Step 2: Core Particulars
              </h3>

              {activeForm === "rent" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Property Address</label>
                    <input
                      type="text"
                      name="propertyAddress"
                      value={formData.propertyAddress}
                      onChange={handleInputChange}
                      placeholder="e.g. Flat 101, Block B, Saket, Delhi"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Monthly Rent Amount (INR)</label>
                    <input
                      type="text"
                      name="monthlyRent"
                      value={formData.monthlyRent}
                      onChange={handleInputChange}
                      placeholder="e.g. 22,000"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {activeForm === "affidavit" && (
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Deponent's Full Address</label>
                    <input
                      type="text"
                      name="deponentAddress"
                      value={formData.deponentAddress}
                      onChange={handleInputChange}
                      placeholder="e.g. H-42, Sector 15, Rohini, New Delhi"
                      className="w-full bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Declarations on Oath (Statements)</label>
                    <textarea
                      name="declarations"
                      value={formData.declarations}
                      onChange={handleInputChange}
                      placeholder="e.g. That my name was incorrectly spelled as 'Anand' instead of 'Aanand' in school registers..."
                      className="w-full h-32 bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-3 text-xs text-foreground outline-none resize-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {activeForm === "rti" && (
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Specific Information Requested</label>
                    <textarea
                      name="informationRequested"
                      value={formData.informationRequested}
                      onChange={handleInputChange}
                      placeholder="e.g. Please provide copy of budget layout allocated and spent on street light repair in Sector 15 during 2024-2025..."
                      className="w-full h-32 bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-3 text-xs text-foreground outline-none resize-none transition-colors"
                    />
                  </div>
                </div>
              )}

              {activeForm === "consumer" && (
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs text-text-muted uppercase tracking-wider font-semibold">Product Defects / deficiency Details</label>
                    <textarea
                      name="declarations" // reusable name
                      value={formData.declarations}
                      onChange={handleInputChange}
                      placeholder="e.g. The refrigerator purchased was delivered damaged. Despite 3 service visits, compressor issues remain unaddressed..."
                      className="w-full h-32 bg-card-bg border border-border-color focus:border-accent-gold rounded-lg p-3 text-xs text-foreground outline-none resize-none transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-6">
                <button
                  onClick={() => setStep(1)}
                  className="bg-card-bg border border-border-color hover:border-accent-gold/40 px-5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  onClick={handleGenerate}
                  className="btn-gold-gradient px-5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                >
                  Compile Draft
                  <CheckCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-border-color pb-4">
                <h3 className="font-semibold text-foreground text-sm uppercase tracking-wider text-accent-gold">
                  Step 3: Print Ready Legal Draft
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={copyToClipboard}
                    className="p-2 rounded-lg bg-card-bg border border-border-color hover:border-accent-gold/40 text-text-muted hover:text-foreground transition relative"
                  >
                    <Copy className="w-4 h-4" />
                    {copied && (
                      <span className="absolute bottom-[-24px] right-0 bg-accent-gold text-background text-[10px] px-1.5 py-0.5 rounded font-semibold whitespace-nowrap">
                        Copied!
                      </span>
                    )}
                  </button>
                  <button
                    onClick={() => {
                      // simple download
                      const blob = new Blob([generatedDraft], { type: "text/plain" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${activeForm}_draft.txt`;
                      a.click();
                    }}
                    className="p-2 rounded-lg bg-card-bg border border-border-color hover:border-accent-gold/40 text-text-muted hover:text-foreground transition"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <pre className="w-full h-80 overflow-auto bg-background/60 p-4 rounded-lg border border-border-color/80 font-mono text-[11px] text-foreground/90 whitespace-pre-wrap leading-relaxed">
                {generatedDraft}
              </pre>

              <div className="flex justify-start">
                <button
                  onClick={() => {
                    setStep(1);
                    setGeneratedDraft("");
                  }}
                  className="bg-card-bg border border-border-color hover:border-accent-gold/40 px-5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <RefreshCw className="w-4 h-4" />
                  Draft Another Form
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
