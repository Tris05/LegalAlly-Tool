"use client";

import React, { useState, useEffect } from "react";
import {
  FileEdit,
  CheckCircle,
  Download,
  ArrowRight,
  ArrowLeft,
  RefreshCw,
  Upload,
  Printer,
  FileText,
  Check,
  AlertCircle,
  X,
  Trash2,
} from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";
import { LegalTemplate, TemplateField } from "@/lib/templates-data";
import { useAuth } from "@/context/AuthContext";

// Shared semantic field mappings for form persistence
const COMMON_FIELD_MAPS: { [key: string]: string } = {
  // Signatory Names
  applicantName: "name",
  appellantName: "name",
  complainantName: "name",
  deponentName: "name",
  employeeName: "name",
  senderName: "name",
  licensorName: "name",
  landlordName: "name",
  freelancerName: "name",
  partyA: "name",
  oldName: "name",
  newName: "name",
  name: "name",
  
  // Father Names
  applicantFather: "father",
  appellantFather: "father",
  landlordFather: "father",
  tenantFather: "father",
  fatherOrSpouseName: "father",
  licensorFather: "father",
  licenseeFather: "father",
  fatherName: "father",
  
  // Addresses
  address: "address",
  complainantAddress: "address",
  tenantAddress: "address",
  landlordAddress: "address",
  partyAAddress: "address",
  partyBAddress: "address",
  providerAddress: "address",
  clientAddress: "address",
  freelancerAddress: "address",
  licensorAddress: "address",
  licenseeAddress: "address",

  // Contact details
  mobile: "phone",
  phone: "phone",
  email: "email"
};

