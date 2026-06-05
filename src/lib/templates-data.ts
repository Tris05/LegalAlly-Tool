export interface TemplateField {
  name: string;
  label: string;
  type: "text" | "number" | "date" | "textarea" | "select";
  placeholder?: string;
  required: boolean;
  options?: string[];
}

export interface StampDutyMetadata {
  required: boolean;
  displayHeader: string;
  topBlankSpace: string;
}

export interface LegalTemplate {
  id: string;
  title: string;
  category: "RTI" | "Complaint" | "Affidavit" | "Agreement" | "Notice" | "HR";
  required_documents: string[];
  stampDuty: StampDutyMetadata;
  fields: TemplateField[];
  template: string;
}

export const LEGAL_TEMPLATES: LegalTemplate[] = [
  {
    id: "rti_application",
    title: "RTI Application",
    category: "RTI",
    required_documents: [
      "Proof of Identity (Aadhaar Card, Voter ID Card, or PAN Card)",
      "BPL Certificate (mandatory only if Below Poverty Line status is selected as Yes)",
      "Fee Payment Receipt or Indian Postal Order copy"
    ],
    stampDuty: {
      required: false,
      displayHeader: "",
      topBlankSpace: "40px"
    },
    fields: [
      { name: "publicAuthority", label: "Public Authority Name (PIO)", type: "text", placeholder: "e.g. Public Information Officer, Municipal Corporation", required: true },
      { name: "departmentAddress", label: "Department / Office Address", type: "text", placeholder: "e.g. Civic Centre, Minto Road, New Delhi", required: true },
      { name: "applicantName", label: "Applicant's Full Name", type: "text", placeholder: "e.g. Rajesh Kumar", required: true },
      { name: "applicantFather", label: "Father's / Spouse's Name", type: "text", placeholder: "e.g. Late Shri Ram Kumar", required: true },
      { name: "applicantAge", label: "Applicant's Age (in Years)", type: "number", placeholder: "e.g. 45", required: true },
      { name: "address", label: "Applicant's Complete Residential Address", type: "text", placeholder: "e.g. Flat 302, Sector 12, Dwarka, Delhi", required: true },
      { name: "informationRequested", label: "Details of Information Requested (Be Specific)", type: "textarea", placeholder: "e.g. Please provide a copy of the contract layout and expenditure details for street repair in Ward 5 during 2024-2025.", required: true },
      { name: "informationPeriod", label: "Period of Information Requested", type: "text", placeholder: "e.g. April 2024 to March 2025", required: true },
      { name: "informationFormat", label: "Mode of Receiving Information", type: "text", placeholder: "e.g. Certified physical copies by Speed Post / Inspection of records", required: true },
      { name: "state", label: "State", type: "text", placeholder: "e.g. Delhi", required: true },
      { name: "district", label: "District", type: "text", placeholder: "e.g. South West Delhi", required: true },
      { name: "pincode", label: "PIN Code", type: "text", placeholder: "e.g. 110075", required: true },
      { name: "mobile", label: "Mobile Number", type: "text", placeholder: "e.g. 9876543210", required: true },
      { name: "email", label: "Email ID", type: "text", placeholder: "e.g. rajesh@example.com", required: true },
      { name: "bplStatus", label: "BPL Status (Below Poverty Line)", type: "select", options: ["No", "Yes"], required: true },
      { name: "feePaymentDetails", label: "RTI Fee Payment Details (IPO/DD Number)", type: "text", placeholder: "e.g. Postal Order No: 54G 123456 (or 'Exempt' if BPL is Yes)", required: true },
      { name: "feePaymentDate", label: "Payment / Issuance Date", type: "date", required: true },
      { name: "applicationDate", label: "Application Date", type: "date", required: true },
      { name: "place", label: "Place", type: "text", placeholder: "e.g. New Delhi", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">APPLICATION UNDER THE RIGHT TO INFORMATION ACT, 2005</div>
  
  <p class="legal-paragraph">To,<br/>
  The Public Information Officer (PIO) / Assistant PIO,<br/>
  <strong>{{publicAuthority}}</strong><br/>
  {{departmentAddress}}</p>
  
  <p class="legal-paragraph"><strong>Subject: Application for seeking information under Section 6(1) of the Right to Information Act, 2005.</strong></p>
  
  <p class="legal-paragraph">Sir/Madam,</p>
  
  <p class="legal-paragraph">I, {{applicantName}}, son/daughter/spouse of {{applicantFather}}, aged about {{applicantAge}} years, resident of {{address}}, hereby seek the following information under the provisions of the Right to Information Act, 2005.</p>
  
  <div class="legal-clause-heading">1. Particulars of Information Requested:</div>
  <p class="legal-paragraph"><strong>A. Detailed description of the information required:</strong><br/>
  {{informationRequested}}</p>
  <p class="legal-paragraph"><strong>B. Period to which the information relates:</strong> {{informationPeriod}}</p>
  <p class="legal-paragraph"><strong>C. Mode in which the information is required:</strong> {{informationFormat}}</p>
  
  <div class="legal-clause-heading">2. Personal Particulars of the Applicant:</div>
  <p class="legal-paragraph"><strong>Name:</strong> {{applicantName}}<br/>
  <strong>Full Address:</strong> {{address}}<br/>
  <strong>State:</strong> {{state}} | <strong>District:</strong> {{district}} | <strong>PIN Code:</strong> {{pincode}}<br/>
  <strong>Mobile Number:</strong> {{mobile}} | <strong>Email ID:</strong> {{email}}<br/>
  <strong>Whether the applicant belongs to Below Poverty Line (BPL) Category:</strong> {{bplStatus}}</p>
  
  <div class="legal-clause-heading">3. Details of Statutory RTI Fee Paid:</div>
  <p class="legal-paragraph">I have annexed the statutory RTI fee of Rs. 10/- vide <strong>{{feePaymentDetails}}</strong> dated <strong>{{feePaymentDate}}</strong>. (Note: No fee is applicable if the applicant falls under the BPL category, and a copy of the BPL certificate is attached herewith).</p>
  
  <div class="legal-clause-heading">4. Statutory Declarations:</div>
  <p class="legal-paragraph">1. I hereby solemnly declare and state that I am a bonafide citizen of India and am entitled to seek information under the provisions of the Right to Information Act, 2005.<br/>
  2. The information sought does not fall within the restrictions / exemptions contained in Section 8 and Section 9 of the RTI Act, 2005, and to the best of my knowledge and belief, it pertains to your office/public authority.</p>
  
  <p class="legal-paragraph">Date: {{applicationDate}}<br/>
  Place: {{place}}</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Signature of Applicant:</strong></p>
      {{signature_image}}
      <p class="legal-paragraph">({{applicantName}})</p>
    </div>
  </div>
</div>`
  },
  {
    id: "rti_first_appeal",
    title: "RTI First Appeal",
    category: "RTI",
    required_documents: [
      "Copy of the original RTI Application",
      "Copy of reply received from PIO (if any)",
      "Proof of payment of original RTI fee (if applicable)",
      "Any supporting documents demonstrating grounds for appeal"
    ],
    stampDuty: {
      required: false,
      displayHeader: "",
      topBlankSpace: "40px"
    },
    fields: [
      { name: "publicAuthority", label: "First Appellate Authority Name & Office", type: "text", placeholder: "e.g. Joint Commissioner & First Appellate Authority, MCD", required: true },
      { name: "appellantName", label: "Appellant's Full Name", type: "text", placeholder: "e.g. Rajesh Kumar", required: true },
      { name: "appellantFather", label: "Father's / Spouse's Name", type: "text", placeholder: "e.g. Late Shri Ram Kumar", required: true },
      { name: "address", label: "Appellant's Complete Residential Address", type: "text", placeholder: "e.g. Flat 302, Sector 12, Dwarka, Delhi", required: true },
      { name: "mobile", label: "Mobile Number", type: "text", placeholder: "e.g. 9876543210", required: true },
      { name: "email", label: "Email ID", type: "text", placeholder: "e.g. rajesh@example.com", required: true },
      { name: "rtiNumber", label: "Original RTI Registration Number", type: "text", placeholder: "e.g. MCD/R/2026/00142", required: true },
      { name: "rtiDate", label: "Original RTI Application Date", type: "date", required: true },
      { name: "pioName", label: "PIO Name / Designation", type: "text", placeholder: "e.g. Public Information Officer, MCD Dwarka Zone", required: true },
      { name: "pioReplyDate", label: "Date of PIO Reply Received (if any)", type: "text", placeholder: "e.g. 15-05-2026 (or 'No Reply Received')", required: true },
      { name: "groundsForAppeal", label: "Grounds for Appeal", type: "textarea", placeholder: "e.g. The information was rejected claiming Section 8 exemptions without explaining how the requested municipal contracts are exempted.", required: true },
      { name: "dissatisfactionReason", label: "Reasons for Dissatisfaction", type: "textarea", placeholder: "e.g. The reply received is incomplete, incorrect, and misleading, as the PIO chose to withhold simple execution details.", required: true },
      { name: "reliefSought", label: "Relief Sought / Appeal Prayer", type: "textarea", placeholder: "e.g. Direct the PIO to supply complete and certified physical copies of the requested documents immediately and free of charge.", required: true },
      { name: "appealDate", label: "Appeal Date", type: "date", required: true },
      { name: "place", label: "Place", type: "text", placeholder: "e.g. New Delhi", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">FIRST APPEAL UNDER SECTION 19(1) OF THE RIGHT TO INFORMATION ACT, 2005</div>
  
  <p class="legal-paragraph">To,<br/>
  The First Appellate Authority,<br/>
  <strong>{{publicAuthority}}</strong></p>
  
  <p class="legal-paragraph"><strong>Subject: First Appeal under Section 19(1) of the Right to Information Act, 2005.</strong></p>
  
  <div class="legal-clause-heading">1. Personal Particulars of the Appellant:</div>
  <p class="legal-paragraph"><strong>Name of the Appellant:</strong> {{appellantName}}<br/>
  <strong>Parentage:</strong> S/o / D/o / W/o {{appellantFather}}<br/>
  <strong>Full Address:</strong> {{address}}<br/>
  <strong>Contact Information:</strong> Mobile: {{mobile}} | Email: {{email}}</p>
  
  <div class="legal-clause-heading">2. Details of the Public Information Officer (PIO):</div>
  <p class="legal-paragraph"><strong>PIO Name / Designation:</strong> {{pioName}}<br/>
  <strong>RTI Application Registration Number:</strong> {{rtiNumber}}<br/>
  <strong>Date of Filing RTI Application:</strong> {{rtiDate}}<br/>
  <strong>Date of Reply / Order of the PIO (if any):</strong> {{pioReplyDate}}</p>
  
  <div class="legal-clause-heading">3. Facts and Grounds for the Present Appeal:</div>
  <p class="legal-paragraph">The Appellant is aggrieved by the order/inaction of the Public Information Officer on the following grounds:<br/>
  {{groundsForAppeal}}</p>
  
  <div class="legal-clause-heading">4. Reasons for Dissatisfaction with PIO Order/Action:</div>
  <p class="legal-paragraph">The reply / order, if any, received from the PIO is unsatisfactory and legally unsustainable because:<br/>
  {{dissatisfactionReason}}</p>
  
  <div class="legal-clause-heading">5. Relief Claimed / Prayer:</div>
  <p class="legal-paragraph">The Appellant respectfully prays that the First Appellate Authority call for the records of the PIO and direct them to:<br/>
  {{reliefSought}}</p>
  
  <div class="legal-clause-heading">6. Statutory Verification:</div>
  <p class="legal-paragraph">I, {{appellantName}}, the Appellant herein, do hereby verify and declare that the facts stated in paragraphs 1 to 5 above are true and correct to the best of my personal knowledge, information, and belief, and that I have not concealed any material fact.</p>
  
  <p class="legal-paragraph">Date: {{appealDate}}<br/>
  Place: {{place}}</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Signature of Appellant:</strong></p>
      {{signature_image}}
      <p class="legal-paragraph">({{appellantName}})</p>
    </div>
  </div>
</div>`
  },
  {
    id: "public_grievance",
    title: "Public Grievance",
    category: "RTI",
    required_documents: [
      "Correspondence Records with local officers",
      "Supporting Documents (Photographs, Bills, receipts)",
      "Proof of Identity of Complainant"
    ],
    stampDuty: {
      required: false,
      displayHeader: "",
      topBlankSpace: "40px"
    },
    fields: [
      { name: "department", label: "Concerned Department / Division", type: "text", placeholder: "e.g. Department of Public Works (PWD)", required: true },
      { name: "ministry", label: "Concerned Ministry / State Body", type: "text", placeholder: "e.g. Ministry of Road Transport & Highways", required: true },
      { name: "name", label: "Complainant's Full Name", type: "text", placeholder: "e.g. Amit Sharma", required: true },
      { name: "fatherName", label: "Father's / Spouse's Name", type: "text", placeholder: "e.g. Shri Ram Sharan Sharma", required: true },
      { name: "address", label: "Complainant's Complete Address", type: "text", placeholder: "e.g. Flat 101, Block B, Saket, New Delhi", required: true },
      { name: "mobile", label: "Mobile Number", type: "text", placeholder: "e.g. 9876543210", required: true },
      { name: "email", label: "Email ID", type: "text", placeholder: "e.g. amit@example.com", required: true },
      { name: "grievanceCategory", label: "Grievance Category / Subject", type: "text", placeholder: "e.g. Poor road maintenance and open drainage hazard", required: true },
      { name: "grievanceDescription", label: "Description of Grievance (Facts)", type: "textarea", placeholder: "e.g. There has been an open drain near Main Gate since January 2026. Despite multiple verbal requests, local authorities have ignored it.", required: true },
      { name: "background", label: "Events Leading to Grievance", type: "textarea", placeholder: "e.g. Severe rainfall damaged the sewer line in late December, and municipal contractors left the reconstruction work incomplete.", required: true },
      { name: "actionsTaken", label: "Prior Actions Taken (Letters / Portals)", type: "textarea", placeholder: "e.g. Submitted a complaint on local municipal app (Ref No: AP-8874) and met the Ward Executive Engineer on March 15th.", required: true },
      { name: "reliefRequested", label: "Relief Requested", type: "textarea", placeholder: "e.g. Direct the ward engineers to immediately cover the open sewer and repair the pedestrian pathway.", required: true },
      { name: "submissionDate", label: "Submission Date", type: "date", required: true },
      { name: "place", label: "Place", type: "text", placeholder: "e.g. New Delhi", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">PUBLIC GRIEVANCE SUBMISSION</div>
  
  <p class="legal-paragraph">To,<br/>
  The Grievance Redressal Officer,<br/>
  <strong>{{department}}</strong><br/>
  {{ministry}}</p>
  
  <p class="legal-paragraph"><strong>Subject: Formal Submission of Grievance regarding {{grievanceCategory}}.</strong></p>
  
  <div class="legal-clause-heading">1. Complainant Particulars:</div>
  <p class="legal-paragraph"><strong>Name:</strong> {{name}}<br/>
  <strong>S/o / D/o / W/o:</strong> {{fatherName}}<br/>
  <strong>Address:</strong> {{address}}<br/>
  <strong>Contact Details:</strong> Mobile: {{mobile}} | Email: {{email}}</p>
  
  <div class="legal-clause-heading">2. Grievance Category and Reference:</div>
  <p class="legal-paragraph"><strong>Category:</strong> {{grievanceCategory}}</p>
  
  <div class="legal-clause-heading">3. Detailed Description of the Grievance:</div>
  <p class="legal-paragraph">{{grievanceDescription}}</p>
  
  <div class="legal-clause-heading">4. Events and Background Leading to Grievance:</div>
  <p class="legal-paragraph">{{background}}</p>
  
  <div class="legal-clause-heading">5. Administrative Remedial Action Previously Attempted:</div>
  <p class="legal-paragraph">{{actionsTaken}}</p>
  
  <div class="legal-clause-heading">6. Relief Requested:</div>
  <p class="legal-paragraph">I respectfully request the concerned authority to examine this matter, issue immediate instructions to the local division, and grant the following relief:<br/>
  {{reliefRequested}}</p>
  
  <p class="legal-paragraph">Date: {{submissionDate}}<br/>
  Place: {{place}}</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Signature of Complainant:</strong></p>
      {{signature_image}}
      <p class="legal-paragraph">({{name}})</p>
    </div>
  </div>
</div>`
  },
  {
    id: "consumer_complaint",
    title: "Consumer Complaint",
    category: "Complaint",
    required_documents: [
      "Purchase Invoice / Cash Memo",
      "Warranty Card / Service Terms sheets",
      "Photographs / Screenshots of defective goods or deficient service proofs",
      "Written correspondence (Emails / Legal notices sent to company / Customer care ticket history)"
    ],
    stampDuty: {
      required: false,
      displayHeader: "",
      topBlankSpace: "40px"
    },
    fields: [
      { name: "commissionCity", label: "District Commission Location (City)", type: "text", placeholder: "e.g. New Delhi", required: true },
      { name: "complainantName", label: "Complainant Full Name", type: "text", placeholder: "e.g. Amit Sharma", required: true },
      { name: "complainantParentage", label: "Complainant's Father's / Spouse's Name", type: "text", placeholder: "e.g. Shri Ram Sharan Sharma", required: true },
      { name: "complainantAge", label: "Complainant's Age", type: "number", placeholder: "e.g. 38", required: true },
      { name: "complainantAddress", label: "Complainant Full Residential Address", type: "text", placeholder: "e.g. Flat 101, Block B, Saket, New Delhi", required: true },
      { name: "sellerName", label: "Opposite Party (Seller/Company Name)", type: "text", placeholder: "e.g. Apex Retail Services Private Limited", required: true },
      { name: "sellerAddress", label: "Opposite Party (Seller/Company Address)", type: "text", placeholder: "e.g. Phase III, Okhla Industrial Area, New Delhi", required: true },
      { name: "productOrService", label: "Product or Service Purchased", type: "text", placeholder: "e.g. Split Air Conditioner (1.5 Ton, 5 Star)", required: true },
      { name: "purchaseDate", label: "Purchase Date", type: "date", required: true },
      { name: "invoiceNumber", label: "Invoice Number", type: "text", placeholder: "e.g. APX-2026-9874", required: true },
      { name: "amountPaid", label: "Amount Paid (INR)", type: "number", placeholder: "e.g. 45000", required: true },
      { name: "complaintDescription", label: "Details of Defect / Deficiency", type: "textarea", placeholder: "e.g. The compressor failed within 15 days of purchase. The company failed to replace or repair despite repeated warranty claims.", required: true },
      { name: "priorCommunication", label: "Efforts Made for Resolution (Dates & Details)", type: "textarea", placeholder: "e.g. Registered multiple customer care complaints (No: CC-9988) and sent emails on April 5th and April 20th, with no response.", required: true },
      { name: "grounds", label: "Grounds of Complaint under CP Act, 2019", type: "textarea", placeholder: "e.g. Sale of defective goods under Section 2(10) of Consumer Protection Act, 2019, and failure of warranty commitments constitutes deficiency of service.", required: true },
      { name: "compensationAmount", label: "Compensation Claimed for Agony (₹)", type: "number", placeholder: "e.g. 15000", required: true },
      { name: "litigationCost", label: "Litigation Costs Claimed (₹)", type: "number", placeholder: "e.g. 5000", required: true },
      { name: "complaintDate", label: "Complaint Date", type: "date", required: true },
      { name: "place", label: "Place", type: "text", placeholder: "e.g. New Delhi", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">BEFORE THE DISTRICT CONSUMER DISPUTES REDRESSAL COMMISSION AT {{commissionCity}}</div>
  
  <p class="legal-paragraph" style="text-align: right;"><strong>Consumer Complaint No. _______ of {{complaintDate}}</strong></p>
  
  <div class="legal-party-block">
    <strong>{{complainantName}}</strong>,<br/>
    S/o / D/o / W/o {{complainantParentage}}, aged about {{complainantAge}} years,<br/>
    Residing at: {{complainantAddress}}<br/>
    <strong>... COMPLAINANT</strong>
  </div>
  
  <div class="legal-party-divider">VERSUS</div>
  
  <div class="legal-party-block">
    <strong>{{sellerName}}</strong>,<br/>
    Through its Managing Director / Authorised Representative,<br/>
    Located at: {{sellerAddress}}<br/>
    <strong>... OPPOSITE PARTY</strong>
  </div>
  
  <p class="legal-paragraph"><strong>COMPLAINT UNDER SECTION 35 OF THE CONSUMER PROTECTION ACT, 2019.</strong></p>
  
  <p class="legal-paragraph">MOST RESPECTFULLY SHOWETH:</p>
  
  <p class="legal-paragraph">1. That the Complainant is a consumer as defined under Section 2(7) of the Consumer Protection Act, 2019, and resides within the territorial jurisdiction of this Honorable Commission.</p>
  
  <p class="legal-paragraph">2. That the Opposite Party carries on business and sales of goods/services to consumers, having its office/billing location at the address specified above.</p>
  
  <p class="legal-paragraph">3. <strong>Transaction Details:</strong> That on {{purchaseDate}}, the Complainant purchased {{productOrService}} from the Opposite Party vide Invoice/Bill No. {{invoiceNumber}} for a total consideration of ₹{{amountPaid}}/- (Rupees Only), which was paid in full.</p>
  
  <p class="legal-paragraph">4. <strong>Details of Defect / Deficiency in Service:</strong> That soon after the purchase/commencement of services, the said product/service began exhibiting severe defects and performance failures, specifically: {{complaintDescription}}</p>
  
  <p class="legal-paragraph">5. <strong>Efforts Made for Resolution:</strong> That the Complainant immediately notified the Opposite Party regarding the defects and requested resolution under the warranty/agreement term. Despite the following communications and efforts, the Opposite Party has failed and refused to rectify the issue: {{priorCommunication}}</p>
  
  <p class="legal-paragraph">6. <strong>Grounds of Complaint:</strong> The Complainant submits the present complaint on the following grounds: {{grounds}}. The failure of the Opposite Party to repair, replace, or refund the defective product constitutes Deficiency in Service under Section 2(11) and Unfair Trade Practice under Section 2(47) of the Consumer Protection Act, 2019.</p>
  
  <div class="legal-clause-heading">PRAYER:</div>
  <p class="legal-paragraph">In the light of the facts and circumstances stated above, the Complainant respectfully prays that this Honorable Commission may be pleased to direct the Opposite Party to:<br/>
  a) Refund the full amount of ₹{{amountPaid}}/- along with interest at the rate of 12% per annum from the date of purchase till realization.<br/>
  b) Pay a sum of ₹{{compensationAmount}}/- as compensation for mental agony, harassment, and severe financial loss.<br/>
  c) Pay ₹{{litigationCost}}/- towards the cost of litigation.<br/>
  d) Pass any other order(s) that this Honorable Commission deems fit and proper in the interest of justice.</p>
  
  <p class="legal-paragraph" style="margin-top: 25px;">Date: {{complaintDate}}<br/>
  Place: {{place}}</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Complainant:</strong></p>
      {{signature_image}}
      <p class="legal-paragraph">({{complainantName}})</p>
    </div>
  </div>
  
  <div class="legal-clause-heading" style="margin-top: 30px;">VERIFICATION</div>
  <p class="legal-paragraph">I, {{complainantName}}, the Complainant above-named, do hereby verify and declare that the contents of paragraphs 1 to 6 of the complaint are true and correct to the best of my personal knowledge and belief, and the legal submissions are based on information believed to be true.<br/>
  Verified at {{place}} on this {{complaintDate}}.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Complainant:</strong></p>
      {{signature_image}}
      <p class="legal-paragraph">({{complainantName}})</p>
    </div>
  </div>
</div>`
  },
  {
    id: "ecommerce_complaint",
    title: "E-Commerce Complaint",
    category: "Complaint",
    required_documents: [
      "E-Commerce platform Order Summary / invoice pdf",
      "Payment receipts, transaction screenshot, or bank debit confirmation",
      "Photos of packaging, wrong items received, or tracking log screenshots",
      "Customer support chat transcripts or emails"
    ],
    stampDuty: {
      required: false,
      displayHeader: "",
      topBlankSpace: "40px"
    },
    fields: [
      { name: "complainantName", label: "Complainant Full Name", type: "text", placeholder: "e.g. Sneha Patel", required: true },
      { name: "complainantAddress", label: "Complainant Address", type: "text", placeholder: "e.g. Flat 302, Sector 4, Vashi, Navi Mumbai", required: true },
      { name: "platform", label: "E-Commerce Platform (Company)", type: "text", placeholder: "e.g. ShopKart India Private Limited", required: true },
      { name: "platformAddress", label: "Platform Corporate Office Address", type: "text", placeholder: "e.g. Bandra Kurla Complex, Mumbai, Maharashtra", required: true },
      { name: "sellerName", label: "Seller Name (as listed on App/Web)", type: "text", placeholder: "e.g. CloudRetail Partners Ltd.", required: true },
      { name: "orderId", label: "Order ID / Booking ID", type: "text", placeholder: "e.g. OD-98725431-2026", required: true },
      { name: "orderDate", label: "Order Date", type: "date", required: true },
      { name: "product", label: "Product / Service Purchased", type: "text", placeholder: "e.g. Premium Smartphone (128GB, Black)", required: true },
      { name: "amountPaid", label: "Amount Paid (INR)", type: "number", placeholder: "e.g. 29999", required: true },
      { name: "issueDescription", label: "Nature of E-Commerce Grievance", type: "textarea", placeholder: "e.g. The package received was empty except for a piece of soap. An unboxing video was immediately shared with customer support, but they summarily rejected the claim.", required: true },
      { name: "evidence", label: "Details of Evidence (Unboxing Video, Photos)", type: "textarea", placeholder: "e.g. Continuous unboxing video, pictures of the sealed shipping label with weight details, and delivery sheet copy.", required: true },
      { name: "sellerCommunication", label: "Customer Support Interactions (Dates & Tickets)", type: "textarea", placeholder: "e.g. Raised an online return request on May 10th (Ref No: RT-8821) which was rejected on May 12th alleging 'item delivered successfully'.", required: true },
      { name: "refundReplacementRequested", label: "Relief Requested", type: "textarea", placeholder: "e.g. Full refund of ₹29,999 to bank account, and ₹10,000 for severe mental distress and deficiency in delivery service.", required: true },
      { name: "complaintDate", label: "Complaint Date", type: "date", required: true },
      { name: "place", label: "Place", type: "text", placeholder: "e.g. Mumbai", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">E-COMMERCE CONSUMER COMPLAINT & DEMAND NOTICE</div>
  
  <p class="legal-paragraph" style="text-align: right;"><strong>Date: {{complaintDate}}</strong></p>
  
  <p class="legal-paragraph"><strong>BY REGISTERED A.D. / SPEED POST</strong></p>
  
  <p class="legal-paragraph">TO,<br/>
  1. <strong>Customer Grievance Officer, {{platform}}</strong><br/>
  {{platformAddress}}<br/><br/>
  2. <strong>Merchant / Retail Partner, {{sellerName}}</strong></p>
  
  <p class="legal-paragraph"><strong>Subject: Formal legal notice regarding deficiency of service, unfair trade practices, and demand for refund of ₹{{amountPaid}}/-.</strong></p>
  
  <p class="legal-paragraph">Dear Sir/Madam,</p>
  
  <p class="legal-paragraph">Under instructions and on behalf of my client, {{complainantName}}, resident of {{complainantAddress}}, I hereby serve you with the following Consumer Grievance Notice:</p>
  
  <p class="legal-paragraph">1. <strong>Order Execution:</strong> That on {{orderDate}}, my client placed an order for {{product}} via your e-commerce marketplace platform {{platform}} vide Order ID: {{orderId}}, for a total consideration of ₹{{amountPaid}}/- which was paid in full via online transaction.</p>
  
  <p class="legal-paragraph">2. <strong>Dispute & Deficiency Details:</strong> That the parcel was delivered to my client on {{complaintDate}}. Upon opening the package, my client observed severe anomalies and deficiencies, specifically: {{issueDescription}}</p>
  
  <p class="legal-paragraph">3. <strong>Evidence Available:</strong> My client has preserved complete evidence of the package's state, including: {{evidence}}</p>
  
  <p class="legal-paragraph">4. <strong>Customer Support Interactions:</strong> My client immediately initiated return/refund tickets and customer support emails. However, your platform chose to ignore/reject the requests under the following correspondence: {{sellerCommunication}}</p>
  
  <p class="legal-paragraph">5. <strong>Liability under E-Commerce Rules, 2020:</strong> Under the Consumer Protection (E-Commerce) Rules, 2020, both the marketplace e-commerce entity and the seller are jointly liable to prevent unfair trade practices. Falsely delivering empty/spurious packages and rejecting genuine refund claims constitutes deficiency of service, breach of trust, and unfair trade practices.</p>
  
  <p class="legal-paragraph"><strong>THEREFORE, you are hereby called upon to:</strong><br/>
  a) Refund the full amount of ₹{{amountPaid}}/- along with interest at the rate of 12% per annum from the date of payment till realization.<br/>
  b) Pay a sum of ₹10,000/- towards mental agony, harassment, and legal coordination fees, within 15 days of receipt of this notice.</p>
  
  <p class="legal-paragraph">Failing which, my client shall initiate formal legal proceedings before the District Consumer Commission and file criminal complaints at your sole risk, cost, and consequence.</p>
  
  <p class="legal-paragraph">Sincerely,</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>{{complainantName}}</strong></p>
    </div>
  </div>
  
  <div class="legal-clause-heading" style="margin-top: 30px;">Declaration:</div>
  <p class="legal-paragraph">I, {{complainantName}}, hereby declare that the facts and dates stated in this notice are true and correct to the best of my knowledge and records.<br/>
  Date: {{complaintDate}}<br/>
  Place: {{place}}</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>Complainant:</strong></p>
    </div>
  </div>
</div>`
  },
  {
    id: "general_affidavit",
    title: "General Affidavit",
    category: "Affidavit",
    required_documents: [
      "Address Proof of Deponent (Aadhaar / Voter ID / Passport / Utility Bill)",
      "Identity Proof (PAN Card / Aadhaar Card)",
      "Non-Judicial Stamp Paper (value as per State rules, e.g. ₹10, ₹50, ₹100)"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on Rs.10-Rs.100 Non-Judicial Stamp Paper as per State Rules)",
      topBlankSpace: "100px"
    },
    fields: [
      { name: "deponentName", label: "Deponent's Full Name", type: "text", placeholder: "e.g. Anand Sharma", required: true },
      { name: "fatherOrSpouseName", label: "Father's / Spouse's Name", type: "text", placeholder: "e.g. Om Prakash Sharma", required: true },
      { name: "age", label: "Age (in Years)", type: "number", placeholder: "e.g. 42", required: true },
      { name: "address", label: "Deponent's Full Address", type: "text", placeholder: "e.g. H-42, Sector 15, Rohini, New Delhi", required: true },
      { name: "statement1", label: "Affidavit Statement Paragraph 1", type: "textarea", placeholder: "e.g. That I am a citizen of India and currently operating a proprietary business under the name 'Sharma Traders' at Delhi.", required: true },
      { name: "statement2", label: "Affidavit Statement Paragraph 2", type: "textarea", placeholder: "e.g. That my annual household income from all sources does not exceed Rupees Four Lakhs (INR 4,00,000) for the financial year 2025-26.", required: true },
      { name: "statement3", label: "Affidavit Statement Paragraph 3", type: "textarea", placeholder: "e.g. That I make this statement in support of my application for the scholarship grant of my daughter at High School.", required: true },
      { name: "purpose", label: "Purpose of executing the Affidavit", type: "text", placeholder: "e.g. Submitting to the Directorate of Education for Scholarship Application", required: true },
      { name: "place", label: "Place of Verification", type: "text", placeholder: "e.g. New Delhi", required: true },
      { name: "date", label: "Verification Day (e.g. 5th)", type: "text", placeholder: "e.g. 5th", required: true },
      { name: "month", label: "Verification Month (e.g. June)", type: "text", placeholder: "e.g. June", required: true },
      { name: "year", label: "Verification Year (e.g. 2026)", type: "text", placeholder: "e.g. 2026", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">AFFIDAVIT</div>
  
  <p class="legal-paragraph">I, {{deponentName}}, son/daughter/wife of {{fatherOrSpouseName}}, aged about {{age}} years, residing at {{address}}, do hereby solemnly affirm and state on oath as follows:</p>
  
  <p class="legal-paragraph">1. That I am the deponent in this affidavit, a permanent resident of India, and fully conversant with the facts stated herein.</p>
  
  <p class="legal-paragraph">2. That: {{statement1}}</p>
  
  <p class="legal-paragraph">3. That: {{statement2}}</p>
  
  <p class="legal-paragraph">4. That: {{statement3}}</p>
  
  <p class="legal-paragraph">5. That this affidavit is being executed and submitted for the specific purpose of: {{purpose}}</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>DEPONENT</strong></p>
      <p class="legal-paragraph">({{deponentName}})</p>
    </div>
  </div>
  
  <div class="legal-clause-heading" style="margin-top: 30px; text-align: center;">VERIFICATION</div>
  <p class="legal-paragraph">I, {{deponentName}}, the deponent above-named, do hereby verify and declare that the contents of paragraphs 1 to 5 of the above affidavit are true and correct to the best of my personal knowledge, information, and belief, and that no part of it is false and nothing material has been concealed therefrom.<br/>
  Verified at {{place}} on this {{date}} day of {{month}}, {{year}}.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>DEPONENT</strong></p>
    </div>
  </div>
  
  <div class="legal-witness-section" style="margin-top: 40px;">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 1:</strong><br/>
      Name:<br/>
      Address:<br/>
      Signature: _______________</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 2:</strong><br/>
      Name:<br/>
      Address:<br/>
      Signature: _______________</p>
    </div>
  </div>
</div>`
  },
  {
    id: "name_change_affidavit",
    title: "Name Change Affidavit",
    category: "Affidavit",
    required_documents: [
      "ID card copy with existing (old) name",
      "Supporting record if name spelling correction (e.g. Class 10 Certificate)",
      "Standard Stamp Paper (Non-Judicial, ₹10/₹20/₹50 value depending on state)"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on Rs.10-Rs.100 Non-Judicial Stamp Paper and notarized)",
      topBlankSpace: "100px"
    },
    fields: [
      { name: "oldName", label: "Old / Existing Name (as in documents)", type: "text", placeholder: "e.g. Aanand Sharma", required: true },
      { name: "fatherOrSpouseName", label: "Father's / Spouse's Name", type: "text", placeholder: "e.g. Om Prakash Sharma", required: true },
      { name: "age", label: "Age (in Years)", type: "number", placeholder: "e.g. 35", required: true },
      { name: "address", label: "Complete Residential Address", type: "text", placeholder: "e.g. H-42, Sector 15, Rohini, New Delhi", required: true },
      { name: "newName", label: "New / Adopted Name (Desired)", type: "text", placeholder: "e.g. Anand Sharma", required: true },
      { name: "reasonForChange", label: "Reason for Name Change", type: "text", placeholder: "e.g. Correction of spelling error in municipal and education certificates", required: true },
      { name: "place", label: "Place of Verification", type: "text", placeholder: "e.g. New Delhi", required: true },
      { name: "date", label: "Verification Date", type: "date", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">AFFIDAVIT FOR CHANGE OF NAME</div>
  
  <p class="legal-paragraph">I, {{oldName}}, son/daughter/wife of {{fatherOrSpouseName}}, aged about {{age}} years, residing at {{address}}, do hereby solemnly affirm and state on oath as under:</p>
  
  <p class="legal-paragraph">1. That my name as recorded in my school certificates, municipal records, and existing identification documents is {{oldName}}.</p>
  
  <p class="legal-paragraph">2. That I have decided to change my name and adopt the name of {{newName}} for all official, professional, and personal purposes.</p>
  
  <p class="legal-paragraph">3. That henceforth, I shall be known, addressed, and registered in all government records, financial accounts, and correspondence by my new name {{newName}}.</p>
  
  <p class="legal-paragraph">4. That both names, i.e., {{oldName}} and {{newName}}, refer to one and the same person, i.e., the deponent.</p>
  
  <p class="legal-paragraph">5. That the change of name is being made in good faith due to {{reasonForChange}} and does not involve any illegal intent or evasion of law.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>DEPONENT (New Name)</strong></p>
      <p class="legal-paragraph">({{newName}})</p>
    </div>
  </div>
  
  <div class="legal-clause-heading" style="margin-top: 30px; text-align: center;">VERIFICATION</div>
  <p class="legal-paragraph">I, {{newName}} (formerly known as {{oldName}}), the deponent above-named, do hereby verify and declare that the statements made in paragraphs 1 to 5 above are true and correct to the best of my knowledge and belief, and nothing material has been concealed.<br/>
  Verified at {{place}} on this {{date}}.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>DEPONENT</strong></p>
    </div>
  </div>
  
  <div class="legal-witness-section" style="margin-top: 40px;">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 1:</strong><br/>
      Name: __________________________<br/>
      Signature: ______________________</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 2:</strong><br/>
      Name: __________________________<br/>
      Signature: ______________________</p>
    </div>
  </div>
</div>`
  },
  {
    id: "lost_document_affidavit",
    title: "Lost Document Affidavit",
    category: "Affidavit",
    required_documents: [
      "Copy of FIR or Police Lost Document Report (Mandatory)",
      "Identity Proof of Deponent",
      "Photocopy of the lost document (if available for number reference)"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on Rs.10-Rs.100 Non-Judicial Stamp Paper and notarized)",
      topBlankSpace: "100px"
    },
    fields: [
      { name: "deponentName", label: "Deponent's Full Name", type: "text", placeholder: "e.g. Anand Sharma", required: true },
      { name: "fatherOrSpouseName", label: "Father's / Spouse's Name", type: "text", placeholder: "e.g. Om Prakash Sharma", required: true },
      { name: "age", label: "Deponent's Age", type: "number", placeholder: "e.g. 40", required: true },
      { name: "address", label: "Deponent's Complete Address", type: "text", placeholder: "e.g. H-42, Sector 15, Rohini, New Delhi", required: true },
      { name: "documentType", label: "Lost Document Name", type: "text", placeholder: "e.g. Class 12 CBSE Marksheet / Passport", required: true },
      { name: "documentNumber", label: "Lost Document Reference / Roll Number", type: "text", placeholder: "e.g. Roll No: 2614532 / Passport No: Z1234567", required: true },
      { name: "dateLost", label: "Date when document was lost", type: "date", required: true },
      { name: "placeLost", label: "Place where document was lost", type: "text", placeholder: "e.g. In Metro train between Rohini and Rajiv Chowk, New Delhi", required: true },
      { name: "policeStation", label: "Police Station Name (where report filed)", type: "text", placeholder: "e.g. Rohini Sector 15 Police Station", required: true },
      { name: "firNumber", label: "FIR / Police Report Reference Number", type: "text", placeholder: "e.g. LDR-2026/00452", required: true },
      { name: "firDate", label: "FIR / Police Report Date", type: "date", required: true },
      { name: "concernedAuthority", label: "Issuing Authority (where applying for duplicate)", type: "text", placeholder: "e.g. Central Board of Secondary Education (CBSE)", required: true },
      { name: "date", label: "Verification Date", type: "date", required: true },
      { name: "place", label: "Place of Verification", type: "text", placeholder: "e.g. New Delhi", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">AFFIDAVIT FOR LOSS OF DOCUMENT</div>
  
  <p class="legal-paragraph">I, {{deponentName}}, son/daughter/wife of {{fatherOrSpouseName}}, aged about {{age}} years, residing at {{address}}, do hereby solemnly affirm and state on oath as under:</p>
  
  <p class="legal-paragraph">1. That I am the lawful holder and rightful owner of the original document, namely {{documentType}}, bearing registration / reference number {{documentNumber}}.</p>
  
  <p class="legal-paragraph">2. That the said original document was lost / misplaced by me on {{dateLost}} at/near {{placeLost}}, and despite my best efforts, the same has been untraceable.</p>
  
  <p class="legal-paragraph">3. That I have lodged a Lost Document Report / FIR with the {{policeStation}} on {{firDate}} vide reference number {{firNumber}} regarding the loss of the said document.</p>
  
  <p class="legal-paragraph">4. That the said original document has not been sold, transferred, pledged, or mortgaged to any bank, financial institution, or person, and remains in my exclusive lawful claim.</p>
  
  <p class="legal-paragraph">5. That I am executing this affidavit to submit before the {{concernedAuthority}} for the purpose of requesting and obtaining a duplicate/replacement copy of the said document.</p>
  
  <p class="legal-paragraph">6. That I hereby undertake to return the original document to the issuing authority immediately if it is traced or found at a later date.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>DEPONENT</strong></p>
      <p class="legal-paragraph">({{deponentName}})</p>
    </div>
  </div>
  
  <div class="legal-clause-heading" style="margin-top: 30px; text-align: center;">VERIFICATION</div>
  <p class="legal-paragraph">I, {{deponentName}}, the deponent above-named, do hereby verify and declare that the contents of paragraphs 1 to 6 of the above affidavit are true and correct to the best of my personal knowledge, and nothing material has been concealed therefrom.<br/>
  Verified at {{place}} on this {{date}}.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>DEPONENT</strong></p>
    </div>
  </div>
</div>`
  },
  {
    id: "rent_agreement",
    title: "Rent Agreement",
    category: "Agreement",
    required_documents: [
      "Aadhaar card copy of Landlord and Tenant",
      "Ownership Proof of Property (Latest tax receipt, sale deed, or municipal mutation doc)",
      "ID proofs of two witnesses (Aadhaar / Passport)"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on appropriate Non-Judicial Stamp Paper/e-Stamp as per State Stamp Act)",
      topBlankSpace: "120px"
    },
    fields: [
      { name: "agreementDate", label: "Agreement Execution Date", type: "date", required: true },
      { name: "place", label: "Place of Agreement Execution", type: "text", placeholder: "e.g. Mumbai, Maharashtra", required: true },
      { name: "landlordName", label: "Landlord (Lessor) Full Name", type: "text", placeholder: "e.g. Suresh Kumar", required: true },
      { name: "landlordFather", label: "Landlord's Father's Name", type: "text", placeholder: "e.g. Shri Om Prakash Kumar", required: true },
      { name: "landlordAddress", label: "Landlord Residence Address", type: "text", placeholder: "e.g. Flat 101, Block C, Vasant Kunj, New Delhi", required: true },
      { name: "tenantName", label: "Tenant (Lessee) Full Name", type: "text", placeholder: "e.g. Manish Singh", required: true },
      { name: "tenantFather", label: "Tenant's Father's Name", type: "text", placeholder: "e.g. Shri Ram Bahadur Singh", required: true },
      { name: "tenantAddress", label: "Tenant Permanent Address", type: "text", placeholder: "e.g. Ward No 4, Civil Lines, Bhopal, MP", required: true },
      { name: "propertyAddress", label: "Rented Property Address", type: "text", placeholder: "e.g. Flat 302, Sector 12, Dwarka, New Delhi", required: true },
      { name: "durationMonths", label: "Lease Duration (Months)", type: "number", placeholder: "e.g. 11", required: true },
      { name: "startDate", label: "Tenancy Start Date", type: "date", required: true },
      { name: "endDate", label: "Tenancy End Date", type: "date", required: true },
      { name: "monthlyRent", label: "Monthly Rent (₹ Number)", type: "number", placeholder: "e.g. 20000", required: true },
      { name: "monthlyRentWords", label: "Monthly Rent (Words)", type: "text", placeholder: "e.g. Twenty Thousand", required: true },
      { name: "securityDeposit", label: "Security Deposit (₹ Number)", type: "number", placeholder: "e.g. 40000", required: true },
      { name: "securityDepositWords", label: "Security Deposit (Words)", type: "text", placeholder: "e.g. Forty Thousand", required: true },
      { name: "rentDueDay", label: "Rent Due Day of Month", type: "number", placeholder: "e.g. 7", required: true },
      { name: "maintenanceResponsibility", label: "Routine Maintenance Borne By", type: "text", placeholder: "e.g. Tenant (routine minor repairs); Lessor (major structural repairs)", required: true },
      { name: "utilityResponsibility", label: "Utility Bills (Electricity/Water) Paid By", type: "text", placeholder: "e.g. Tenant (Lessee) directly as per meter readings", required: true },
      { name: "noticePeriod", label: "Notice Period for Termination (Days)", type: "number", placeholder: "e.g. 30", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">RENT AGREEMENT</div>
  
  <p class="legal-paragraph">This Rent Agreement is made and executed on this <strong>{{agreementDate}}</strong> at <strong>{{place}}</strong> by and between:</p>
  
  <div class="legal-party-block">
    <strong>{{landlordName}}</strong>, S/o {{landlordFather}}, residing at {{landlordAddress}} (hereinafter called the "LESSOR / LANDLORD" which expression shall unless repugnant to the context mean and include their heirs, executors, legal representatives, and assigns) of the FIRST PART.
  </div>
  
  <div class="legal-party-divider">AND</div>
  
  <div class="legal-party-block">
    <strong>{{tenantName}}</strong>, S/o {{tenantFather}}, residing at {{tenantAddress}} (hereinafter called the "LESSEE / TENANT" which expression shall unless repugnant to the context mean and include their heirs, executors, legal representatives, and assigns) of the SECOND PART.
  </div>
  
  <div class="legal-whereas-section">
    <strong>WHEREAS:</strong>
    <ol type="A" class="legal-whereas-list">
      <li>The Lessor is the absolute owner in possession of the residential property situated at {{propertyAddress}} (hereinafter referred to as the "Demised Premises").</li>
      <li>The Lessee has requested the Lessor to let out the Demised Premises on lease for residential use for a fixed period of {{durationMonths}} months commencing from {{startDate}} to {{endDate}}, and the Lessor has agreed to the same on the terms and covenants set forth below.</li>
    </ol>
  </div>
  
  <p class="legal-paragraph"><strong>NOW THIS RENT AGREEMENT WITNESSETH AS UNDER:</strong></p>
  
  <div class="legal-clause-heading">1. RENT AND PAYMENT TERMS</div>
  <p class="legal-paragraph">The Lessee shall pay to the Lessor a monthly rent of ₹{{monthlyRent}}/- (Rupees {{monthlyRentWords}} Only), excluding electricity, water, and gas charges. The rent shall be payable on or before the {{rentDueDay}} day of each calendar month without any delay or deduction.</p>
  
  <div class="legal-clause-heading">2. SECURITY DEPOSIT</div>
  <p class="legal-paragraph">The Lessee has deposited with the Lessor a sum of ₹{{securityDeposit}}/- (Rupees {{securityDepositWords}} Only) as an interest-free security deposit. This deposit shall be refunded to the Lessee upon the termination of this agreement and handing over of vacant and peaceful possession of the Demised Premises, subject to adjustments for any outstanding utility bills or repairs for damage exceeding normal wear and tear.</p>
  
  <div class="legal-clause-heading">3. USE OF PREMISES</div>
  <p class="legal-paragraph">The Lessee shall use the Demised Premises solely for residential purposes for their immediate family. The Lessee shall not sublet, assign, or transfer possession of the premises or any part thereof to any third party under any circumstances.</p>
  
  <div class="legal-clause-heading">4. MAINTENANCE AND UTILITIES</div>
  <p class="legal-paragraph">The Lessee shall pay all electricity, water, and other municipal utility charges directly as per the bills. Routine maintenance and minor repairs shall be borne by {{maintenanceResponsibility}}. All structural faults or major repairs shall be the responsibility of the Lessor.</p>
  
  <div class="legal-clause-heading">5. TERMINATION AND NOTICE PERIOD</div>
  <p class="legal-paragraph">Either party may terminate this agreement prior to the expiry of the lease period by giving {{noticePeriod}} days written notice. Upon termination, the Lessee shall restore the premises to its original condition (ordinary wear and tear excepted) and hand over keys and peaceful possession.</p>
  
  <div class="legal-clause-heading">6. GOVERNING LAW</div>
  <p class="legal-paragraph">This agreement shall be governed by, and construed in accordance with, the laws of India.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>FIRST PARTY (LANDLORD)</strong></p>
      {{landlord_signature}}
      <p class="legal-paragraph">Name: {{landlordName}}</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>SECOND PARTY (TENANT)</strong></p>
      {{tenant_signature}}
      <p class="legal-paragraph">Name: {{tenantName}}</p>
    </div>
  </div>
  
  <div class="legal-witness-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 1:</strong><br/>
      Name: ______________________<br/>
      Signature: __________________</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 2:</strong><br/>
      Name: ______________________<br/>
      Signature: __________________</p>
    </div>
  </div>
</div>`
  },
  {
    id: "leave_license",
    title: "Leave & License Agreement",
    category: "Agreement",
    required_documents: [
      "Aadhaar and PAN card copies of Licensor and Licensee",
      "Property Ownership Records (Index II, Property Card, or Tax Receipt)",
      "Passport-sized photos of both parties and two witnesses for registration"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on applicable e-Stamp/Non-Judicial Stamp Paper and registered where required)",
      topBlankSpace: "120px"
    },
    fields: [
      { name: "agreementDate", label: "Agreement Execution Date", type: "date", required: true },
      { name: "place", label: "Place of Agreement Execution", type: "text", placeholder: "e.g. Pune, Maharashtra", required: true },
      { name: "licensorName", label: "Licensor (Owner) Full Name", type: "text", placeholder: "e.g. Ramesh K. Mehta", required: true },
      { name: "licensorFather", label: "Licensor's Father's Name", type: "text", placeholder: "e.g. Shri Krishnakant Mehta", required: true },
      { name: "licensorAddress", label: "Licensor Complete Address", type: "text", placeholder: "e.g. Flat 501, A-Wing, Sky Heights, Kalyani Nagar, Pune", required: true },
      { name: "licenseeName", label: "Licensee (Tenant) Full Name", type: "text", placeholder: "e.g. Sandeep J. Patil", required: true },
      { name: "licenseeFather", label: "Licensee's Father's Name", type: "text", placeholder: "e.g. Shri Janardan Patil", required: true },
      { name: "licenseeAddress", label: "Licensee Complete Address", type: "text", placeholder: "e.g. Sector 12, Pradhikaran, Nigdi, Pune", required: true },
      { name: "propertyAddress", label: "Licensed Premises Address", type: "text", placeholder: "e.g. Flat 302, Phase 2, Hinjewadi, Pune", required: true },
      { name: "durationMonths", label: "Duration of License (Months)", type: "number", placeholder: "e.g. 11", required: true },
      { name: "startDate", label: "License Start Date", type: "date", required: true },
      { name: "endDate", label: "License End Date", type: "date", required: true },
      { name: "monthlyLicenseFee", label: "Monthly License Fee (₹ Number)", type: "number", placeholder: "e.g. 22000", required: true },
      { name: "monthlyLicenseFeeWords", label: "Monthly License Fee (Words)", type: "text", placeholder: "e.g. Twenty Two Thousand", required: true },
      { name: "securityDeposit", label: "Refundable Security Deposit (₹ Number)", type: "number", placeholder: "e.g. 50000", required: true },
      { name: "securityDepositWords", label: "Refundable Security Deposit (Words)", type: "text", placeholder: "e.g. Fifty Thousand", required: true },
      { name: "noticePeriod", label: "Notice Period for Termination (Days)", type: "number", placeholder: "e.g. 30", required: true },
      { name: "maintenanceResponsibility", label: "Society Maintenance Charges Borne By", type: "text", placeholder: "e.g. Licensor (Owner) directly to the Society", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">LEAVE AND LICENSE AGREEMENT</div>
  
  <p class="legal-paragraph">This Leave and License Agreement is made and executed on this <strong>{{agreementDate}}</strong> at <strong>{{place}}</strong> by and between:</p>
  
  <div class="legal-party-block">
    <strong>{{licensorName}}</strong>, S/o {{licensorFather}}, residing at {{licensorAddress}} (hereinafter called the "LICENSOR", which expression shall unless repugnant to the context mean and include their heirs, executors, legal representatives, and assigns) of the FIRST PART.
  </div>
  
  <div class="legal-party-divider">AND</div>
  
  <div class="legal-party-block">
    <strong>{{licenseeName}}</strong>, S/o {{licenseeFather}}, residing at {{licenseeAddress}} (hereinafter called the "LICENSEE", which expression shall unless repugnant to the context mean and include their heirs, executors, legal representatives, and assigns) of the SECOND PART.
  </div>
  
  <div class="legal-whereas-section">
    <strong>WHEREAS:</strong>
    <ol type="A" class="legal-whereas-list">
      <li>The Licensor is the absolute owner in possession of the residential property situated at {{propertyAddress}} (hereinafter referred to as the "Licensed Premises").</li>
      <li>The Licensee has approached the Licensor to grant him a temporary license to occupy and use the Licensed Premises for residential purposes for a period of {{durationMonths}} months commencing from {{startDate}} to {{endDate}}, and the Licensor has agreed to the same on the terms set forth below.</li>
    </ol>
  </div>
  
  <p class="legal-paragraph"><strong>NOW THIS AGREEMENT WITNESSETH AS UNDER:</strong></p>
  
  <div class="legal-clause-heading">1. GRANT OF LICENSE</div>
  <p class="legal-paragraph">The Licensor hereby grants to the Licensee a temporary, personal, revocable, and non-transferable license to occupy and use the Licensed Premises solely for residential use for the Licensee and their immediate family, and the Licensee shall have no tenancy rights or interest in the property.</p>
  
  <div class="legal-clause-heading">2. LICENSE FEE</div>
  <p class="legal-paragraph">The Licensee shall pay to the Licensor a monthly license fee of ₹{{monthlyLicenseFee}}/- (Rupees {{monthlyLicenseFeeWords}} Only). The license fee shall be paid in advance on or before the 5th day of every calendar month without any deductions.</p>
  
  <div class="legal-clause-heading">3. SECURITY DEPOSIT</div>
  <p class="legal-paragraph">The Licensee has paid to the Licensor a interest-free refundable security deposit of ₹{{securityDeposit}}/- (Rupees {{securityDepositWords}} Only). The Licensor shall refund the security deposit to the Licensee upon expiration of the license and delivery of vacant, peaceful possession of the premises after adjusting for any damages or outstanding dues.</p>
  
  <div class="legal-clause-heading">4. SOCIETY CHARGES AND UTILITIES</div>
  <p class="legal-paragraph">The Licensee shall pay for all electricity, water, and telephone consumption directly as per the bills. The regular society maintenance charges shall be paid by <strong>{{maintenanceResponsibility}}</strong>.</p>
  
  <div class="legal-clause-heading">5. NOTICE PERIOD AND REVOCATION</div>
  <p class="legal-paragraph">Either party may revoke this license by giving {{noticePeriod}} days written notice. Upon revocation, the Licensee shall remove all their belongings from the Licensed Premises and restore the keys to the Licensor, failing which they shall be deemed a trespasser.</p>
  
  <div class="legal-clause-heading">6. GOVERNING LAW</div>
  <p class="legal-paragraph">This agreement shall be subject to the provisions of the Maharashtra Rent Control Act, 1999, and the laws of India.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>FIRST PARTY (LICENSOR)</strong></p>
      {{landlord_signature}}
      <p class="legal-paragraph">Name: {{licensorName}}</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>SECOND PARTY (LICENSEE)</strong></p>
      {{tenant_signature}}
      <p class="legal-paragraph">Name: {{licenseeName}}</p>
    </div>
  </div>
  
  <div class="legal-witness-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 1:</strong><br/>
      Name: ______________________<br/>
      Signature: __________________</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 2:</strong><br/>
      Name: ______________________<br/>
      Signature: __________________</p>
    </div>
  </div>
</div>`
  },
  {
    id: "nda",
    title: "Non-Disclosure Agreement (NDA)",
    category: "Agreement",
    required_documents: [
      "Company Registration certificate or PAN cards of signing parties",
      "Board Resolution or Authorization letter for representatives to sign"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on appropriate Non-Judicial Stamp Paper as per applicable State Stamp Laws)",
      topBlankSpace: "100px"
    },
    fields: [
      { name: "effectiveDate", label: "Effective Date", type: "date", required: true },
      { name: "place", label: "Place of Agreement Execution", type: "text", placeholder: "e.g. Bangalore, Karnataka", required: true },
      { name: "partyA", label: "Disclosing Party Company Name", type: "text", placeholder: "e.g. TechSolutions Pvt. Ltd.", required: true },
      { name: "partyARepresentative", label: "Disclosing Party Signatory Name & Title", type: "text", placeholder: "e.g. Vikram Aditya, Director", required: true },
      { name: "partyAAddress", label: "Disclosing Party Registered Office Address", type: "text", placeholder: "e.g. Block A, Sector 62, Noida, UP", required: true },
      { name: "partyB", label: "Receiving Party Company Name", type: "text", placeholder: "e.g. DevConsultants LLP", required: true },
      { name: "partyBRepresentative", label: "Receiving Party Signatory Name & Title", type: "text", placeholder: "e.g. Karan Malhotra, Managing Partner", required: true },
      { name: "partyBAddress", label: "Receiving Party Registered Office Address", type: "text", placeholder: "e.g. Phase 2, Hitec City, Hyderabad, Telangana", required: true },
      { name: "purpose", label: "Purpose of sharing Information (Project)", type: "textarea", placeholder: "e.g. Exploring a business collaboration for custom software development.", required: true },
      { name: "term", label: "Confidentiality Duration (Years / Terms)", type: "text", placeholder: "e.g. Two (2) years from the date of disclosure", required: true },
      { name: "jurisdiction", label: "Court Jurisdiction (City)", type: "text", placeholder: "e.g. New Delhi", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">MUTUAL NON-DISCLOSURE AGREEMENT</div>
  
  <p class="legal-paragraph">This Mutual Non-Disclosure Agreement (the "Agreement") is entered into on <strong>{{effectiveDate}}</strong> at <strong>{{place}}</strong> by and between:</p>
  
  <div class="legal-party-block">
    <strong>{{partyA}}</strong>, a company incorporated under the laws of India, having its registered office at {{partyAAddress}}, represented by its authorized signatory {{partyARepresentative}} (hereinafter referred to as the "DISCLOSING PARTY") of the FIRST PART.
  </div>
  
  <div class="legal-party-divider">AND</div>
  
  <div class="legal-party-block">
    <strong>{{partyB}}</strong>, a partnership / firm incorporated under the laws of India, having its registered office at {{partyBAddress}}, represented by its authorized signatory {{partyBRepresentative}} (hereinafter referred to as the "RECEIVING PARTY") of the SECOND PART.
  </div>
  
  <div class="legal-whereas-section">
    <strong>WHEREAS:</strong>
    <ol type="A" class="legal-whereas-list">
      <li>The Disclosing Party and the Receiving Party wish to explore a potential business relationship or transaction concerning {{purpose}} (hereinafter referred to as the "Purpose").</li>
      <li>In connection with the Purpose, the parties may exchange certain highly sensitive, proprietary, and confidential business, technical, or financial information.</li>
    </ol>
  </div>
  
  <p class="legal-paragraph"><strong>NOW, THEREFORE, the parties agree as follows:</strong></p>
  
  <div class="legal-clause-heading">1. DEFINITION OF CONFIDENTIAL INFORMATION</div>
  <p class="legal-paragraph">"Confidential Information" refers to any data or information, whether technical, commercial, or financial, disclosed by the Disclosing Party to the Receiving Party, whether in oral, written, physical, or electronic form, that is designated as confidential or which by its nature should be understood to be confidential.</p>
  
  <div class="legal-clause-heading">2. OBLIGATIONS OF THE RECEIVING PARTY</div>
  <p class="legal-paragraph">The Receiving Party shall:<br/>
  a) Maintain the Confidential Information in strict confidence and use a reasonable degree of care to protect it from unauthorized access or disclosure.<br/>
  b) Use the Confidential Information solely for the evaluation or execution of the Purpose and for no other business or commercial benefit.<br/>
  c) Limit access to the Confidential Information to those employees or advisors who need to know it for the Purpose and who are bound by confidentiality terms no less restrictive than this Agreement.</p>
  
  <div class="legal-clause-heading">3. EXCLUSIONS FROM CONFIDENTIALITY</div>
  <p class="legal-paragraph">Confidential Information does not include information that:<br/>
  a) Is or becomes publicly known through no breach of this Agreement by the Receiving Party.<br/>
  b) Was already in the Receiving Party's possession prior to disclosure by the Disclosing Party.<br/>
  c) Is independently developed by the Receiving Party without reference to the Confidential Information.<br/>
  d) Is required to be disclosed under operation of law or by order of a competent judicial authority.</p>
  
  <div class="legal-clause-heading">4. TERM AND DESTROYING OF DATA</div>
  <p class="legal-paragraph">This Agreement and the confidentiality obligations hereunder shall remain effective for {{term}} from the Effective Date. Upon written request of the Disclosing Party, the Receiving Party shall return or certify the destruction of all physical and electronic records of the Confidential Information.</p>
  
  <div class="legal-clause-heading">5. GOVERNING LAW AND JURISDICTION</div>
  <p class="legal-paragraph">This Agreement shall be governed by, and construed in accordance with, the laws of India. Any disputes arising out of this Agreement shall be subject to the exclusive jurisdiction of the courts located at {{jurisdiction}}.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>FIRST PARTY (DISCLOSING PARTY)</strong></p>
      {{partyA_signature}}
      <p class="legal-paragraph">Name: {{partyA}}<br/>Representative: {{partyARepresentative}}</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>SECOND PARTY (RECEIVING PARTY)</strong></p>
      {{partyB_signature}}
      <p class="legal-paragraph">Name: {{partyB}}<br/>Representative: {{partyBRepresentative}}</p>
    </div>
  </div>
  
  <div class="legal-witness-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 1:</strong><br/>
      Name: ______________________<br/>
      Signature: __________________</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>Witness 2:</strong><br/>
      Name: ______________________<br/>
      Signature: __________________</p>
    </div>
  </div>
</div>`
  },
  {
    id: "service_agreement",
    title: "Service Agreement",
    category: "Agreement",
    required_documents: [
      "Tax Details (GSTIN of provider and client)",
      "Annexure-A (Detailed Scope of Work or Project Specifications document)"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on appropriate Non-Judicial Stamp Paper as per applicable State Stamp Laws)",
      topBlankSpace: "100px"
    },
    fields: [
      { name: "agreementDate", label: "Agreement Execution Date", type: "date", required: true },
      { name: "place", label: "Place of Agreement Execution", type: "text", placeholder: "e.g. Bangalore, Karnataka", required: true },
      { name: "serviceProvider", label: "Service Provider Name / Company", type: "text", placeholder: "e.g. Rohan Dev Agencies", required: true },
      { name: "providerRepresentative", label: "Provider Signatory Name & Title", type: "text", placeholder: "e.g. Rohan Gupta, Director", required: true },
      { name: "providerAddress", label: "Service Provider Corporate Address", type: "text", placeholder: "e.g. Sector 5, HSR Layout, Bangalore, Karnataka", required: true },
      { name: "client", label: "Client Name / Company", type: "text", placeholder: "e.g. Global Tech Inc.", required: true },
      { name: "clientRepresentative", label: "Client Signatory Name & Title", type: "text", placeholder: "e.g. Sarah Jenkins, VP Operations", required: true },
      { name: "clientAddress", label: "Client Office Address", type: "text", placeholder: "e.g. Phase 1, Indiranagar, Bangalore, Karnataka", required: true },
      { name: "services", label: "Detailed Scope of Services", type: "textarea", placeholder: "e.g. Provision of Digital Marketing, Search Engine Optimization, and Lead Generation Services.", required: true },
      { name: "startDate", label: "Service Commencement Date", type: "date", required: true },
      { name: "endDate", label: "Service Term End Date", type: "date", required: true },
      { name: "fees", label: "Total Service Fees (INR)", type: "number", placeholder: "e.g. 150000", required: true },
      { name: "paymentTerms", label: "Payment Milestones & Schedule", type: "textarea", placeholder: "e.g. 20% advance upon signup, 40% after completion of Milestone 1, and 40% upon final project handover.", required: true },
      { name: "ipOwnership", label: "IP Ownership Rights Details", type: "text", placeholder: "e.g. Client (transferred entirely upon final payment)", required: true },
      { name: "terminationNotice", label: "Termination Notice Period (Days)", type: "number", placeholder: "e.g. 15", required: true },
      { name: "jurisdiction", label: "Court Jurisdiction (City)", type: "text", placeholder: "e.g. Bangalore, Karnataka", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">SERVICE AGREEMENT</div>
  
  <p class="legal-paragraph">This Service Agreement (the "Agreement") is executed on <strong>{{agreementDate}}</strong> at <strong>{{place}}</strong> by and between:</p>
  
  <div class="legal-party-block">
    <strong>{{serviceProvider}}</strong>, having its principal office at {{providerAddress}}, represented by its authorized signatory {{providerRepresentative}} (hereinafter referred to as the "SERVICE PROVIDER") of the FIRST PART.
  </div>
  
  <div class="legal-party-divider">AND</div>
  
  <div class="legal-party-block">
    <strong>{{client}}</strong>, having its principal office at {{clientAddress}}, represented by its authorized signatory {{clientRepresentative}} (hereinafter referred to as the "CLIENT") of the SECOND PART.
  </div>
  
  <div class="legal-whereas-section">
    <strong>WHEREAS:</strong>
    <ol type="A" class="legal-whereas-list">
      <li>The Client desires to engage the Service Provider to perform certain professional services.</li>
      <li>The Service Provider represents that it possesses the required skill, experience, and capability to perform such services to the satisfaction of the Client.</li>
    </ol>
  </div>
  
  <p class="legal-paragraph"><strong>NOW, THEREFORE, the parties agree as follows:</strong></p>
  
  <div class="legal-clause-heading">1. SCOPE OF SERVICES</div>
  <p class="legal-paragraph">The Service Provider shall perform the services described below in a professional manner in accordance with standard industry practices:<br/>
  {{services}}</p>
  
  <div class="legal-clause-heading">2. TERM</div>
  <p class="legal-paragraph">This Agreement shall commence on {{startDate}} and shall remain in force until {{endDate}}, unless terminated earlier in accordance with the termination clauses herein.</p>
  
  <div class="legal-clause-heading">3. SERVICE FEES AND PAYMENT TERMS</div>
  <p class="legal-paragraph">In consideration of the services, the Client shall pay to the Service Provider a total consideration of ₹{{fees}}/- (Rupees Only). The payments shall be disbursed in accordance with the following schedule:<br/>
  {{paymentTerms}}</p>
  
  <div class="legal-clause-heading">4. INTELLECTUAL PROPERTY RIGHTS</div>
  <p class="legal-paragraph">Ownership of all deliverables, work product, source codes, and intellectual property rights generated under this Agreement shall belong to: <strong>{{ipOwnership}}</strong>.</p>
  
  <div class="legal-clause-heading">5. TERMINATION</div>
  <p class="legal-paragraph">Either party may terminate this Agreement by giving {{terminationNotice}} days prior written notice. Upon termination, the Client shall settle all outstanding payments for services performed up to the date of termination, and the Service Provider shall deliver all completed work products to the Client.</p>
  
  <div class="legal-clause-heading">6. GOVERNING LAW AND JURISDICTION</div>
  <p class="legal-paragraph">This Agreement shall be governed by, and construed in accordance with, the laws of India. Any disputes arising out of this agreement shall be subject to the exclusive jurisdiction of the courts at {{jurisdiction}}.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>FIRST PARTY (SERVICE PROVIDER)</strong></p>
      {{serviceProvider_signature}}
      <p class="legal-paragraph">Name: {{serviceProvider}}<br/>Representative: {{providerRepresentative}}</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>SECOND PARTY (CLIENT)</strong></p>
      {{client_signature}}
      <p class="legal-paragraph">Name: {{client}}<br/>Representative: {{clientRepresentative}}</p>
    </div>
  </div>
</div>`
  },
  {
    id: "freelancer_agreement",
    title: "Freelancer Agreement",
    category: "Agreement",
    required_documents: [
      "Freelancer PAN Card and Address proof",
      "Client Incorporation details or authorized signatory ID proof"
    ],
    stampDuty: {
      required: true,
      displayHeader: "(To be executed on appropriate Non-Judicial Stamp Paper as per applicable State Stamp Laws)",
      topBlankSpace: "100px"
    },
    fields: [
      { name: "agreementDate", label: "Agreement Execution Date", type: "date", required: true },
      { name: "place", label: "Place of Agreement Execution", type: "text", placeholder: "e.g. Pune, Maharashtra", required: true },
      { name: "clientName", label: "Client Full Name / Company", type: "text", placeholder: "e.g. Creative Studios Inc.", required: true },
      { name: "clientAddress", label: "Client Complete Office Address", type: "text", placeholder: "e.g. A-42, Kalyani Nagar, Pune, Maharashtra", required: true },
      { name: "freelancerName", label: "Freelancer Full Name", type: "text", placeholder: "e.g. Karan Malhotra", required: true },
      { name: "freelancerAddress", label: "Freelancer Full Residential Address", type: "text", placeholder: "e.g. Flat 12, Park Street, Pune, Maharashtra", required: true },
      { name: "projectDescription", label: "Brief Project Description", type: "textarea", placeholder: "e.g. Design and creation of a custom corporate website with 8 pages.", required: true },
      { name: "scopeOfWork", label: "Scope of Work Details", type: "textarea", placeholder: "e.g. UI/UX mockup creation, Frontend React code, responsiveness layout styling, and Firebase hosting configuration.", required: true },
      { name: "deliverables", label: "List of Deliverables", type: "textarea", placeholder: "e.g. Figma file link, GitHub repository with completed code, and admin user credentials guide.", required: true },
      { name: "startDate", label: "Project Start Date", type: "date", required: true },
      { name: "completionDate", label: "Project Completion Date", type: "date", required: true },
      { name: "projectFee", label: "Project Fee (INR)", type: "number", placeholder: "e.g. 75000", required: true },
      { name: "paymentSchedule", label: "Milestone Payment Schedule", type: "textarea", placeholder: "e.g. ₹25,000 upfront booking fee; ₹50,000 upon successful deployment and source code transfer.", required: true },
      { name: "revisionCount", label: "Number of Included Revisions", type: "number", placeholder: "e.g. 3", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">FREELANCER AGREEMENT</div>
  
  <p class="legal-paragraph">This Freelancer Agreement is entered into on <strong>{{agreementDate}}</strong> at <strong>{{place}}</strong> by and between:</p>
  
  <div class="legal-party-block">
    <strong>{{clientName}}</strong>, having its principal place of business at {{clientAddress}} (hereinafter referred to as the "CLIENT") of the FIRST PART.
  </div>
  
  <div class="legal-party-divider">AND</div>
  
  <div class="legal-party-block">
    <strong>{{freelancerName}}</strong>, residing at {{freelancerAddress}} (hereinafter referred to as the "FREELANCER") of the SECOND PART.
  </div>
  
  <div class="legal-whereas-section">
    <strong>WHEREAS:</strong>
    <ol type="A" class="legal-whereas-list">
      <li>The Client wishes to engage the Freelancer as an independent contractor to perform specialized creative / technical services.</li>
      <li>The Freelancer agrees to perform the same on a work-for-hire basis under the terms and covenants agreed herein.</li>
    </ol>
  </div>
  
  <p class="legal-paragraph"><strong>NOW, THEREFORE, the parties agree as follows:</strong></p>
  
  <div class="legal-clause-heading">1. SCOPE OF WORK AND DELIVERABLES</div>
  <p class="legal-paragraph">The Freelancer shall execute the project described as: {{projectDescription}} and complete the scope of work: {{scopeOfWork}}. The Freelancer shall deliver the following items to the Client on or before {{completionDate}}:<br/>
  {{deliverables}}</p>
  
  <div class="legal-clause-heading">2. TIMELINE</div>
  <p class="legal-paragraph">The services shall commence on {{startDate}} and the final deliverables shall be submitted for review by the Freelancer on or before {{completionDate}}.</p>
  
  <div class="legal-clause-heading">3. COMPENSATION</div>
  <p class="legal-paragraph">The Client shall pay to the Freelancer a total fee of ₹{{projectFee}}/- (Rupees Only) for the successful completion of the services, which shall be disbursed as follows:<br/>
  {{paymentSchedule}}</p>
  
  <div class="legal-clause-heading">4. REVISIONS</div>
  <p class="legal-paragraph">The project fee includes up to {{revisionCount}} rounds of minor revisions to ensure compliance with the initial scope of work. Any major alterations or extra features shall be subject to extra rates.</p>
  
  <div class="legal-clause-heading">5. INTELLECTUAL PROPERTY RIGHTS</div>
  <p class="legal-paragraph">Upon full receipt of the project fee, all rights, title, and ownership of the completed work and deliverables shall be transferred to the Client. The Freelancer shall retain the right to showcase the work in their professional portfolio.</p>
  
  <div class="legal-clause-heading">6. INDEPENDENT CONTRACTOR STATUS</div>
  <p class="legal-paragraph">The Freelancer is engaged as an independent contractor. Nothing in this Agreement shall create an employer-employee relationship, partnership, or joint venture.</p>
  
  <div class="legal-clause-heading">7. GOVERNING LAW</div>
  <p class="legal-paragraph">This agreement shall be subject to the laws of India.</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>FIRST PARTY (CLIENT)</strong></p>
      {{client_signature}}
      <p class="legal-paragraph">Name: {{clientName}}</p>
    </div>
    <div class="legal-signature-block">
      <p class="legal-paragraph"><strong>SECOND PARTY (FREELANCER)</strong></p>
      {{freelancer_signature}}
      <p class="legal-paragraph">Name: {{freelancerName}}</p>
    </div>
  </div>
</div>`
  },
  {
    id: "payment_recovery_notice",
    title: "Payment Recovery Notice",
    category: "Notice",
    required_documents: [
      "Copy of unpaid Invoices / Work Orders",
      "Written reminders (Emails, WhatsApp messages, or registered letters)",
      "Bank Statement showing lack of credit/payment receipt"
    ],
    stampDuty: {
      required: false,
      displayHeader: "",
      topBlankSpace: "40px"
    },
    fields: [
      { name: "noticeDate", label: "Notice Execution Date", type: "date", required: true },
      { name: "recipientName", label: "Recipient (Debtor) Name", type: "text", placeholder: "e.g. Ramesh Chandra", required: true },
      { name: "recipientAddress", label: "Recipient Address", type: "text", placeholder: "e.g. Sector 5, Salt Lake, Kolkata, West Bengal", required: true },
      { name: "senderName", label: "Sender (Creditor) Name", type: "text", placeholder: "e.g. Vivek Mehta", required: true },
      { name: "senderAddress", label: "Sender Address", type: "text", placeholder: "e.g. Phase 2, Okhla Industrial Area, New Delhi", required: true },
      { name: "amountDue", label: "Outstanding Amount Due (INR)", type: "number", placeholder: "e.g. 125000", required: true },
      { name: "transactionDescription", label: "Transaction / Service Description", type: "textarea", placeholder: "e.g. Supply and installation of wooden office partitions at Kolkata office under purchase order PO-112.", required: true },
      { name: "invoiceReference", label: "Invoice / Reference Number", type: "text", placeholder: "e.g. INV-2025-059", required: true },
      { name: "dueDate", label: "Original Due Date", type: "date", required: true },
      { name: "paymentDeadline", label: "Deadline for Payment (Days)", type: "number", placeholder: "e.g. 15", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">LEGAL NOTICE FOR RECOVERY OF OUTSTANDING PAYMENT</div>
  
  <p class="legal-paragraph" style="text-align: right;"><strong>Date: {{noticeDate}}</strong></p>
  
  <p class="legal-paragraph"><strong>TO,</strong><br/>
  {{recipientName}}<br/>
  {{recipientAddress}}</p>
  
  <p class="legal-paragraph"><strong>Subject: Demand for payment of outstanding dues of ₹{{amountDue}}/- (Rupees Only).</strong></p>
  
  <p class="legal-paragraph">Sir/Madam,</p>
  
  <p class="legal-paragraph">Under instructions and authority from my client, {{senderName}}, having business premises at {{senderAddress}}, I hereby serve you with the following legal notice:</p>
  
  <p class="legal-paragraph">1. <strong>Transaction History:</strong> That you entered into a business transaction with my client for the purchase/commissioning of {{transactionDescription}} vide Invoice / Reference Number: {{invoiceReference}}.</p>
  
  <p class="legal-paragraph">2. <strong>Outstanding Liability:</strong> That as per the agreed terms, you were liable to pay the total sum of ₹{{amountDue}}/- (Rupees Only) which became due on {{dueDate}}. The deliverables were completed by my client to your full satisfaction.</p>
  
  <p class="legal-paragraph">3. <strong>Breach of Trust & Failure to Pay:</strong> That despite delivery of the goods/services and receipt of the invoice, you have failed to clear your liability. My client has sent multiple reminders, but you have deliberately neglected, avoided, and failed to discharge the debt.</p>
  
  <p class="legal-paragraph">4. <strong>Legal Demand:</strong> Therefore, you are hereby called upon to pay the outstanding amount of ₹{{amountDue}}/- along with interest at the rate of 18% per annum from the due date till actual realization, within {{paymentDeadline}} days of the receipt of this legal notice.</p>
  
  <p class="legal-paragraph">Please note that if you fail to comply with this notice, my client has authorized me to initiate appropriate civil and criminal legal proceedings against you, including filing a summary suit under Order XXXVII of the Civil Procedure Code (CPC), entirely at your cost and risk.</p>
  
  <p class="legal-paragraph">This notice is issued without prejudice to any other legal rights and remedies available to my client under the law.</p>
  
  <p class="legal-paragraph">Sincerely,</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>{{senderName}}</strong></p>
    </div>
  </div>
</div>`
  },
  {
    id: "resignation_letter",
    title: "Resignation Letter",
    category: "HR",
    required_documents: [
      "Company Issued ID Card Copy (Reference)",
      "Laptop/Asset Return checklist document (if applicable)"
    ],
    stampDuty: {
      required: false,
      displayHeader: "",
      topBlankSpace: "40px"
    },
    fields: [
      { name: "date", label: "Letter Submission Date", type: "date", required: true },
      { name: "managerName", label: "Reporting Manager / HR Head", type: "text", placeholder: "e.g. Ms. Priya Roy, HR Director", required: true },
      { name: "companyName", label: "Company Name", type: "text", placeholder: "e.g. Infosys Technologies Ltd.", required: true },
      { name: "companyAddress", label: "Company Address / Location", type: "text", placeholder: "e.g. Electronics City, Phase 1, Bangalore, Karnataka", required: true },
      { name: "designation", label: "Your Current Designation", type: "text", placeholder: "e.g. Senior Software Engineer", required: true },
      { name: "lastWorkingDay", label: "Requested Last Working Day", type: "date", required: true },
      { name: "employeeName", label: "Your Full Name", type: "text", placeholder: "e.g. Rohan Gupta", required: true },
      { name: "employeeId", label: "Employee ID Number", type: "text", placeholder: "e.g. EMP-2024-5541", required: true }
    ],
    template: `<div class="legal-document">
  <div class="legal-title">RESIGNATION LETTER</div>
  
  <p class="legal-paragraph" style="text-align: right;"><strong>Date: {{date}}</strong></p>
  
  <p class="legal-paragraph">To,<br/>
  <strong>{{managerName}}</strong><br/>
  {{companyName}}<br/>
  {{companyAddress}}</p>
  
  <p class="legal-paragraph"><strong>Subject: Formal Notice of Resignation from the position of {{designation}}.</strong></p>
  
  <p class="legal-paragraph">Dear Sir/Madam,</p>
  
  <p class="legal-paragraph">Please accept this letter as formal notification that I, {{employeeName}} (Employee ID: {{employeeId}}), am resigning from my position as {{designation}} at {{companyName}}.</p>
  
  <p class="legal-paragraph">As per the terms of my employment agreement, I am serving my notice period, and request that my last working day with the organization be {{lastWorkingDay}}.</p>
  
  <p class="legal-paragraph">I am sincerely grateful for the opportunities I have had during my tenure with the company. I appreciate the guidance, support, and professional growth I have experienced here.</p>
  
  <p class="legal-paragraph">During my remaining time, I commit to ensuring a smooth and systematic transition of my duties. I will complete my pending projects and assist in handing over all responsibilities, assets, and documentation to my designated successor.</p>
  
  <p class="legal-paragraph">I request you to kindly clear my outstanding dues and issue my experience certificate and relief letter upon the completion of my last working day.</p>
  
  <p class="legal-paragraph">Thank you once again for your support.</p>
  
  <p class="legal-paragraph">Yours sincerely,</p>
  
  <div class="legal-signature-section">
    <div class="legal-signature-block">
      {{signature_image}}
      <p class="legal-paragraph"><strong>{{employeeName}}</strong><br/>
      Employee ID: {{employeeId}}</p>
    </div>
  </div>
</div>`
  }
];
