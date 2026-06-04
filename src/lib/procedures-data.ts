export interface Procedure {
  id: string;
  category: string;
  subCategory: string;
  authority: string;
  filingUrl?: { label: string; url: string };
  trackingUrl?: { label: string; url: string };
  steps: string[];
  documents: string[];
  timeline: string;
  importantLaws: string[];
  source: string;
  notes?: string;
}

export const PROCEDURES_SEED_DATA: Procedure[] = [
  {
    id: "rti-filing",
    category: "Government",
    subCategory: "RTI Filing",
    authority: "Public Information Officer (PIO) of the concerned Public Authority.",
    filingUrl: { label: "RTI Online Portal", url: "https://rtionline.gov.in/" },
    trackingUrl: { label: "RTI Status Tracking", url: "https://rtionline.gov.in/status.php" },
    steps: [
      "Identify Public Authority",
      "Submit RTI Request",
      "Fill Applicant Details",
      "Describe Information Required",
      "Pay Fee (if applicable)",
      "Submit Request",
      "Receive Registration Number",
      "Track Status"
    ],
    documents: [
      "Name and Address",
      "Contact Details",
      "Description of Information Sought",
      "BPL Certificate (if fee exemption claimed)"
    ],
    timeline: "RTI response is generally required within 30 days under the RTI Act.",
    importantLaws: ["Right to Information Act, 2005"],
    source: "RTI Online Portal"
  },
  {
    id: "first-appeal-rti",
    category: "Government",
    subCategory: "First Appeal under RTI",
    authority: "First Appellate Authority (FAA) of the concerned Public Authority.",
    filingUrl: { label: "RTI First Appeal Portal", url: "https://rtionline.gov.in/" },
    trackingUrl: { label: "RTI Online Status Portal", url: "https://rtionline.gov.in/status.php" },
    steps: [
      "Obtain RTI Registration Number",
      "Open First Appeal Section",
      "Enter Appeal Details",
      "Upload Supporting Information",
      "Submit Appeal",
      "Track Status"
    ],
    documents: [
      "Original RTI Registration Number",
      "Appeal Grounds",
      "Supporting Documents (if any)"
    ],
    timeline: "Appeal timelines are governed by RTI Act provisions.",
    importantLaws: ["Right to Information Act, 2005"],
    source: "RTI Online Portal"
  },
  {
    id: "public-grievance",
    category: "Government",
    subCategory: "Public Grievance Filing",
    authority: "Department of Administrative Reforms & Public Grievances (DARPG), Government of India.",
    filingUrl: { label: "CPGRAMS Portal", url: "https://pgportal.gov.in/" },
    trackingUrl: { label: "CPGRAMS Status Tracking", url: "https://pgportal.gov.in/Status" },
    steps: [
      "Register/Login on Portal",
      "Select Ministry/Department",
      "Submit Grievance Details",
      "Receive Registration Number",
      "Department Review Process",
      "Resolution Outcome",
      "Provide Feedback / Appeal (if dissatisfied)"
    ],
    documents: [
      "Identity Details",
      "Contact Details",
      "Grievance Description",
      "Supporting Documents (optional)"
    ],
    timeline: "Varies by department; status can be tracked online.",
    importantLaws: ["Administrative grievance redressal mechanism (not tied to a single statute)"],
    source: "CPGRAMS Portal"
  },
  {
    id: "consumer-complaint",
    category: "Consumer",
    subCategory: "Consumer Complaint",
    authority: "Department of Consumer Affairs / Consumer Commissions.",
    filingUrl: { label: "Consumer Court Filing (e-Jagriti Portal)", url: "https://www.edaakhil.nic.in/" },
    trackingUrl: { label: "National Consumer Helpline Tracker", url: "https://consumerhelpline.gov.in/" },
    steps: [
      "Gather Complaint Details",
      "Register Complaint on Portal",
      "Upload Required Documents",
      "Complaint Review by Authorities",
      "Consumer Commission Proceedings",
      "Resolution / Court Order"
    ],
    documents: [
      "Invoice/Bill of purchase",
      "Warranty Card (if applicable)",
      "Detailed Complaint Narrative",
      "Communication Records with Vendor",
      "Proof of Purchase"
    ],
    timeline: "Depends on commission workload and case complexity.",
    importantLaws: ["Consumer Protection Act, 2019"],
    source: "National Consumer Helpline and e-Jagriti"
  },
  {
    id: "ecommerce-complaint",
    category: "Consumer",
    subCategory: "E-Commerce Complaint",
    authority: "Department of Consumer Affairs.",
    filingUrl: { label: "National Consumer Helpline", url: "https://consumerhelpline.gov.in/" },
    trackingUrl: { label: "e-Jagriti Tracking", url: "https://www.edaakhil.nic.in/" },
    steps: [
      "Attempt Direct Resolution with Seller",
      "File Complaint on NCH Portal",
      "Upload Supporting Evidence",
      "Mediation / Escalation Process",
      "Consumer Commission Escalation (if required)"
    ],
    documents: [
      "Order Receipt",
      "Invoice",
      "Payment Proof",
      "Screenshots of transaction/defect",
      "Communication logs with Seller"
    ],
    timeline: "Depends on dispute nature and escalation path.",
    importantLaws: [
      "Consumer Protection Act, 2019",
      "Consumer Protection (E-Commerce) Rules, 2020"
    ],
    source: "National Consumer Helpline and e-Jagriti"
  },
  {
    id: "private-limited-registration",
    category: "Corporate",
    subCategory: "Private Limited Company Registration",
    authority: "Ministry of Corporate Affairs (MCA) / Registrar of Companies (RoC).",
    filingUrl: { label: "MCA Portal", url: "https://www.mca.gov.in/" },
    trackingUrl: { label: "MCA Service Tracking Dashboard", url: "https://www.mca.gov.in/" },
    steps: [
      "Obtain DSC (Digital Signature Certificate)",
      "Reserve Company Name (SPICe+ Part A)",
      "Complete SPICe+ Part B Form",
      "Submit e-MOA and e-AOA",
      "Upload Mandatory Documents",
      "RoC Verification",
      "Certificate of Incorporation (CoI) Issued"
    ],
    documents: [
      "PAN Card of all planned Directors",
      "Aadhaar Card / Passport Identity Proof",
      "Address Proof of Directors",
      "Registered Office Address Proof",
      "Passport-size Photograph",
      "Digital Signature Certificate (DSC)"
    ],
    timeline: "7 to 15 working days",
    importantLaws: ["Companies Act, 2013", "Companies (Incorporation) Rules"],
    source: "Ministry of Corporate Affairs"
  },
  {
    id: "llp-registration",
    category: "Corporate",
    subCategory: "LLP Registration",
    authority: "Ministry of Corporate Affairs (MCA) / Registrar of Companies (RoC).",
    filingUrl: { label: "MCA Portal", url: "https://www.mca.gov.in/" },
    trackingUrl: { label: "MCA Portal Status", url: "https://www.mca.gov.in/" },
    steps: [
      "Obtain DSC (Digital Signature Certificate)",
      "Apply for LLP Name (RUN-LLP)",
      "File FiLLiP Incorporation Form",
      "RoC Review Process",
      "Receive LLP Incorporation Certificate",
      "File LLP Agreement (Form 3)"
    ],
    documents: [
      "PAN Card of Partners",
      "Aadhaar Card / ID Proof",
      "Address Proof of Partners",
      "Registered Office Address Proof",
      "Passport-size Photograph",
      "Digital Signature Certificate (DSC)"
    ],
    timeline: "10 to 15 working days",
    importantLaws: ["Limited Liability Partnership Act, 2008"],
    notes: "LLP Agreement must be filed within 30 days of incorporation. MCA's LLP incorporation process uses RUN-LLP for name reservation and FiLLiP for incorporation.",
    source: "Ministry of Corporate Affairs"
  },
  {
    id: "gst-registration",
    category: "Corporate",
    subCategory: "GST Registration",
    authority: "Goods and Services Tax Network (GSTN) / Central Board of Indirect Taxes and Customs (CBIC).",
    filingUrl: { label: "GST Portal", url: "https://www.gst.gov.in/" },
    trackingUrl: { label: "GST Track Application Status", url: "https://services.gst.gov.in/services/arnstatus" },
    steps: [
      "Open GST Portal",
      "Select New Registration option",
      "Fill REG-01 Part A details",
      "Generate Temporary Reference Number (TRN)",
      "Complete REG-01 Part B details",
      "Upload Mandated Documents",
      "Complete Aadhaar Authentication",
      "GST Officer Verification",
      "GSTIN Issued"
    ],
    documents: [
      "PAN Card of Business/Partners/Directors",
      "Aadhaar Card",
      "Business Address Proof (e.g. Utility bill/rent agreement)",
      "Bank Account Details (e.g. cancelled cheque)",
      "Photograph of Promoter/Partner",
      "Business Registration Documents (e.g. Partnership deed, CoI)"
    ],
    timeline: "3 to 7 working days (may vary if physical verification is required)",
    importantLaws: [
      "Central Goods and Services Tax Act, 2017",
      "Integrated Goods and Services Tax Act, 2017"
    ],
    notes: "GST registration is completed online through Form GST REG-01 on the GST portal.",
    source: "Goods and Services Tax Network"
  },
  {
    id: "msme-registration",
    category: "Corporate",
    subCategory: "MSME Registration",
    authority: "Ministry of Micro, Small & Medium Enterprises.",
    filingUrl: { label: "Udyam Registration Portal", url: "https://udyamregistration.gov.in/" },
    trackingUrl: { label: "Udyam Status Tracking Dashboard", url: "https://udyamregistration.gov.in/" },
    steps: [
      "Enter and Verify Aadhaar Number",
      "Verify PAN Details",
      "Enter Business Details",
      "Enter Plant / Unit Details",
      "Fill Additional Enterprise Details",
      "Submit Registration Details",
      "Receive Udyam Certificate"
    ],
    documents: [
      "Aadhaar Number",
      "PAN Number",
      "Business Information Details",
      "GSTIN (where applicable)"
    ],
    timeline: "Same day to 1 working day",
    importantLaws: ["Micro, Small and Medium Enterprises Development Act, 2006"],
    notes: "The official Udyam registration process is Aadhaar-based and self-declaration driven. The government states that Udyam registration is based on self-declaration and generally does not require uploading documents.",
    source: "Ministry of Micro, Small & Medium Enterprises"
  },
  {
    id: "trademark-registration",
    category: "IP",
    subCategory: "Trademark Registration",
    authority: "Controller General of Patents, Designs & Trade Marks (CGPDTM) / Trade Marks Registry.",
    filingUrl: { label: "IP India Trademark E-Filing Portal", url: "https://ipindiaonline.gov.in/extranet/" },
    trackingUrl: { label: "Trademark Application Status Tracker", url: "https://ipindiaservices.gov.in/index.html" },
    steps: [
      "Perform Trademark Public Search",
      "Create IP India Portal Account",
      "Select Appropriate Trademark Class",
      "File TM-A Application Form",
      "Upload Logo, Word Mark, and Supporting Documents",
      "Pay Prescribed Government Fee",
      "Examination by Trademark Registry",
      "Publication in Trademark Journal (if approved)",
      "Opposition Period (4 months for public objections)",
      "Trademark Registration Certificate Issued"
    ],
    documents: [
      "Applicant Details & Entity Type",
      "Logo or Word Mark image file",
      "Business Information details",
      "Power of Attorney (if filed through registered agent)",
      "MSME/Udyam Certificate (if claiming 50% fee concession)",
      "Digital Signature (DSC for e-filing)"
    ],
    timeline: "6 to 18 months (depends on examination findings and opposition proceedings).",
    importantLaws: ["Trade Marks Act, 1999", "Trade Marks Rules, 2017"],
    notes: "Before filing, it is highly recommended to perform a search on the official IP India Public Trademark Search portal.",
    source: "Trade Marks Registry, Government of India"
  },
  {
    id: "copyright-registration",
    category: "IP",
    subCategory: "Copyright Registration",
    authority: "Copyright Office / Department for Promotion of Industry and Internal Trade (DPIIT).",
    filingUrl: { label: "Copyright E-Filing Portal", url: "https://copyright.gov.in/" },
    trackingUrl: { label: "Copyright Office Status Search", url: "https://copyright.gov.in/" },
    steps: [
      "Create Copyright Portal Account",
      "Select Work Category (e.g. Literary, Artistic, Software)",
      "Complete Copyright Application Form",
      "Upload Copy of Work & Supporting Documents",
      "Pay Prescribed Fee",
      "Diary Number Issued",
      "Mandatory 30-Day Waiting / Objection Period",
      "Scrutiny by Copyright Office Examiners",
      "Copyright Registration Certificate Issued"
    ],
    documents: [
      "Applicant & Author Details",
      "Copy of the Creative Work (3 copies if physical, or upload digital file)",
      "No Objection Certificate (NOC) from publisher/employer (where applicable)",
      "Power of Attorney / Authorization (if filed by representative)",
      "Identity and Address Proof"
    ],
    timeline: "Approximately 2 to 6 months, depending on objections and examination.",
    importantLaws: ["Copyright Act, 1957", "Copyright Rules, 2013 (as amended)"],
    source: "Copyright Office, Government of India"
  },
  {
    id: "labour-complaint",
    category: "Employment",
    subCategory: "Labour Complaint",
    authority: "Ministry of Labour & Employment / Chief Labour Commissioner / Labour Department.",
    filingUrl: { label: "Shram Suvidha Portal", url: "https://shramsuvidha.gov.in/" },
    trackingUrl: { label: "Shram Suvidha Status Tracking", url: "https://shramsuvidha.gov.in/" },
    steps: [
      "Register/Login on Shram Suvidha",
      "Select Labour Grievance service",
      "Enter Employer & Grievance Details",
      "Upload Supporting Documents/Evidence",
      "Submit Labour Complaint",
      "Review by Conciliation/Labour Officer",
      "Inspection / Joint Hearing / Resolution"
    ],
    documents: [
      "Employee Identity Proof",
      "Employer Company Name & Address Details",
      "Salary Slips or Bank Statements (if unpaid wages)",
      "Employment Proof (Offer Letter, ID card, Experience certificate)",
      "Written Complaint Description",
      "Supporting Evidence (emails, chats, attendance records)"
    ],
    timeline: "15 to 60 days (varies by department and dispute complexity)",
    importantLaws: [
      "Code on Wages, 2019",
      "Industrial Relations Code, 2020",
      "Occupational Safety, Health and Working Conditions Code, 2020",
      "Code on Social Security, 2020"
    ],
    notes: "The Shram Suvidha Portal is the Ministry of Labour's unified compliance and grievance platform.",
    source: "Ministry of Labour & Employment"
  },
  {
    id: "epf-claim",
    category: "Employment",
    subCategory: "EPF Claim",
    authority: "Employees' Provident Fund Organisation (EPFO).",
    filingUrl: { label: "EPFO Member Unified Portal", url: "https://www.epfindia.gov.in/" },
    trackingUrl: { label: "EPFiGMS Grievance Tracker", url: "https://epfigms.gov.in/Status" },
    steps: [
      "Activate Universal Account Number (UAN)",
      "Login to EPFO Member Portal",
      "Submit Claim Form (e.g. Form 19, 10C, 31) / Raise Grievance",
      "Upload Scanned Cheque / Supporting Documents",
      "Receive Claim Reference Number",
      "EPFO Field Office Verification",
      "Claim Settlement / Grievance Resolution"
    ],
    documents: [
      "Universal Account Number (UAN)",
      "Aadhaar Card (linked to UAN)",
      "PAN Card (required for claims if service is less than 5 years)",
      "Bank Account Details with IFSC (cancelled cheque image)",
      "Claim-specific Supporting Documents"
    ],
    timeline: "Auto-settled claims: often within a few days. Grievances: department-dependent.",
    importantLaws: ["Employees' Provident Funds and Miscellaneous Provisions Act, 1952"],
    notes: "For grievances, the EPFiGMS portal provides grievance registration, reminders, status tracking, and document upload facilities.",
    source: "Employees' Provident Fund Organisation"
  },
  {
    id: "file-fir",
    category: "Criminal",
    subCategory: "File FIR",
    authority: "Local Police Station having jurisdiction over the location of the offence.",
    steps: [
      "Identify Jurisdictional Police Station",
      "Submit Oral or Written Complaint to Officer-in-Charge",
      "Officer Records Information in Police Book",
      "Register FIR (Form 154/173)",
      "Sign Registered Copy and Receive FIR Number",
      "Police Investigation Begins"
    ],
    documents: [
      "Identity Proof of Informant",
      "Written Complaint Statement (2 copies)",
      "Relevant Incident Evidence (if available)",
      "Witness Details (if available)"
    ],
    timeline: "FIR should be registered immediately upon receipt of cognizable offence information.",
    importantLaws: [
      "Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)",
      "Bharatiya Nyaya Sanhita, 2023 (BNS)"
    ],
    notes: "⚠️ Could not find a single Government of India portal providing a nationwide FIR filing workflow. Process varies by State Police departments.",
    source: "State Police Departments"
  },
  {
    id: "cyber-crime-complaint",
    category: "Criminal",
    subCategory: "Cyber Crime Complaint",
    authority: "Indian Cyber Crime Coordination Centre (I4C) / Ministry of Home Affairs.",
    filingUrl: { label: "National Cyber Crime Reporting Portal", url: "https://cybercrime.gov.in/" },
    trackingUrl: { label: "Cyber Crime Application Tracker", url: "https://cybercrime.gov.in/" },
    steps: [
      "Open National Cyber Crime Reporting Portal",
      "Register and Login as Citizen",
      "Choose Complaint Category (Women/Child or Other Cyber Crime)",
      "Enter Incident Details & Suspect Information",
      "Upload Evidence Files",
      "Submit Cyber Complaint",
      "Receive Acknowledgment Receipt",
      "Track Complaint Status online"
    ],
    documents: [
      "Identity Information of Complainant",
      "Screenshots of fraudulent messages/profile/websites",
      "Bank Transaction Details / Bank statement (for financial fraud)",
      "Source/Destination URLs & Headers",
      "Affected Device IP / Information",
      "Supporting Evidence"
    ],
    timeline: "Varies depending on the nature of the cyber investigation and jurisdiction.",
    importantLaws: ["Information Technology Act, 2000", "Bharatiya Nyaya Sanhita, 2023"],
    notes: "The National Cyber Crime Reporting Portal is the official Government of India platform for online cyber crime complaints.",
    source: "Indian Cyber Crime Coordination Centre (I4C)"
  },
  {
    id: "missing-person",
    category: "Criminal",
    subCategory: "Missing Person Complaint",
    authority: "Local Police Station / State Police Department.",
    filingUrl: { label: "Digital Police Portal", url: "https://digitalpolice.gov.in/" },
    steps: [
      "Visit Local Police Station",
      "Submit Missing Person Details & Information",
      "Provide Recent Photographs & Detailed Description",
      "Police Registers Official Report",
      "Police Initiates Search and District/State Alerts",
      "Status Updates & Public Broadcasts"
    ],
    documents: [
      "Recent Photograph of Missing Person",
      "Identity Details (Aadhaar, Passport, etc.) of Missing Person",
      "Last Known Location details",
      "Complainant Contact Information",
      "Any supporting documents (medical history, etc.)"
    ],
    timeline: "Complaint should be lodged immediately after disappearance.",
    importantLaws: [
      "Bharatiya Nagarik Suraksha Sanhita, 2023",
      "Juvenile Justice Act (where applicable)"
    ],
    source: "Digital Police Portal"
  },
  {
    id: "civil-suit",
    category: "Civil",
    subCategory: "File Civil Suit",
    authority: "District Court / Civil Court having jurisdiction, or High Court in applicable matters.",
    filingUrl: { label: "eCourts e-Filing Portal", url: "https://efiling.ecourts.gov.in/" },
    trackingUrl: { label: "eCourts Case Status Finder", url: "https://services.ecourts.gov.in/ecourts_v2/" },
    steps: [
      "Identify Jurisdictional Court (Territorial and Pecuniary)",
      "Draft Plaint (statement of claim)",
      "Attach Supporting Documents and Exhibits",
      "Pay Prescribed Court Fees",
      "File Plaint (Physical filing or e-Filing)",
      "Court Registry Scrutiny",
      "Case Registration and Admission",
      "Issue of Summons to Defendant"
    ],
    documents: [
      "Drafted Plaint document",
      "Identity Proof of Plaintiff",
      "Supporting Documentary Evidence (contracts, titles, etc.)",
      "Property / Valuation Details relevant to dispute",
      "Court Fee payments and stamps"
    ],
    timeline: "Varies significantly based on court backlog and case complexity.",
    importantLaws: ["Code of Civil Procedure, 1908", "Court Fees Act (state-specific)"],
    source: "eCourts Services"
  },
  {
    id: "property-dispute-guidance",
    category: "Civil",
    subCategory: "Property Dispute Guidance",
    authority: "District Legal Services Authority (DLSA) / Civil Court.",
    filingUrl: { label: "NALSA Mediation Services", url: "https://nalsa.gov.in/" },
    steps: [
      "Identify Nature of Property Dispute (e.g. boundary, partition, possession)",
      "Collect Ownership and Title Documents",
      "Seek Amicable Settlement through Mediation / Lok Adalat (Pre-Litigation)",
      "File Civil Suit before Jurisdiction Court (if unresolved)",
      "Participate in Court Proceedings",
      "Receive Court Judgment / Settlement Decree"
    ],
    documents: [
      "Registered Sale Deed",
      "Title Documents & Mother Deeds",
      "Property Tax Receipts",
      "Encumbrance Certificate (EC)",
      "Identity Proof of Owner",
      "Correspondence / Dispute Notices"
    ],
    timeline: "Mediation: Weeks to months. Civil Suit: May take years depending on complexity.",
    importantLaws: [
      "Transfer of Property Act, 1882",
      "Registration Act, 1908",
      "Specific Relief Act, 1963",
      "Code of Civil Procedure, 1908"
    ],
    notes: "Instead of directly filing an expensive property lawsuit, citizens are highly encouraged to first explore: 1) Mediation, 2) Lok Adalat, or 3) Civil Court Legal Services through local Legal Services Authorities (SLSA/DLSA).",
    source: "National Legal Services Authority (NALSA)"
  },
  {
    id: "legal-notice",
    category: "Civil",
    subCategory: "Legal Notice",
    authority: "Not applicable (Private communication between parties).",
    steps: [
      "Identify Legal Cause/Breach (e.g. default, non-performance)",
      "Draft Legal Notice containing facts, relief sought, and time limit",
      "Attach Supporting Documents",
      "Serve Notice to Opposite Party via Registered Post/Speed Post",
      "Wait for Response (typically 15-30 days)",
      "Participate in Pre-Litigation Mediation (if mutually agreed)",
      "Initiate Legal Proceedings / Suit (if unresolved)"
    ],
    documents: [
      "Underlying Contract / Agreement / Bill",
      "Outstanding Invoices / Bank Statements",
      "Prior Correspondence / Communications",
      "Identity Details of Sender",
      "Supporting Evidence"
    ],
    timeline: "Typically 15–30 days response period (varies by notice type).",
    importantLaws: [
      "Indian Contract Act, 1872 (for contracts)",
      "Transfer of Property Act, 1882 (for property)",
      "Consumer Protection Act, 2019 (for consumer disputes)"
    ],
    notes: "There is no Government of India portal for sending legal notices. A legal notice is a private legal communication. For disputes that may be settled without litigation, parties are encouraged to approach their District Legal Services Authority (DLSA) for pre-litigation mediation.",
    source: "Legal Practice / NALSA"
  },
  {
    id: "property-registration",
    category: "Property",
    subCategory: "Property Registration",
    authority: "State Registration Department / Sub-Registrar Office (SRO).",
    filingUrl: { label: "National Portal of India - Property Services", url: "https://www.india.gov.in/" },
    steps: [
      "Prepare/Draft Sale Deed (usually by Advocate/Scribe)",
      "Calculate applicable Stamp Duty and Registration Fees",
      "Pay Stamp Duty & Fees through e-stamping / designated banks",
      "Book online Appointment slot at Sub-Registrar Office (SRO)",
      "Visit Sub-Registrar Office with witnesses",
      "Complete Biometric Verification and signatures before SRO",
      "Document Registration completed by SRO",
      "Receive Registered Sale Deed Copy"
    ],
    documents: [
      "Drafted Sale Deed",
      "Identity Proof (Aadhaar Card, PAN Card)",
      "Address Proof of Buyers, Sellers, and Witnesses",
      "PAN Card (Form 60/61 if PAN not available)",
      "Property Title Documents & Khata Certificate",
      "Passport-size Photographs"
    ],
    timeline: "Usually same day to a few working days depending on the state SRO.",
    importantLaws: [
      "Registration Act, 1908",
      "Indian Stamp Act, 1899",
      "State Registration Rules"
    ],
    source: "National Portal of India"
  },
  {
    id: "encumbrance-certificate",
    category: "Property",
    subCategory: "Encumbrance Certificate",
    authority: "State Registration Department / Sub-Registrar Office.",
    steps: [
      "Submit EC Application form",
      "Provide detailed Property Description & Schedule",
      "Pay prescribed search and application fees",
      "Verification of records by Registration Department",
      "Issue of Encumbrance Certificate (EC) showing transaction history"
    ],
    documents: [
      "Property Address and boundaries details",
      "Survey Number / CTS Number / Khata Details",
      "Prior Registration Details (if seeking specific years)",
      "Applicant Identity Proof"
    ],
    timeline: "Typically 1 to 15 days depending on state online/offline systems.",
    importantLaws: ["Registration Act, 1908"],
    notes: "⚠️ Procedures are available through state registration portals, but no single nationwide government EC portal exists.",
    source: "State Registration Departments"
  },
  {
    id: "mutation-process",
    category: "Property",
    subCategory: "Mutation Process",
    authority: "Municipal Corporation / Revenue Department / Local Land Records Authority.",
    steps: [
      "Submit Mutation Application (Form A)",
      "Attach Ownership Deeds and proof",
      "Verification of application by Revenue Authority (Tahsildar/Patwari)",
      "Field Inspection / Notice to Public for objections (if required)",
      "Mutation Order issued by competent authority",
      "Official Land/Property Records Updated (e.g. Jamabandi, Mutation Register)"
    ],
    documents: [
      "Registered Sale Deed copy",
      "Latest Property Tax Receipts",
      "Identity Proof & Address Proof of Applicant",
      "Death Certificate (in case of inheritance/succession)",
      "Copy of Will / Succession Certificate (if applicable)"
    ],
    timeline: "Typically 15 to 90 days depending on state and local revenue authority workloads.",
    importantLaws: ["State Land Revenue Laws", "Registration Act, 1908"],
    notes: "⚠️ Mutation is governed by state-specific land administration systems; no single Government of India portal exists.",
    source: "State Land Revenue Departments"
  },
  {
    id: "apply-bail",
    category: "Criminal",
    subCategory: "Apply for Bail",
    authority: "Judicial Magistrate Court / Sessions Court / High Court (depending on offence and stage).",
    filingUrl: { label: "eCourts e-Filing Portal", url: "https://efiling.ecourts.gov.in/" },
    trackingUrl: { label: "eCourts Case Status Finder", url: "https://services.ecourts.gov.in/ecourts_v2/" },
    steps: [
      "Consult Advocate / Free Legal Aid Counsel",
      "Prepare Bail Application outlining grounds (regular or anticipatory)",
      "Attach Copy of FIR and Arrest Memo",
      "File Application Before the Appropriate Court",
      "Attend Court Hearing / Arguments",
      "Prosecution Response and opposition review",
      "Court Issues Order (granting or rejecting bail)",
      "Submit Bail Bonds and Sureties (if granted) for release"
    ],
    documents: [
      "Bail Application Form",
      "Copy of registered FIR / Case Details",
      "Identity Proof of Applicant & Sureties",
      "Surety Documents (Property deeds, salary slips of surety)",
      "Supporting documents showing grounds for bail"
    ],
    timeline: "Urgent matters may be heard within 1–3 days. Depends on court workload and offence severity.",
    importantLaws: ["Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS)"],
    notes: "NALSA's legal aid framework specifically includes assistance for bail applications for underprivileged citizens.",
    source: "eCourts / NALSA"
  }
];
