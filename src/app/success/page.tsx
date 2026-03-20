import { lemonLawData } from "@/lib/lemon-law-data";
import { manufacturerData } from "@/lib/manufacturer-data";

interface SuccessPageProps {
  searchParams: Promise<{ [key: string]: string | undefined }>;
}

interface SessionMetadata {
  stateCode?: string;
  vehicleYear?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  purchaseDate?: string;
  isNew?: string;
  defectCategory?: string;
  repairAttempts?: string;
  daysOutOfService?: string;
  isUnsafe?: string;
  analysisStatus?: string;
}

async function getSessionData(sessionId: string): Promise<SessionMetadata | null> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;

  try {
    const Stripe = require("stripe");
    const stripe = new Stripe(key);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return session.metadata as SessionMetadata;
  } catch {
    return null;
  }
}

function formatDate(dateStr: string | undefined) {
  if (!dateStr) return "N/A";
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function addMonths(dateStr: string, months: number): string {
  if (!dateStr) return "N/A";
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return "N/A";
  d.setMonth(d.getMonth() + months);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export default async function SuccessPage({ searchParams }: SuccessPageProps) {
  const params = await searchParams;
  const sessionId = params.session_id;
  const isDemo = params.demo === "1";

  let meta: SessionMetadata = {};

  if (sessionId) {
    const data = await getSessionData(sessionId);
    if (data) meta = data;
  }

  // Demo / direct URL params fallback
  if (isDemo || Object.keys(meta).length === 0) {
    meta = {
      stateCode: params.state || "CA",
      vehicleYear: params.year || "2022",
      vehicleMake: params.make || "Toyota",
      vehicleModel: params.model || "Camry",
      purchaseDate: params.purchaseDate || "2022-01-15",
      isNew: "true",
      defectCategory: params.defectCategory || "Engine / Transmission",
      repairAttempts: params.repairAttempts || "4",
      daysOutOfService: params.daysOutOfService || "35",
      isUnsafe: "false",
      analysisStatus: params.status || "LIKELY_QUALIFIES",
    };
  }

  const stateCode = meta.stateCode || "CA";
  const stateData = lemonLawData[stateCode];
  const vehicleYear = meta.vehicleYear || "";
  const vehicleMake = meta.vehicleMake || "";
  const vehicleModel = meta.vehicleModel || "";
  const purchaseDate = meta.purchaseDate || "";
  const defectCategory = meta.defectCategory || "vehicle defect";
  const repairAttempts = parseInt(meta.repairAttempts || "0");
  const daysOutOfService = parseInt(meta.daysOutOfService || "0");
  const isNew = meta.isNew !== "false";

  const vehicleLabel = [vehicleYear, vehicleMake, vehicleModel].filter(Boolean).join(" ");
  const manufacturer = manufacturerData[vehicleMake] || manufacturerData[Object.keys(manufacturerData).find((k) => k.toLowerCase() === vehicleMake.toLowerCase()) || ""] || null;

  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const solDeadline = stateData ? addMonths(purchaseDate, stateData.solMonths) : "N/A";
  const presumptionDeadline = stateData ? addMonths(purchaseDate, 24) : "N/A";

  if (!stateData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8">
          <div className="text-5xl mb-4">🍋</div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Thank You for Your Purchase!</h1>
          <p className="text-gray-600">We couldn&apos;t load your state data. Please contact support.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 print:bg-white">
      {/* Print header */}
      <div className="hidden print:block border-b-2 border-gray-800 pb-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">🍋 LemonCheck — Complete Claim Package</h1>
            <p className="text-sm text-gray-600">Generated: {today} | {vehicleLabel || "Vehicle"} | {stateData.state}</p>
          </div>
          <div className="text-right text-xs text-gray-500">
            <div>CONFIDENTIAL</div>
            <div>LemonCheck.com</div>
          </div>
        </div>
      </div>

      {/* Screen header */}
      <header className="no-print" style={{ background: "linear-gradient(135deg, #1a1a2e, #252547)" }}>
        <div className="max-w-4xl mx-auto px-4 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🍋</span>
            <span className="text-white font-bold text-xl">LemonCheck</span>
          </div>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-lg text-sm font-medium transition border border-white/20"
          >
            🖨️ Print Package
          </button>
        </div>
      </header>

      {/* Success banner */}
      <div className="no-print" style={{ background: "linear-gradient(90deg, #16a34a, #15803d)" }}>
        <div className="max-w-4xl mx-auto px-4 py-4 text-center text-white">
          <div className="font-bold text-lg">✓ Purchase Complete — Your Claim Package Is Ready</div>
          <div className="text-sm text-green-100 mt-0.5">Bookmark this page or print it now. All 7 documents are below.</div>
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 py-10 space-y-8 print:space-y-6">

        {/* Overview card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100" style={{ background: "linear-gradient(90deg, #1a1a2e, #252547)" }}>
            <h2 className="text-white font-bold text-lg">Your Lemon Law Claim Summary</h2>
            <p className="text-white/60 text-sm">{vehicleLabel} · {stateData.state}</p>
          </div>
          <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div>
              <div className="text-gray-500 text-xs font-semibold uppercase mb-1">Vehicle</div>
              <div className="font-semibold text-gray-900">{vehicleLabel || "—"}</div>
            </div>
            <div>
              <div className="text-gray-500 text-xs font-semibold uppercase mb-1">Purchase Date</div>
              <div className="font-semibold text-gray-900">{formatDate(purchaseDate)}</div>
            </div>
            <div>
              <div className="text-gray-500 text-xs font-semibold uppercase mb-1">State Statute</div>
              <div className="font-semibold text-gray-900">{stateData.statute}</div>
            </div>
            <div>
              <div className="text-gray-500 text-xs font-semibold uppercase mb-1">Filing Deadline</div>
              <div className="font-semibold text-red-700">{solDeadline}</div>
            </div>
          </div>
        </div>

        {/* Document 1: Demand Letter */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden print-break">
          <div className="px-6 py-4 bg-[#1a1a2e] flex items-center justify-between">
            <div>
              <span className="text-[#d4a017] text-xs font-bold uppercase tracking-wider">Document 1 of 7</span>
              <h3 className="text-white font-bold text-lg">Demand Letter Template</h3>
            </div>
            <span className="text-3xl">📄</span>
          </div>
          <div className="p-6">
            <div className="border border-gray-300 rounded-lg p-6 font-mono text-sm leading-relaxed bg-gray-50 print:border-gray-400">
              <div className="mb-4 text-right text-gray-600">
                <div>[Your Name]</div>
                <div>[Your Address]</div>
                <div>[City, State, ZIP]</div>
                <div>{today}</div>
              </div>

              <div className="mb-4">
                {manufacturer ? (
                  <>
                    <div className="font-semibold">{manufacturer.claimsDepartment}</div>
                    {manufacturer.lemonLawAddress.split("\n").map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                  </>
                ) : (
                  <>
                    <div>[Manufacturer Name] Customer Care / Lemon Law Department</div>
                    <div>[Manufacturer Address]</div>
                  </>
                )}
              </div>

              <div className="mb-4">
                <strong>RE: FORMAL DEMAND FOR RELIEF UNDER {stateData.state.toUpperCase()} LEMON LAW</strong>
                <br />
                <strong>Vehicle: {vehicleLabel || "[Year] [Make] [Model]"} (VIN: [YOUR VIN])</strong>
                <br />
                <strong>Purchase Date: {formatDate(purchaseDate)}</strong>
              </div>

              <p className="mb-3">Dear {manufacturer ? manufacturer.claimsDepartment : "[Manufacturer] Customer Care"}:</p>

              <p className="mb-3">
                I am writing to formally notify you that the above-referenced vehicle fails to conform to
                applicable express warranties and demands relief under the <strong>{stateData.statuteName}</strong>{" "}
                (<strong>{stateData.statute}</strong>).
              </p>

              <p className="mb-3">
                The vehicle was purchased {isNew ? "new" : "used"} on {formatDate(purchaseDate)} from [Dealer Name],
                located at [Dealer Address]. Since purchase, the vehicle has experienced a substantial defect
                in the <strong>{defectCategory}</strong> that has materially impaired the vehicle&apos;s use,
                value, and/or safety.
              </p>

              <p className="mb-3">
                Despite <strong>{repairAttempts} repair attempt{repairAttempts !== 1 ? "s" : ""}</strong> by
                your authorized dealer(s), the defect has not been corrected. The vehicle has been out of
                service for a total of <strong>{daysOutOfService} days</strong> for warranty repairs related
                to this defect.
              </p>

              <p className="mb-3">
                Under {stateData.statute}, a defect that cannot be repaired after {stateData.repairAttemptsThreshold} or
                more attempts (or {stateData.daysOutOfServiceThreshold} or more days out of service) creates a
                presumption that the vehicle is a &quot;lemon.&quot; My vehicle meets this standard.
              </p>

              <p className="mb-3">
                <strong>I hereby demand that you, within 30 days of receipt of this letter:</strong>
              </p>
              <ol className="list-decimal pl-5 mb-3 space-y-1">
                <li>Accept return of the vehicle and provide a <strong>full refund</strong> of the purchase price,
                all taxes, registration fees, and incidental damages; OR</li>
                <li>Provide a <strong>replacement vehicle</strong> of comparable or better value; OR</li>
                <li>Provide a <strong>written settlement offer</strong> satisfactory to resolve this matter.</li>
              </ol>

              <p className="mb-3">
                Available remedies under {stateData.statute} include: {stateData.remedies.join(", ")}.
                {stateData.arbitrationRequired
                  ? ` Note that ${stateData.state} requires arbitration through ${stateData.arbitrationBody} before litigation.`
                  : ""
                }
              </p>

              <p className="mb-3">
                I am prepared to pursue all available remedies, including arbitration and litigation, if this
                matter is not resolved promptly. I reserve all rights under state and federal law, including
                the Magnuson-Moss Warranty Act (15 U.S.C. §§ 2301 et seq.).
              </p>

              <p className="mb-4">
                Please respond in writing to the address above within <strong>30 days</strong>.
              </p>

              <div>
                <p>Sincerely,</p>
                <br />
                <p>[Your Signature]</p>
                <p>[Your Printed Name]</p>
                <p>[Your Phone Number]</p>
                <p>[Your Email Address]</p>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-300">
                <p className="font-semibold">Enclosures:</p>
                <ul className="list-disc pl-5 mt-1 space-y-0.5">
                  <li>Copies of all repair orders (dates, descriptions, authorized dealer signatures)</li>
                  <li>Copy of original purchase contract / bill of sale</li>
                  <li>Copy of warranty documentation</li>
                  <li>Repair documentation worksheet (enclosed)</li>
                </ul>
              </div>
            </div>

            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
              <strong>How to send this letter:</strong> Print, sign, and send via <strong>Certified Mail with Return Receipt Requested</strong>. Keep the green card when it comes back — it&apos;s proof of delivery. Also email a copy to {manufacturer?.email || "the manufacturer&apos;s customer service email"}.
            </div>
          </div>
        </section>

        {/* Document 2: Manufacturer Contact */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 bg-[#1a1a2e] flex items-center justify-between">
            <div>
              <span className="text-[#d4a017] text-xs font-bold uppercase tracking-wider">Document 2 of 7</span>
              <h3 className="text-white font-bold text-lg">Manufacturer Contact Directory</h3>
            </div>
            <span className="text-3xl">📞</span>
          </div>
          <div className="p-6">
            {manufacturer ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    { label: "Manufacturer", value: manufacturer.parent },
                    { label: "Lemon Law / Claims Department", value: manufacturer.claimsDepartment },
                    { label: "Customer Care Phone", value: manufacturer.customerCarePhone },
                    { label: "Arbitration Program", value: manufacturer.arbitrationProgram },
                    { label: "Email", value: manufacturer.email },
                    { label: "Website", value: manufacturer.websiteUrl },
                  ].map((item) => (
                    <div key={item.label} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="text-xs text-gray-500 font-semibold uppercase mb-1">{item.label}</div>
                      <div className="text-sm font-medium text-gray-900">{item.value}</div>
                    </div>
                  ))}
                </div>

                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="text-xs text-gray-500 font-semibold uppercase mb-2">Lemon Law Claims Mailing Address</div>
                  <div className="text-sm font-medium text-gray-900 whitespace-pre-line">{manufacturer.lemonLawAddress}</div>
                </div>
              </div>
            ) : (
              <div className="text-gray-600 text-sm">
                <p>Contact information for {vehicleMake || "your manufacturer"} was not found in our database. Please visit the manufacturer&apos;s official website or call their customer service line to obtain the correct lemon law claims address.</p>
                <p className="mt-2">Always send your demand letter via <strong>certified mail</strong> and keep a copy of everything.</p>
              </div>
            )}

            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
              <strong>Important:</strong> Send your demand letter to the Lemon Law / Customer Care department specifically. Using the correct address ensures your claim is routed properly and your SOL protection is preserved.
            </div>
          </div>
        </section>

        {/* Document 3: Repair Documentation Worksheet */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden print-break">
          <div className="px-6 py-4 bg-[#1a1a2e] flex items-center justify-between">
            <div>
              <span className="text-[#d4a017] text-xs font-bold uppercase tracking-wider">Document 3 of 7</span>
              <h3 className="text-white font-bold text-lg">Repair Documentation Worksheet</h3>
            </div>
            <span className="text-3xl">🔧</span>
          </div>
          <div className="p-6">
            <p className="text-sm text-gray-600 mb-4">
              Fill in this worksheet from your repair orders. You&apos;ll need this information for your demand letter and any arbitration proceedings. Each repair visit should have a corresponding dealer invoice.
            </p>

            <div className="mb-4">
              <div className="font-semibold text-gray-800 mb-2">Vehicle Information</div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: "Year / Make / Model", value: vehicleLabel || "___________________" },
                  { label: "VIN (Vehicle ID Number)", value: "___________________" },
                  { label: "License Plate", value: "___________________" },
                  { label: "Purchase Date", value: formatDate(purchaseDate) },
                  { label: "Purchase Price", value: "$___________________" },
                  { label: "Dealer Name", value: "___________________" },
                  { label: "Mileage at Purchase", value: "___________________" },
                  { label: "Current Mileage", value: "___________________" },
                ].map((item) => (
                  <div key={item.label} className="bg-gray-50 border border-gray-200 rounded p-2">
                    <div className="text-xs text-gray-500">{item.label}</div>
                    <div className="text-sm font-medium text-gray-800 mt-0.5">{item.value}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="font-semibold text-gray-800 mb-2">Repair Visit Log</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#1a1a2e] text-white">
                    {["#", "Date In", "Date Out", "Days", "Mileage In", "Dealer Name", "Complaint Description", "Work Performed", "RO Number", "Fixed?"].map((h) => (
                      <th key={h} className="px-2 py-2 text-left font-semibold border border-[#252547]">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 6 }, (_, i) => (
                    <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                      <td className="px-2 py-3 border border-gray-200 text-center font-bold text-gray-500">{i + 1}</td>
                      {Array.from({ length: 9 }, (_, j) => (
                        <td key={j} className="px-2 py-3 border border-gray-200 text-gray-300">____________</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-gray-100 font-bold">
                    <td colSpan={3} className="px-2 py-2 border border-gray-200 text-xs">TOTALS</td>
                    <td className="px-2 py-2 border border-gray-200 text-xs">_______ total days</td>
                    <td colSpan={6} className="px-2 py-2 border border-gray-200 text-xs">_______ total repair visits</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            <p className="text-xs text-gray-500 mt-2">* Attach photocopies of all repair orders. Keep originals in a safe place.</p>
          </div>
        </section>

        {/* Document 4: State Filing Guide */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 bg-[#1a1a2e] flex items-center justify-between">
            <div>
              <span className="text-[#d4a017] text-xs font-bold uppercase tracking-wider">Document 4 of 7</span>
              <h3 className="text-white font-bold text-lg">{stateData.state} State Filing Guide</h3>
            </div>
            <span className="text-3xl">📋</span>
          </div>
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="text-xs text-blue-600 font-bold uppercase mb-1">State Statute</div>
                <div className="font-bold text-blue-900">{stateData.statute}</div>
                <div className="text-sm text-blue-700 mt-1">{stateData.statuteName}</div>
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <div className="text-xs text-gray-500 font-bold uppercase mb-1">Consumer Protection Agency</div>
                <div className="font-bold text-gray-900 text-sm">{stateData.consumerProtectionAgency}</div>
                <div className="text-sm text-gray-600 mt-1">{stateData.agencyPhone}</div>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-800 mb-3">Step-by-Step Filing Process</h4>
              <ol className="space-y-3">
                {[
                  {
                    step: "1",
                    title: "Document Everything",
                    desc: `Gather all repair orders, correspondence, purchase contract, and warranty documents. Complete the Repair Documentation Worksheet (Document 3).`,
                  },
                  {
                    step: "2",
                    title: "Send Written Notice to Manufacturer",
                    desc: stateData.manufacturerNoticeRequired
                      ? `${stateData.state} REQUIRES written notice to the manufacturer before filing. Send the Demand Letter (Document 1) via certified mail. Allow 30 days for response.`
                      : `Written notice is not legally required in ${stateData.state}, but it is strongly recommended. Sending the Demand Letter (Document 1) creates a paper trail and often prompts faster resolution.`,
                  },
                  {
                    step: "3",
                    title: stateData.arbitrationRequired ? "File for Arbitration (Required)" : "Consider Arbitration or File in Court",
                    desc: stateData.arbitrationRequired
                      ? `${stateData.state} requires arbitration through ${stateData.arbitrationBody} before you can file a lawsuit. Filing fee: ${stateData.filingFee}. Contact the arbitration body to obtain forms.`
                      : `${stateData.state} does not require pre-suit arbitration. You may file directly in court OR voluntarily use ${stateData.arbitrationBody}. Arbitration is typically faster and cheaper.`,
                  },
                  {
                    step: "4",
                    title: "Attend Arbitration Hearing",
                    desc: "Present your repair documentation, demand letter, and this claim package. Be concise and factual. Bring your completed Repair Documentation Worksheet.",
                  },
                  {
                    step: "5",
                    title: "Enforce Award or File Lawsuit",
                    desc: "If arbitration is resolved in your favor, the manufacturer must comply. If arbitration fails or you choose to proceed to court, consult a lemon law attorney. Many work on contingency.",
                  },
                ].map((item) => (
                  <li key={item.step} className="flex gap-4">
                    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-[#1a1a2e] text-[#d4a017] text-sm font-bold flex items-center justify-center">
                      {item.step}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-800 text-sm">{item.title}</div>
                      <div className="text-sm text-gray-600 mt-0.5">{item.desc}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-sm space-y-2">
              <h4 className="font-bold text-gray-800">Key {stateData.state} Thresholds</h4>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Repair Attempts Required", value: `${stateData.repairAttemptsThreshold}+` },
                  { label: "Safety Defect Threshold", value: stateData.safetyDefectAttemptsThreshold !== null ? `${stateData.safetyDefectAttemptsThreshold}+ attempt(s)` : "Same as above" },
                  { label: "Days Out of Service", value: `${stateData.daysOutOfServiceThreshold}+` },
                  { label: "Presumption Period", value: stateData.presumptionPeriod },
                  { label: "Statute of Limitations", value: `${stateData.solMonths} months` },
                  { label: "Covers Used Vehicles", value: stateData.coversUsed ? "Yes" : "No" },
                  { label: "Arbitration Program", value: stateData.arbitrationBody },
                  { label: "Filing Fee", value: stateData.filingFee },
                ].map((item) => (
                  <div key={item.label} className="bg-white border border-gray-200 rounded p-2">
                    <div className="text-xs text-gray-500">{item.label}</div>
                    <div className="font-semibold text-gray-900 text-sm">{item.value}</div>
                  </div>
                ))}
              </div>
              {stateData.notes && (
                <div className="pt-2 border-t border-gray-200 text-xs text-gray-600">
                  <strong>State-Specific Notes:</strong> {stateData.notes}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Document 5: Evidence Checklist */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden print-break">
          <div className="px-6 py-4 bg-[#1a1a2e] flex items-center justify-between">
            <div>
              <span className="text-[#d4a017] text-xs font-bold uppercase tracking-wider">Document 5 of 7</span>
              <h3 className="text-white font-bold text-lg">Evidence Checklist</h3>
            </div>
            <span className="text-3xl">✅</span>
          </div>
          <div className="p-6">
            <p className="text-sm text-gray-600 mb-4">Check off each item as you gather it. Bring everything to your arbitration hearing.</p>
            {[
              {
                category: "Purchase Documents",
                items: [
                  "Original purchase contract / bill of sale with price breakdown",
                  "Financing documents (loan agreement or lease contract)",
                  "Trade-in documentation (if applicable)",
                  "Extended warranty or service contract (if purchased)",
                  "Registration documents",
                ],
              },
              {
                category: "Warranty Documentation",
                items: [
                  "Manufacturer's warranty booklet",
                  "Warranty start date confirmation",
                  "Any warranty extension letters from manufacturer",
                  "Recall notices or Technical Service Bulletins (TSBs) for your vehicle",
                ],
              },
              {
                category: "Repair Records",
                items: [
                  "All dealer repair orders (front and back) — at least one per visit",
                  "Parts invoices for any defect-related repairs",
                  "Any written estimates given before repairs",
                  "Loaner car records or rental receipts during repairs",
                  "Any written communications from the dealer about the defect",
                ],
              },
              {
                category: "Correspondence",
                items: [
                  "Certified mail receipt for your demand letter to manufacturer",
                  "USPS green return receipt card (proof of delivery)",
                  "Any written responses from the manufacturer",
                  "Email correspondence with manufacturer or dealer",
                  "Notes from phone calls (date, time, who you spoke with, what was said)",
                ],
              },
              {
                category: "Supporting Evidence",
                items: [
                  "Photographs or videos of the defect (dated if possible)",
                  "Witness statements from passengers who experienced the problem",
                  "Any independent mechanic inspections or reports",
                  "News articles or NHTSA complaints about your vehicle model issue",
                  "Diary/journal of defect occurrences (date, description, mileage)",
                ],
              },
              {
                category: "Financial Impact Documents",
                items: [
                  "Rental car receipts during repair periods",
                  "Towing receipts",
                  "Lost wages documentation (if applicable)",
                  "Out-of-pocket repair costs paid by you",
                  "Any diminished value appraisals",
                ],
              },
            ].map((section) => (
              <div key={section.category} className="mb-5">
                <h4 className="font-bold text-gray-800 text-sm mb-2 pb-1 border-b border-gray-200">{section.category}</h4>
                <ul className="space-y-1.5">
                  {section.items.map((item) => (
                    <li key={item} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-0.5 flex-shrink-0 w-4 h-4 border-2 border-gray-400 rounded print:border-gray-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Document 6: Timeline Tracker */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 bg-[#1a1a2e] flex items-center justify-between">
            <div>
              <span className="text-[#d4a017] text-xs font-bold uppercase tracking-wider">Document 6 of 7</span>
              <h3 className="text-white font-bold text-lg">Timeline &amp; Deadline Tracker</h3>
            </div>
            <span className="text-3xl">📅</span>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {[
                {
                  date: formatDate(purchaseDate),
                  label: "Vehicle Purchase Date",
                  desc: "Start of lemon law eligibility period.",
                  type: "milestone",
                },
                {
                  date: today,
                  label: "Today",
                  desc: "Date this claim package was generated.",
                  type: "today",
                },
                {
                  date: `Within 30 days of today`,
                  label: "Deadline: Manufacturer Response",
                  desc: "Manufacturer should respond to your demand letter within 30 days. If no response, proceed to arbitration.",
                  type: "action",
                },
                {
                  date: presumptionDeadline,
                  label: `End of Presumption Period (est.)`,
                  desc: `${stateData.presumptionPeriod} from purchase date. Defects should be reported within this period to get the statutory presumption in your favor.`,
                  type: "deadline",
                },
                {
                  date: solDeadline,
                  label: `Statute of Limitations Deadline`,
                  desc: `${stateData.solMonths}-month deadline to file your claim. This is the HARD DEADLINE — missing it may bar your claim forever.`,
                  type: "critical",
                },
              ].map((item) => (
                <div key={item.label} className={`flex gap-4 p-3 rounded-lg border ${
                  item.type === "critical" ? "bg-red-50 border-red-200" :
                  item.type === "deadline" ? "bg-amber-50 border-amber-200" :
                  item.type === "today" ? "bg-blue-50 border-blue-200" :
                  item.type === "action" ? "bg-green-50 border-green-200" :
                  "bg-gray-50 border-gray-200"
                }`}>
                  <div className={`flex-shrink-0 w-3 h-3 rounded-full mt-1 ${
                    item.type === "critical" ? "bg-red-500" :
                    item.type === "deadline" ? "bg-amber-500" :
                    item.type === "today" ? "bg-blue-500" :
                    item.type === "action" ? "bg-green-500" :
                    "bg-gray-400"
                  }`} />
                  <div>
                    <div className="font-bold text-gray-800 text-sm">{item.label}</div>
                    <div className={`text-sm font-semibold ${
                      item.type === "critical" ? "text-red-700" :
                      item.type === "deadline" ? "text-amber-700" :
                      item.type === "today" ? "text-blue-700" :
                      "text-gray-600"
                    }`}>{item.date}</div>
                    <div className="text-xs text-gray-600 mt-0.5">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
              <strong>CRITICAL:</strong> The statute of limitations for {stateData.state} is <strong>{stateData.solMonths} months</strong>.
              Do not miss this deadline. Once it passes, you permanently lose your lemon law rights.
              Consult a lemon law attorney immediately if you are within 60 days of this deadline.
            </div>
          </div>
        </section>

        {/* Document 7: Arbitration Prep Guide */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden print-break">
          <div className="px-6 py-4 bg-[#1a1a2e] flex items-center justify-between">
            <div>
              <span className="text-[#d4a017] text-xs font-bold uppercase tracking-wider">Document 7 of 7</span>
              <h3 className="text-white font-bold text-lg">Arbitration Preparation Guide</h3>
            </div>
            <span className="text-3xl">⚖️</span>
          </div>
          <div className="p-6 space-y-5">
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800">
              <strong>Your arbitration program:</strong> {stateData.arbitrationBody}
              {stateData.arbitrationRequired ? " (Required before filing a lawsuit in " + stateData.state + ")" : " (Voluntary — you may also file directly in court)"}
            </div>

            <div>
              <h4 className="font-bold text-gray-800 mb-3">What to Expect at Arbitration</h4>
              <div className="space-y-3 text-sm text-gray-700">
                <p>Lemon law arbitration is an informal hearing — not a courtroom. An independent arbitrator hears both sides and issues a decision. The process typically takes 2–3 hours.</p>
                <p>You will present your case first, followed by the manufacturer&apos;s representative. The arbitrator may ask questions of both parties.</p>
                <p>In most states, the arbitrator&apos;s decision is <strong>binding on the manufacturer</strong> but <strong>not on you</strong> — meaning you can still go to court if you disagree with the outcome.</p>
              </div>
            </div>

            <div>
              <h4 className="font-bold text-gray-800 mb-3">How to Present Your Case Effectively</h4>
              <ul className="space-y-2 text-sm text-gray-700">
                {[
                  "Organize your repair orders chronologically — the arbitrator needs to see the pattern of repeated failures.",
                  "Bring two copies of everything: one for you, one for the arbitrator (the manufacturer will have their own).",
                  "Focus on facts, dates, and numbers. How many repair attempts? How many days? What exactly was wrong each time?",
                  "Stick to the defect covered by the lemon law. Don't bring up unrelated complaints — it dilutes your case.",
                  "If available, bring the repair documentation worksheet (Document 3) filled out completely.",
                  "Be professional and calm. Arbitrators respond better to organized, factual presentations than emotional arguments.",
                  "Reference the specific statute: '" + stateData.statute + "' — it shows you know your rights.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-[#d4a017] font-bold mt-0.5">→</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-bold text-gray-800 mb-3">Common Manufacturer Defenses (and How to Counter Them)</h4>
              <div className="space-y-3">
                {[
                  {
                    defense: '"The defect was caused by owner abuse or neglect."',
                    counter: "Counter with maintenance records showing proper care. Ask the dealer if they made any notations about abuse on repair orders. If there are none, point this out.",
                  },
                  {
                    defense: '"We fixed it — the problem is resolved now."',
                    counter: "Emphasize that the statutory threshold has already been met. The law creates a presumption once the threshold is crossed — subsequent repairs don't undo that.",
                  },
                  {
                    defense: '"The defect didn\'t substantially impair the vehicle\'s use, value, or safety."',
                    counter: "Document how the defect affected you: Were you unable to drive it? Did you need a rental? Did it cause a safety concern? Any out-of-pocket costs? These demonstrate substantial impairment.",
                  },
                  {
                    defense: '"You didn\'t give us a reasonable number of repair attempts."',
                    counter: "Show repair orders proving each attempt. If the manufacturer's dealers are in your state and authorized to make warranty repairs, those count.",
                  },
                  {
                    defense: '"The problem is cosmetic, not substantial."',
                    counter: "Look up your state's definition of 'substantial impairment' in " + stateData.statute + ". Many states define it broadly. Cosmetic issues (paint, etc.) may still qualify in some states.",
                  },
                ].map((item) => (
                  <div key={item.defense} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                    <div className="text-sm font-semibold text-red-700 mb-1">Manufacturer Says: {item.defense}</div>
                    <div className="text-sm text-green-800"><strong>Your Response:</strong> {item.counter}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#1a1a2e] rounded-xl p-5 text-white">
              <h4 className="font-bold text-[#d4a017] mb-3">When to Get an Attorney</h4>
              <ul className="space-y-1.5 text-sm text-white/80">
                {[
                  "The manufacturer denies your claim in arbitration",
                  "You are within 90 days of your statute of limitations",
                  "The defect has caused a serious accident or injury",
                  "Your claim value exceeds $25,000",
                  "The manufacturer has delayed or obstructed your claim",
                  "You don't have repair documentation (an attorney may be able to obtain it)",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-[#d4a017]">•</span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-white/50 mt-3">Most lemon law attorneys work on contingency — no upfront cost. Under many state laws and the federal Magnuson-Moss Warranty Act, the manufacturer may be required to pay your attorney&apos;s fees if you win.</p>
            </div>
          </div>
        </section>

        {/* Print footer */}
        <div className="no-print text-center py-6 border-t border-gray-200">
          <p className="text-gray-500 text-sm mb-4">Save this page — you&apos;ll need it throughout your claim process.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold text-sm transition hover:opacity-90"
              style={{ background: "linear-gradient(90deg, #1a1a2e, #252547)" }}
            >
              🖨️ Print Complete Package
            </button>
            <a
              href="/"
              className="flex items-center gap-2 px-6 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition"
            >
              ← Back to Home
            </a>
          </div>
        </div>

        <div className="no-print text-center text-xs text-gray-400 pb-8">
          <p>LemonCheck is an informational tool and does not constitute legal advice.</p>
          <p>For complex cases, consult a licensed lemon law attorney in {stateData.state}.</p>
        </div>
      </main>
    </div>
  );
}