export default function LegalDocumentDraftingAssistant() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<LegalTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<LegalTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(1); // Steps: 1 (Checklist), 2 (Fields), 3 (Signatures), 4 (Preview & Print)
  const [formData, setFormData] = useState<any>({});

  const incrementDocumentCount = async () => {
    if (!user) return;
    try {
      const { doc, getDoc, setDoc } = await import("firebase/firestore");
      const { db } = await import("@/lib/firebase");
      
      const docRef = doc(db, "user_dashboards", user.uid);
      const docSnap = await getDoc(docRef);
      
      const currentMonthName = new Date().toLocaleString('default', { month: 'short' }); // e.g. "Jun"
      const newAudit = {
        id: Date.now().toString(),
        title: selectedTemplate?.title || "Legal Document",
        status: "Generated",
        risk: "Compliant",
        riskColor: "text-blue-400 bg-blue-400/10 border-blue-400/20",
        time: "Just now"
      };

      if (docSnap.exists()) {
        const data = docSnap.data();
        const docsCount = (data.documentsProcessed || 0) + 1;
        
        // Update monthly activity array
        const updatedMonthlyActivity = (data.monthlyActivity || []).map((m: any) => {
          if (m.name === currentMonthName) {
            return { ...m, documents: (m.documents || 0) + 1 };
          }
          return m;
        });

        // Limit recent audits to 10
        const updatedRecentAudits = [newAudit, ...(data.recentAudits || [])].slice(0, 10);

        await setDoc(docRef, {
          ...data,
          documentsProcessed: docsCount,
          monthlyActivity: updatedMonthlyActivity,
          recentAudits: updatedRecentAudits
        }, { merge: true });
      } else {
        // Create new document with 1 processed document
        const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const monthlyActivity = months.map(m => ({
          name: m,
          documents: m === currentMonthName ? 1 : 0
        }));

        await setDoc(docRef, {
          documentsProcessed: 1,
          riskAlertsFlagged: 0,
          latestBriefsCount: 0,
          resolvedEnquiries: 0,
          monthlyActivity,
          riskDistribution: [
            { name: "High Risk", value: 0, color: "#ef4444" },
            { name: "Medium Risk", value: 0, color: "#f59e0b" },
            { name: "Low Risk", value: 0, color: "#10b981" }
          ],
          recentAudits: [newAudit]
        });
      }
    } catch (e) {
      console.error("Failed to increment document count in dashboard:", e);
    }
  };
  
  // Categorized templates navigation
  const [activeCategory, setActiveCategory] = useState<string>("All");

  // State for base64 signature images
  const [signatures, setSignatures] = useState<{ [key: string]: string }>({
    primary: "",
    landlord: "",
    tenant: "",
    partyA: "",
    partyB: "",
    serviceProvider: "",
    client: "",
    freelancer: "",
  });

  // Settings for document printing (V3 style)
  const [reserveStampSpace, setReserveStampSpace] = useState(true);
  const [showStampNotice, setShowStampNotice] = useState(true);

  // Copy to clipboard notification state
  const [copied, setCopied] = useState(false);

  // Validation and warning states
  const [validationErrors, setValidationErrors] = useState<{ [key: string]: boolean }>({});
  const [signatureWarningShown, setSignatureWarningShown] = useState(false);

  const [seeding, setSeeding] = useState(false);

  const fetchTemplates = async (forceSeed = false) => {
    setLoading(true);
    try {
      const url = `/api/templates${forceSeed ? "?seed=true" : ""}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error("Failed to fetch templates from database");
      }
      const data = await res.json();
      if (data.success && data.templates) {
        const sorted = data.templates.sort((a: any, b: any) => a.title.localeCompare(b.title));
        setTemplates(sorted);
        if (sorted.length > 0) {
          if (!selectedTemplate || !sorted.find((t: any) => t.id === selectedTemplate.id)) {
            setSelectedTemplate(sorted[0]);
            initializeDefaults(sorted[0]);
          }
        }
      } else {
        throw new Error(data.error || "Failed to retrieve templates");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleForceSeed = async () => {
    setSeeding(true);
    setError(null);
    try {
      const res = await fetch("/api/templates", { method: "POST" });
      if (res.ok) {
        await fetchTemplates();
      } else {
        const data = await res.json();
        throw new Error(data.error || "Seeding failed");
      }
    } catch (err: any) {
      console.error("Manual seed trigger failed:", err);
      setError(err.message || "Manual seed trigger failed.");
    } finally {
      setSeeding(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  // Load primary signature from localStorage on mount
  useEffect(() => {
    try {
      const cachedPrimary = localStorage.getItem("legal_ally_sig_primary");
      if (cachedPrimary) {
        setSignatures((prev) => ({ ...prev, primary: cachedPrimary }));
      }
    } catch (e) {
      console.error("Failed to load cached signature:", e);
    }
  }, []);

  // Initialize form default values with dynamic cache mapping
  const initializeDefaults = (template: LegalTemplate) => {
    try {
      const cache = JSON.parse(localStorage.getItem("legal_ally_fields_cache") || "{}");
      const defaults: any = {};
      
      template.fields.forEach((field) => {
        // 1. Check exact matching field name in cache
        if (cache[field.name]) {
          defaults[field.name] = cache[field.name];
        } 
        // 2. Check semantic common field mapping in cache
        else {
          const commonKey = COMMON_FIELD_MAPS[field.name];
          if (commonKey && cache[`_common_${commonKey}`] !== undefined) {
            defaults[field.name] = cache[`_common_${commonKey}`];
          } else {
            // Default Fallbacks
            if (field.type === "select") {
              defaults[field.name] = field.options ? field.options[0] : "";
            } else if (field.type === "date") {
              defaults[field.name] = new Date().toISOString().split("T")[0];
            } else {
              defaults[field.name] = "";
            }
          }
        }
      });
      setFormData(defaults);
      
      // Auto-set stamp space preference based on template metadata
      setReserveStampSpace(template.stampDuty.required);
      setShowStampNotice(template.stampDuty.required);
    } catch (e) {
      console.error("Failed to read form cache:", e);
    }
  };

  // Handle template switch
  const handleTemplateSelect = (template: LegalTemplate) => {
    setSelectedTemplate(template);
    setStep(1); // Reset to checklist step
    setError(null);
    setValidationErrors({});
    setSignatureWarningShown(false);
    initializeDefaults(template);
  };

  // Handle dynamic field input changes with cache syncing
  const handleInputChange = (name: string, value: string) => {
    setFormData((prev: any) => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: false }));
    }

    try {
      const cache = JSON.parse(localStorage.getItem("legal_ally_fields_cache") || "{}");
      cache[name] = value;

      // Update semantic common field map
      const commonKey = COMMON_FIELD_MAPS[name];
      if (commonKey) {
        cache[`_common_${commonKey}`] = value;
      }

      localStorage.setItem("legal_ally_fields_cache", JSON.stringify(cache));
    } catch (e) {
      console.error("Failed to sync fields to cache:", e);
    }
  };

  // Handle signature upload validation
  const handleSignatureUpload = (role: string, file: File) => {
    setError(null);
    
    // Validate file is an image
    if (!file.type.startsWith("image/")) {
      setError("Only image files are allowed for signatures.");
      return;
    }

    // Validate size - max 2MB
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      setError("Signature image file exceeds the 2MB size limit. Please upload a compressed or smaller image.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setSignatures((prev) => ({ ...prev, [role]: base64 }));
      
      // Cache primary signature for ease of subsequent use
      if (role === "primary") {
        try {
          localStorage.setItem("legal_ally_sig_primary", base64);
        } catch (e) {
          console.warn("Storage capacity exceeded for primary signature cache");
        }
      }
    };
    reader.onerror = () => {
      setError("Failed to read the file. Please try another image.");
    };
    reader.readAsDataURL(file);
  };

  // Clear specific signature role
  const clearSignature = (role: string) => {
    setSignatures((prev) => ({ ...prev, [role]: "" }));
    if (role === "primary") {
      try {
        localStorage.removeItem("legal_ally_sig_primary");
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Helper to retrieve signature inputs needed for a template
  const getRequiredSignatures = (): Array<{ role: string; label: string }> => {
    if (!selectedTemplate) return [];
    const id = selectedTemplate.id;
    
    if (id === "rent_agreement" || id === "leave_license") {
      return [
        { role: "landlord", label: "Landlord / Licensor Signature" },
        { role: "tenant", label: "Tenant / Licensee Signature" }
      ];
    } else if (id === "nda") {
      return [
        { role: "partyA", label: "First Party Signature" },
        { role: "partyB", label: "Second Party Signature" }
      ];
    } else if (id === "service_agreement") {
      return [
        { role: "serviceProvider", label: "Service Provider Signature" },
        { role: "client", label: "Client Signature" }
      ];
    } else if (id === "freelancer_agreement") {
      return [
        { role: "client", label: "Client Signature" },
        { role: "freelancer", label: "Freelancer Signature" }
      ];
    } else {
      // Unilateral documents only need the primary deponent/applicant signature
      return [
        { role: "primary", label: "Your Signature" }
      ];
    }
  };

  // Validate current step fields
  const handleNextStep = () => {
    setError(null);
    
    if (step === 2 && selectedTemplate) {
      const newErrors: { [key: string]: boolean } = {};
      let hasError = false;
      for (const field of selectedTemplate.fields) {
        if (field.required && !formData[field.name]) {
          newErrors[field.name] = true;
          hasError = true;
        }
      }
      if (hasError) {
        setValidationErrors(newErrors);
        setError("Please fill in all required fields highlighted in red.");
        return;
      }
      setValidationErrors({});
    }

    if (step === 3 && selectedTemplate) {
      const required = getRequiredSignatures();
      const missing = required.filter(r => !signatures[r.role]);
      if (missing.length > 0 && !signatureWarningShown) {
        setError(`Notice: Missing signature images for: ${missing.map(m => m.label).join(", ")}. Standard physical signing lines will be generated. Click 'Generate Draft Preview' again if you wish to proceed.`);
        setSignatureWarningShown(true);
        return;
      }
      setSignatureWarningShown(false);
    }

    setStep((prev) => prev + 1);
  };

  const handlePrevStep = () => {
    setError(null);
    setStep((prev) => prev - 1);
  };

  // Helper to map template name to primary signatory name
  const getPrimaryNameField = (id: string): string => {
    switch (id) {
      case "rti_application": return "applicantName";
      case "rti_first_appeal": return "appellantName";
      case "public_grievance": return "name";
      case "consumer_complaint": return "complainantName";
      case "ecommerce_complaint": return "complainantName";
      case "general_affidavit": return "deponentName";
      case "name_change_affidavit": return "newName";
      case "lost_document_affidavit": return "deponentName";
      case "resignation_letter": return "employeeName";
      case "payment_recovery_notice": return "senderName";
      default: return "";
    }
  };

  // Compile document as styled HTML text
  const getCompiledDocumentHTML = (): string => {
    if (!selectedTemplate) return "";
    let html = selectedTemplate.template;

    // Replace standard placeholders
    selectedTemplate.fields.forEach((field) => {
      const val = formData[field.name] || `<span class="bg-amber-50 border border-amber-300 text-amber-950 px-1 rounded font-bold font-sans text-[10px] print:hidden">[Pending: ${field.label}]</span>`;
      html = html.replaceAll(`{{${field.name}}}`, val);
    });

    // Resolve Signatures
    const signatureReplacements: { [key: string]: { role: string; nameField: string } } = {
      "{{signature_image}}": { role: "primary", nameField: getPrimaryNameField(selectedTemplate.id) },
      "{{landlord_signature}}": { role: "landlord", nameField: selectedTemplate.id === "leave_license" ? "licensorName" : "landlordName" },
      "{{tenant_signature}}": { role: "tenant", nameField: selectedTemplate.id === "leave_license" ? "licenseeName" : "tenantName" },
      "{{partyA_signature}}": { role: "partyA", nameField: "partyA" },
      "{{partyB_signature}}": { role: "partyB", nameField: "partyB" },
      "{{serviceProvider_signature}}": { role: "serviceProvider", nameField: "serviceProvider" },
      "{{client_signature}}": { role: "client", nameField: selectedTemplate.id === "freelancer_agreement" ? "clientName" : "client" },
      "{{freelancer_signature}}": { role: "freelancer", nameField: "freelancerName" },
    };

    Object.entries(signatureReplacements).forEach(([placeholder, config]) => {
      if (html.includes(placeholder)) {
        const name = formData[config.nameField] || "";
        const sig = signatures[config.role];
        let sigHTML = "";
        
        if (sig) {
          sigHTML = `<div class="signature-box my-1" style="page-break-inside: avoid; display: inline-block; text-align: left;">
                      <img src="${sig}" style="max-height: 48px; max-width: 200px; object-fit: contain; display: block;" alt="Signature" />
                      <div class="print:block text-[8px] font-sans text-slate-400 italic">Signed by: ${name}</div>
                    </div>`;
        } else {
          // Display exact 200px signature line width requested
          sigHTML = `<div class="legal-signature-line" style="border-bottom: 1.5px solid black; width: 200px; height: 45px; margin-bottom: 6px; display: inline-block; page-break-inside: avoid;"></div>`;
        }
        html = html.replaceAll(placeholder, sigHTML);
      }
    });

    return html;
  };

  // Trigger system print dialogue and configure timestamp filename
  const handlePrint = () => {
    const originalTitle = document.title;
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const timestamp = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    
    document.title = `${selectedTemplate?.id || "legal_document"}_${timestamp}`;
    window.print();
    
    // Restore title
    setTimeout(() => {
      document.title = originalTitle;
    }, 1000);

    // Increment document processed count in dashboard
    incrementDocumentCount();
  };

  // Get raw compiled text document for simple download (strip tags and convert breaks)
  const getCompiledDocumentText = (): string => {
    const html = getCompiledDocumentHTML();
    // Clean conversion from HTML layouts to plain text format
    let txt = html
      .replaceAll("</div>", "\n")
      .replaceAll("</p>", "\n\n")
      .replaceAll("<br/>", "\n")
      .replaceAll("<br />", "\n")
      .replace(/<[^>]*>/g, ""); // strip remaining tags
    return txt;
  };

  // Download simple raw text file with timestamped name
  const downloadTextFile = () => {
    const text = getCompiledDocumentText();
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const timestamp = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
    
    a.href = url;
    a.download = `${selectedTemplate?.id || "legal_document"}_${timestamp}.txt`;
    a.click();
    URL.revokeObjectURL(url);

    // Increment document processed count in dashboard
    incrementDocumentCount();
  };

  // Copy compiled text to clipboard
  const copyToClipboard = () => {
    const text = getCompiledDocumentText();
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Categories list
  const categories = ["All", "RTI", "Complaint", "Affidavit", "Agreement", "Notice", "HR"];
  
  const filteredTemplates = activeCategory === "All"
    ? templates
    : templates.filter(t => t.category === activeCategory);

  return (
    <DashboardShell>
      {/* V3 Print & Layout Style Overlay (Times New Roman, 12pt, 1.5 Line Height, 1.0 inch Margins) */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          /* Force page background to white and reset layout hierarchy styles to prevent clipping */
          html, body {
            background: #fff !important;
            color: #000 !important;
            height: auto !important;
            min-height: auto !important;
            overflow: visible !important;
            position: static !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          
          /* Target Next.js dynamic routing structures and grid components */
          #__next, 
          div, 
          main, 
          [role="main"],
          .glass-card {
            height: auto !important;
            min-height: auto !important;
            overflow: visible !important;
            position: static !important;
            display: block !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: transparent !important;
            transform: none !important;
          }
          
          /* Hide all application sidebars, navigation panels, action sheets, and custom step headers */
          header, 
          footer, 
          aside, 
          nav, 
          button, 
          .no-print, 
          .lg\\:col-span-1,
          .border-b,
          .step-header-panel {
            display: none !important;
            height: 0 !important;
            width: 0 !important;
            overflow: hidden !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          
          /* Configure A4 Sheet settings - removing default print margins removes headers/footers */
          @page {
            size: A4;
            margin: 0;
          }
          
          /* Configure printable document block as the A4 canvas root with margins managed by table layout */
          #print-document-container {
            display: block !important;
            width: 100% !important;
            box-sizing: border-box !important;
            margin: 0 !important;
            padding: 0 !important; /* Managed by table layout to support page 2 margins */
            border: none !important;
            box-shadow: none !important;
            overflow: visible !important;
            background: #fff !important;
            color: #000 !important;
          }

          .print-table {
            width: 100% !important;
            border-collapse: collapse !important;
            border: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }

          .print-table thead {
            display: table-header-group !important;
          }

          .print-table tfoot {
            display: table-footer-group !important;
          }

          .print-table td {
            border: none !important;
          }

          .print-table-cell {
            padding: 0 1.0in !important; /* Margins: left/right 1.0 inch */
          }
        }

        /* Screen defaults */
        .print-table {
          width: 100%;
          border-collapse: collapse;
          border: none;
        }
        .print-table thead {
          display: none;
        }
        .print-table tfoot {
          display: none;
        }
        .print-table-cell {
          padding: 0;
        }

        /* Styles representing the legal document layout system (Times New Roman) */
        .legal-document-root {
          font-family: 'Times New Roman', Times, Georgia, serif !important;
          color: black !important;
        }

        .legal-document {
          font-family: 'Times New Roman', Times, Georgia, serif !important;
          font-size: 12pt !important;
          line-height: 1.5 !important;
          text-align: justify !important;
          color: black !important;
        }
        
        .legal-title {
          font-size: 14pt !important;
          font-weight: bold !important;
          text-align: center !important;
          text-transform: uppercase !important;
          margin-top: 0px !important;
          margin-bottom: 40px !important;
          font-family: 'Times New Roman', Times, Georgia, serif !important;
          line-height: 1.3 !important;
        }
        
        .legal-paragraph {
          margin-top: 0px !important;
          margin-bottom: 6pt !important; /* Spacing after paragraph: 6pt */
          line-height: 1.5 !important; /* Line spacing: 1.5 */
          text-align: justify !important;
          text-justify: inter-word !important;
          font-family: 'Times New Roman', Times, Georgia, serif !important;
        }
        
        .legal-clause-heading {
          font-size: 12pt !important;
          font-weight: bold !important;
          text-transform: uppercase !important;
          margin-top: 10pt !important; /* Spacing before clause: 10pt */
          margin-bottom: 4pt !important; /* Spacing after clause: 4pt */
          line-height: 1.3 !important;
          font-family: 'Times New Roman', Times, Georgia, serif !important;
          page-break-after: avoid !important;
        }
        
        .legal-party-block {
          margin-bottom: 20px !important; /* Space between parties: 20px */
          line-height: 1.5 !important;
        }
        
        .legal-party-divider {
          text-align: center !important;
          font-weight: bold !important;
          margin-top: 10px !important;
          margin-bottom: 10px !important;
          text-transform: uppercase !important;
        }
        
        .legal-whereas-section {
          margin-top: 25px !important; /* Space before whereas: 25px */
          margin-bottom: 25px !important; /* Space after whereas: 25px */
        }
        
        .legal-whereas-list {
          list-style-type: upper-alpha !important;
          margin-left: 24px !important;
          padding-left: 0px !important;
        }
        
        .legal-whereas-list > li {
          margin-bottom: 6pt !important;
          text-align: justify !important;
          line-height: 1.5 !important;
        }

        .legal-signature-section {
          margin-top: 50px !important; /* Space before signature: 50px */
          display: flex !important;
          justify-content: space-between !important;
          page-break-inside: avoid !important;
          gap: 40px !important;
        }
        
        .legal-signature-block {
          flex: 1 !important;
          min-width: 200px !important;
          line-height: 1.4 !important;
        }

        .legal-signature-line {
          border-bottom: 1.5px solid black !important;
          width: 200px !important; /* Signature line width: 200px */
          height: 45px !important;
          margin-bottom: 6px !important;
          display: inline-block !important;
        }

        .legal-witness-section {
          margin-top: 30px !important; /* Witness block spacing: 30px */
          display: flex !important;
          justify-content: space-between !important;
          page-break-inside: avoid !important;
          gap: 40px !important;
        }
      `}} />

      {/* Main Container */}
      <div className="space-y-6">
        <div className="border-b border-border-color pb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 no-print">
          <div>
            <h1 className="text-3xl font-playfair font-bold text-gold-gradient">
              Legal Document Drafting Assistant
            </h1>
            <p className="text-text-muted text-sm mt-1 font-light">
              Draft precise, Indian law-compliant court petitions, consumer notices, agreements, and affidavits. Follow the wizard, sign digitally, and export print-ready A4 PDFs.
            </p>
          </div>
          <button
            onClick={handleForceSeed}
            disabled={seeding || loading}
            className="self-start md:self-auto px-4 py-2.5 border border-border-color hover:bg-card-bg/40 text-text-muted hover:text-foreground rounded-lg text-xs font-semibold flex items-center gap-2 transition active:scale-[0.98] disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${seeding ? "animate-spin" : ""}`} />
            Reset & Seed Database
          </button>
        </div>

        {error && (
          <div className="bg-error/10 border border-error/20 text-error p-4 rounded-xl flex items-start gap-3 animate-fade-in no-print">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <span className="font-semibold">Error:</span> {error}
            </div>
            <button onClick={() => setError(null)} className="ml-auto text-error/60 hover:text-error">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loading && templates.length === 0 ? (
          <div className="glass-card p-12 rounded-xl text-center space-y-4 flex flex-col items-center justify-center min-h-[400px] animate-pulse-gold no-print">
            <RefreshCw className="w-10 h-10 text-accent-gold animate-spin" />
            <p className="text-sm text-text-muted font-light">Loading drafting templates...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Left Column: Category Filter and Templates List Sidebar */}
            <div className="lg:col-span-1 space-y-6 no-print">
              <div className="glass-card p-5 rounded-xl space-y-4">
                <h3 className="font-semibold text-foreground flex items-center gap-2 text-sm border-b border-border-color pb-2">
                  <FileEdit className="w-4 h-4 text-accent-gold" />
                  Select Draft Category
                </h3>

                {/* Categories Pill List */}
                <div className="flex flex-wrap gap-1">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all border ${
                        activeCategory === cat
                          ? "bg-accent-gold/10 border-accent-gold text-accent-gold"
                          : "bg-card-bg border-border-color text-text-muted hover:text-foreground"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Templates Scrollable List */}
                <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1">
                  {filteredTemplates.length === 0 ? (
                    <p className="text-xs text-text-muted italic p-4 text-center">No drafts found in this category.</p>
                  ) : (
                    filteredTemplates.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => handleTemplateSelect(t)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border text-xs transition-all flex items-center justify-between ${
                          selectedTemplate?.id === t.id
                            ? "bg-accent-gold/10 border-accent-gold text-foreground font-semibold"
                            : "bg-card-bg/40 border-border-color text-text-muted hover:text-foreground hover:bg-card-bg"
                        }`}
                      >
                        <span className="truncate">{t.title}</span>
                        <ArrowRight className={`w-3.5 h-3.5 transition-transform ${selectedTemplate?.id === t.id ? "translate-x-0.5 text-accent-gold" : "opacity-0 group-hover:opacity-100"}`} />
                      </button>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Drafting Wizard */}
            <div className="lg:col-span-3 space-y-6">
              {selectedTemplate && (
                <div className="glass-card p-6 rounded-xl min-h-[450px] flex flex-col justify-between">
                  {/* Wizard Header */}
                  <div className="border-b border-border-color pb-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print step-header-panel">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-accent-gold bg-accent-gold/10 px-2 py-0.5 rounded">
                        Category: {selectedTemplate.category}
                      </span>
                      <h2 className="text-xl font-bold font-playfair text-foreground mt-1.5">
                        {selectedTemplate.title} Wizard
                      </h2>
                    </div>

                    {/* Step Indicators */}
                    <div className="flex items-center gap-1 text-xs">
                      {[
                        { label: "1. Details", index: 1 },
                        { label: "2. Form Data", index: 2 },
                        { label: "3. Signatures", index: 3 },
                        { label: "4. Review", index: 4 }
                      ].map((s) => (
                        <div key={s.index} className="flex items-center">
                          <span
                            className={`px-2 py-1 rounded font-semibold transition-all ${
                              step === s.index
                                ? "bg-accent-gold text-background"
                                : step > s.index
                                ? "bg-success/20 text-success border border-success/30"
                                : "bg-card-bg text-text-muted border border-border-color"
                            }`}
                          >
                            {s.label}
                          </span>
                          {s.index < 4 && <span className="text-border-color mx-1.5">→</span>}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* STEP 1: Details & Required Documents */}
                  {step === 1 && (
                    <div className="space-y-6 animate-fade-in flex-1 no-print">
                      <div className="bg-accent-gold/5 border border-accent-gold/20 p-5 rounded-xl space-y-3">
                        <h4 className="font-semibold text-accent-gold flex items-center gap-2 text-sm">
                          <FileText className="w-4 h-4" />
                          Document Overview & Instructions
                        </h4>
                        <p className="text-xs text-foreground/80 leading-relaxed font-light">
                          This assistant drafts a precise {selectedTemplate.title} styled in accordance with professional legal protocols in India. It is structured to be submission-ready. Please review the checklist below and make sure you possess the required documents prior to final submission.
                        </p>
                      </div>

                      {/* Required Documents List */}
                      <div className="space-y-3">
                        <h4 className="text-xs uppercase font-bold tracking-wider text-text-muted flex items-center gap-1.5">
                          <CheckCircle className="w-3.5 h-3.5 text-accent-gold" />
                          Required Supporting Documents (to submit along with this draft)
                        </h4>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {selectedTemplate.required_documents.map((doc, idx) => (
                            <li
                              key={idx}
                              className="bg-card-bg border border-border-color/60 p-3 rounded-lg flex gap-2.5 items-start text-xs text-text-muted"
                            >
                              <span className="bg-accent-gold/15 text-accent-gold font-bold w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                                {idx + 1}
                              </span>
                              <span className="leading-relaxed font-light">{doc}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex justify-end pt-8 border-t border-border-color">
                        <button
                          onClick={handleNextStep}
                          className="btn-gold-gradient px-6 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2"
                        >
                          Begin Drafting
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Dynamically Render Form Fields */}
                  {step === 2 && (
                    <div className="space-y-6 animate-fade-in flex-1 no-print">
                      <div className="space-y-1">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-accent-gold">
                          Step 2: Enter Legal Particulars
                        </h3>
                        <p className="text-[11px] text-text-muted font-light">
                          Provide precise factual details. Previously filled common details are automatically remembered across templates.
                        </p>
                      </div>

                      {/* Fields Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                        {selectedTemplate.fields.map((field) => (
                          <div
                            key={field.name}
                            className={`space-y-1.5 ${field.type === "textarea" ? "sm:col-span-2" : ""}`}
                          >
                            <label className="text-xs text-text-muted font-semibold flex items-center gap-1">
                              {field.label}
                              {field.required && <span className="text-error font-bold">*</span>}
                            </label>
                            
                            {field.type === "textarea" ? (
                              <textarea
                                value={formData[field.name] || ""}
                                onChange={(e) => handleInputChange(field.name, e.target.value)}
                                placeholder={field.placeholder}
                                rows={4}
                                className={`w-full bg-card-bg border rounded-lg p-3 text-xs text-foreground outline-none resize-none transition-colors ${
                                  validationErrors[field.name]
                                    ? "border-error focus:border-error bg-error/5"
                                    : "border-border-color focus:border-accent-gold"
                                }`}
                              />
                            ) : field.type === "select" ? (
                              <select
                                value={formData[field.name] || ""}
                                onChange={(e) => handleInputChange(field.name, e.target.value)}
                                className={`w-full bg-card-bg border rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors ${
                                  validationErrors[field.name]
                                    ? "border-error focus:border-error bg-error/5"
                                    : "border-border-color focus:border-accent-gold"
                                }`}
                              >
                                {field.options?.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={field.type}
                                value={formData[field.name] || ""}
                                onChange={(e) => handleInputChange(field.name, e.target.value)}
                                placeholder={field.placeholder}
                                className={`w-full bg-card-bg border rounded-lg p-2.5 text-xs text-foreground outline-none transition-colors ${
                                  validationErrors[field.name]
                                    ? "border-error focus:border-error bg-error/5"
                                    : "border-border-color focus:border-accent-gold"
                                }`}
                              />
                            )}
                          </div>
                        ))}
                      </div>

                      {/* Wizard Navigation */}
                      <div className="flex justify-between pt-8 border-t border-border-color">
                        <button
                          onClick={handlePrevStep}
                          className="bg-card-bg border border-border-color hover:border-accent-gold/40 px-5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 text-text-muted hover:text-foreground transition"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          Back
                        </button>
                        <button
                          onClick={handleNextStep}
                          className="btn-gold-gradient px-6 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                        >
                          Verify & Continue
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Signatures Setup */}
                  {step === 3 && (
                    <div className="space-y-6 animate-fade-in flex-1 no-print">
                      <div className="space-y-1">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-accent-gold">
                          Step 3: Secure Signature Overlay
                        </h3>
                        <p className="text-[11px] text-text-muted font-light">
                          Upload clear signing image (max 2MB) to overlay onto the primary sign positions. Leaving it blank generates a standard physical signature line.
                        </p>
                      </div>

                      {/* Signature Upload Layout */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4">
                        {getRequiredSignatures().map((sigSpec) => {
                          const hasSig = !!signatures[sigSpec.role];
                          return (
                            <div key={sigSpec.role} className="bg-card-bg/40 border border-border-color rounded-xl p-5 flex flex-col justify-between space-y-4">
                              <div>
                                <h4 className="font-semibold text-xs text-foreground uppercase tracking-wide">
                                  {sigSpec.label}
                                </h4>
                                <p className="text-[10px] text-text-muted font-light mt-1">
                                  Submit a cropped, transparent PNG or clear black-ink-on-white-paper JPG.
                                </p>
                              </div>

                              {hasSig ? (
                                <div className="border border-dashed border-accent-gold/40 bg-accent-gold/5 rounded-lg p-4 flex flex-col items-center justify-center relative group">
                                  <img
                                    src={signatures[sigSpec.role]}
                                    className="max-h-20 max-w-full object-contain my-2 bg-white p-2 rounded shadow"
                                    alt={sigSpec.label}
                                  />
                                  <button
                                    onClick={() => clearSignature(sigSpec.role)}
                                    className="absolute top-2 right-2 p-1.5 rounded-full bg-error/10 hover:bg-error/20 text-error transition-colors"
                                    title="Remove signature"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="text-[10px] font-semibold text-success flex items-center gap-1 mt-1">
                                    <Check className="w-3.5 h-3.5" /> Signature Ready
                                  </span>
                                </div>
                              ) : (
                                <div className="border border-dashed border-border-color hover:border-accent-gold/40 rounded-lg p-5 flex flex-col items-center justify-center transition-colors">
                                  <Upload className="w-6 h-6 text-text-muted mb-2" />
                                  <label className="cursor-pointer text-xs font-semibold text-accent-gold hover:text-accent-gold-hover transition-colors">
                                    Upload Signature Image
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) handleSignatureUpload(sigSpec.role, file);
                                      }}
                                      className="hidden"
                                    />
                                  </label>
                                  <span className="text-[9px] text-text-muted font-light mt-1">Max file size: 2MB</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Wizard Navigation */}
                      <div className="flex justify-between pt-8 border-t border-border-color">
                        <button
                          onClick={handlePrevStep}
                          className="bg-card-bg border border-border-color hover:border-accent-gold/40 px-5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 text-text-muted hover:text-foreground transition"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          Back
                        </button>
                        <button
                          onClick={handleNextStep}
                          className="btn-gold-gradient px-6 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5"
                        >
                          Generate Draft Preview
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: Review, Preview & Export */}
                  {step === 4 && (
                    <div className="space-y-6 animate-fade-in flex-1">
                      {/* Control Panel (Hides on print) */}
                      <div className="no-print bg-card-bg/60 border border-border-color p-4 rounded-xl flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4">
                          <button
                            onClick={handlePrint}
                            className="bg-accent-gold hover:bg-accent-gold-hover text-background px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors"
                          >
                            <Printer className="w-4 h-4" />
                            Print / Save to PDF
                          </button>
                          <button
                            onClick={copyToClipboard}
                            className="bg-card-bg border border-border-color hover:border-accent-gold/40 text-foreground px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all relative"
                          >
                            <FileText className="w-4 h-4 text-accent-gold" />
                            {copied ? "Copied Raw Text!" : "Copy Raw Text"}
                            {copied && (
                              <span className="absolute -top-7 left-1/2 -translate-x-1/2 bg-success text-white text-[9px] px-1.5 py-0.5 rounded font-semibold whitespace-nowrap shadow-sm">
                                Copied!
                              </span>
                            )}
                          </button>
                          <button
                            onClick={downloadTextFile}
                            className="bg-card-bg border border-border-color hover:border-accent-gold/40 text-foreground px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                          >
                            <Download className="w-4 h-4 text-accent-gold" />
                            Download .TXT
                          </button>
                        </div>

                        {/* Stamp Paper Configs (for Agreements / Affidavits) */}
                        {selectedTemplate.stampDuty.required && (
                          <div className="flex items-center gap-4 border-l border-border-color pl-4">
                            <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={reserveStampSpace}
                                onChange={(e) => setReserveStampSpace(e.target.checked)}
                                className="rounded text-accent-gold focus:ring-accent-gold focus:ring-offset-0 focus:ring-0 w-3.5 h-3.5"
                              />
                              Reserve Stamp Space
                            </label>
                            <label className="text-[11px] font-semibold text-text-muted flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={showStampNotice}
                                onChange={(e) => setShowStampNotice(e.target.checked)}
                                className="rounded text-accent-gold focus:ring-accent-gold focus:ring-offset-0 focus:ring-0 w-3.5 h-3.5"
                              />
                              Show Notice Text
                            </label>
                          </div>
                        )}
                      </div>

                      {/* Realistic Paper Preview Shell (Legal Document Layout System) */}
                      <div className="border border-slate-200 shadow-2xl bg-white text-slate-800 rounded-xl overflow-hidden max-w-3xl mx-auto flex flex-col legal-document-root">
                        {/* Printable Document Core */}
                        <div id="print-document-container" className="p-8 sm:p-12 md:p-16 flex-1 bg-white text-black min-h-[842px] relative text-left">
                          <table className="print-table" style={{ width: "100%", borderCollapse: "collapse", border: "none" }}>
                            <thead>
                              <tr>
                                <td style={{ height: "1.0in", border: "none", padding: 0 }}></td>
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                <td className="print-table-cell" style={{ border: "none", verticalAlign: "top" }}>
                                  
                                  {/* Stamp Duty Notice and Space Allocation */}
                                  {selectedTemplate.stampDuty.required && (
                                    <div className="stamp-header-graphic">
                                      {showStampNotice && (
                                        <div 
                                          className="stamp-duty-header-text" 
                                          style={{ 
                                            color: "red", 
                                            fontWeight: "bold", 
                                            textAlign: "center", 
                                            fontSize: "11pt", 
                                            fontFamily: "sans-serif", 
                                            marginBottom: "15px" 
                                          }}
                                        >
                                          {selectedTemplate.stampDuty.displayHeader}
                                        </div>
                                      )}
                                      {reserveStampSpace && (
                                        <div 
                                          style={{ 
                                            height: selectedTemplate.stampDuty.topBlankSpace || "100px",
                                            border: "1px dashed transparent"
                                          }} 
                                          className="no-print"
                                          title="This blank area is reserved to print directly onto physical stamp paper."
                                        >
                                          {/* Light guide for screen layout */}
                                          <div className="w-full h-full border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-400 font-sans italic">
                                            [Reserved Stamp Margin Space: {selectedTemplate.stampDuty.topBlankSpace}]
                                          </div>
                                        </div>
                                      )}
                                      {/* Actual margin spacing in print output when notice is off but space is on */}
                                      {reserveStampSpace && (
                                        <div 
                                          className="hidden print:block"
                                          style={{ height: selectedTemplate.stampDuty.topBlankSpace || "100px" }} 
                                        />
                                      )}
                                    </div>
                                  )}

                                  {/* RTI / Complaint Plain Paper Spacer */}
                                  {!selectedTemplate.stampDuty.required && (
                                    <div style={{ height: selectedTemplate.stampDuty.topBlankSpace || "40px" }} />
                                  )}

                                  {/* Rendered Template content in dynamic HTML */}
                                  <div 
                                    className="legal-document break-words font-medium antialiased text-black"
                                    dangerouslySetInnerHTML={{ __html: getCompiledDocumentHTML() }}
                                  />

                                </td>
                              </tr>
                            </tbody>
                            <tfoot>
                              <tr>
                                <td style={{ height: "1.0in", border: "none", padding: 0 }}></td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>

                      {/* Wizard Navigation */}
                      <div className="flex justify-between pt-8 border-t border-border-color no-print">
                        <button
                          onClick={handlePrevStep}
                          className="bg-card-bg border border-border-color hover:border-accent-gold/40 px-5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 text-text-muted hover:text-foreground transition"
                        >
                          <ArrowLeft className="w-4 h-4" />
                          Back to Signatures
                        </button>
                        <button
                          onClick={() => {
                            setStep(1);
                            setFormData({});
                          }}
                          className="bg-card-bg border border-border-color hover:border-accent-gold/40 px-5 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 text-accent-gold transition"
                        >
                          <RefreshCw className="w-4 h-4" />
                          Draft Another Document
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
