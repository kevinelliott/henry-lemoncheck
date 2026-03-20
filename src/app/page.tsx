"use client";

import { useState, useRef } from "react";
import { ALL_STATES } from "@/lib/lemon-law-data";
import { COMMON_MAKES } from "@/lib/manufacturer-data";
import {
  analyzeCase,
  AnalysisInput,
  AnalysisResult,
  VehicleInfo,
  ProblemHistory,
  DocumentationInfo,
} from "@/lib/analysis";

const DEFECT_CATEGORIES = [
  "Engine / Transmission",
  "Electrical System",
  "Brakes / Steering",
  "Body / Paint",
  "Safety Systems (Airbags, ABS, etc.)",
  "Air Conditioning / Heat",
  "Suspension",
  "Fuel System",
  "Other",
];

const CURRENT_YEAR = new Date().getFullYear();
const VEHICLE_YEARS = Array.from({ length: 15 }, (_, i) => CURRENT_YEAR - i);

// --- Sub-components ---

function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-8" role="progressbar" aria-valuenow={current} aria-valuemin={1} aria-valuemax={total}>
      {Array.from({ length: total }, (_, i) => i + 1).map((step) => (
        <div key={step} className="flex items-center">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
              step < current
                ? "bg-[#d4a017] text-[#1a1a2e]"
                : step === current
                ? "bg-[#1a1a2e] text-[#d4a017] ring-2 ring-[#d4a017]"
                : "bg-gray-200 text-gray-500"
            }`}
          >
            {step < current ? "✓" : step}
          </div>
          {step < total && (
            <div
              className={`w-12 h-0.5 mx-1 transition-all ${
                step < current ? "bg-[#d4a017]" : "bg-gray-200"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: "LIKELY_QUALIFIES" | "POSSIBLY_QUALIFIES" | "MAY_NOT_QUALIFY" }) {
  const config = {
    LIKELY_QUALIFIES: {
      bg: "bg-green-100",
      text: "text-green-800",
      border: "border-green-300",
      dot: "bg-green-500",
      label: "LIKELY QUALIFIES",
    },
    POSSIBLY_QUALIFIES: {
      bg: "bg-yellow-100",
      text: "text-yellow-800",
      border: "border-yellow-300",
      dot: "bg-yellow-500",
      label: "POSSIBLY QUALIFIES",
    },
    MAY_NOT_QUALIFY: {
      bg: "bg-red-100",
      text: "text-red-800",
      border: "border-red-300",
      dot: "bg-red-500",
      label: "MAY NOT QUALIFY",
    },
  };
  const c = config[status];
  return (
    <span className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold border ${c.bg} ${c.text} ${c.border}`}>
      <span className={`w-2 h-2 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

function CheckItem({ label, met, detail }: { label: string; met: boolean; detail: string }) {
  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${met ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
      <span className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold ${met ? "bg-green-500 text-white" : "bg-red-500 text-white"}`}>
        {met ? "✓" : "✗"}
      </span>
      <div>
        <div className={`text-sm font-semibold ${met ? "text-green-800" : "text-red-800"}`}>{label}</div>
        <div className={`text-sm mt-0.5 ${met ? "text-green-700" : "text-red-700"}`}>{detail}</div>
      </div>
    </div>
  );
}

// --- Main Page ---

export default function Home() {
  const [step, setStep] = useState(1);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const resultsRef = useRef<HTMLDivElement>(null);

  const [vehicleInfo, setVehicleInfo] = useState<VehicleInfo>({
    stateCode: "",
    vehicleYear: "",
    vehicleMake: "",
    vehicleModel: "",
    purchaseDate: "",
    currentMileage: "",
    isNew: true,
  });

  const [problemHistory, setProblemHistory] = useState<ProblemHistory>({
    defectCategory: "",
    defectDescription: "",
    repairAttempts: 1,
    daysOutOfService: 0,
    isUnsafe: false,
  });

  const [documentation, setDocumentation] = useState<DocumentationInfo>({
    hasRepairReceipts: false,
    notifiedManufacturer: false,
    underWarranty: true,
  });

  function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    setStep(2);
  }

  function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    setStep(3);
  }

  function handleStep3Submit(e: React.FormEvent) {
    e.preventDefault();
    setIsAnalyzing(true);

    // Simulate brief analysis delay for UX
    setTimeout(() => {
      try {
        const input: AnalysisInput = { vehicleInfo, problemHistory, documentation };
        const analysisResult = analyzeCase(input);
        setResult(analysisResult);
        setIsAnalyzing(false);
        setStep(4);

        // Scroll to results
        setTimeout(() => {
          resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 100);
      } catch {
        setIsAnalyzing(false);
      }
    }, 1200);
  }

  async function handlePurchase() {
    if (!result) return;
    setCheckoutLoading(true);
    setCheckoutError("");

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleInfo,
          problemHistory,
          analysisStatus: result.status,
          stateCode: vehicleInfo.stateCode,
        }),
      });

      const data = await response.json();

      if (data.url) {
        window.location.href = data.url;
      } else if (data.demoMode) {
        // Demo mode: navigate to success with session simulation
        window.location.href = `/success?demo=1&state=${vehicleInfo.stateCode}&year=${vehicleInfo.vehicleYear}&make=${encodeURIComponent(vehicleInfo.vehicleMake)}&model=${encodeURIComponent(vehicleInfo.vehicleModel)}&status=${result.status}`;
      } else {
        setCheckoutError(data.error || "Unable to start checkout. Please try again.");
      }
    } catch {
      setCheckoutError("Network error. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  const step1Valid =
    vehicleInfo.stateCode &&
    vehicleInfo.vehicleYear &&
    vehicleInfo.vehicleMake &&
    vehicleInfo.vehicleModel &&
    vehicleInfo.purchaseDate;

  const step2Valid =
    problemHistory.defectCategory &&
    problemHistory.defectDescription.trim().length > 10;

  return (
    <div className="min-h-screen" style={{ background: "linear-gradient(135deg, #1a1a2e 0%, #252547 50%, #1a1a2e 100%)" }}>
      {/* Header */}
      <header className="border-b border-white/10 no-print">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🍋</span>
            <span className="text-white font-bold text-xl tracking-tight">LemonCheck</span>
          </div>
          <div className="text-sm text-white/60 hidden sm:block">
            Trusted Lemon Law Analysis
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-4 pt-16 pb-12 text-center no-print">
        <div className="inline-flex items-center gap-2 bg-white/10 text-[#d4a017] text-xs font-semibold px-3 py-1.5 rounded-full mb-6 border border-[#d4a017]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#d4a017] animate-pulse" />
          FREE ANALYSIS — NO CREDIT CARD REQUIRED
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 leading-tight">
          Is Your Car a Lemon?
          <br />
          <span className="text-[#d4a017]">Find Out in 60 Seconds.</span>
        </h1>

        <p className="text-lg text-white/70 mb-10 max-w-2xl mx-auto">
          Free instant analysis against your state&apos;s lemon law. No lawyers needed.
          Know your rights — and what your claim is worth.
        </p>

        {/* Stats bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto mb-12">
          {[
            { stat: "350,000+", label: "Lemon law claims filed annually" },
            { stat: "$15K–$35K", label: "Average settlement value" },
            { stat: "Most consumers", label: "Don't know they qualify" },
          ].map((item) => (
            <div key={item.stat} className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="text-[#d4a017] font-bold text-xl">{item.stat}</div>
              <div className="text-white/60 text-sm mt-1">{item.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Analyzer */}
      <section className="max-w-2xl mx-auto px-4 pb-20 no-print" id="analyzer">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Form header */}
          <div className="px-6 py-5 border-b border-gray-100" style={{ background: "linear-gradient(90deg, #1a1a2e, #252547)" }}>
            <h2 className="text-white font-bold text-lg">
              {step === 4 && result ? "Your Analysis Results" : "Free Lemon Law Analysis"}
            </h2>
            {step < 4 && (
              <p className="text-white/60 text-sm mt-0.5">
                Step {step} of 3 — {step === 1 ? "Vehicle Information" : step === 2 ? "Problem History" : "Documentation"}
              </p>
            )}
          </div>

          <div className="px-6 py-8">
            {step < 4 && <StepIndicator current={step} total={3} />}

            {/* Step 1: Vehicle Info */}
            {step === 1 && (
              <form onSubmit={handleStep1Submit} className="space-y-5" aria-label="Vehicle information form">
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label htmlFor="state" className="block text-sm font-semibold text-gray-700 mb-1">
                      State <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="state"
                      required
                      value={vehicleInfo.stateCode}
                      onChange={(e) => setVehicleInfo((v) => ({ ...v, stateCode: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    >
                      <option value="">Select your state...</option>
                      {ALL_STATES.map((s) => (
                        <option key={s.code} value={s.code}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="year" className="block text-sm font-semibold text-gray-700 mb-1">
                      Vehicle Year <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="year"
                      required
                      value={vehicleInfo.vehicleYear}
                      onChange={(e) => setVehicleInfo((v) => ({ ...v, vehicleYear: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    >
                      <option value="">Year...</option>
                      {VEHICLE_YEARS.map((y) => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="make" className="block text-sm font-semibold text-gray-700 mb-1">
                      Make <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="make"
                      required
                      value={vehicleInfo.vehicleMake}
                      onChange={(e) => setVehicleInfo((v) => ({ ...v, vehicleMake: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    >
                      <option value="">Make...</option>
                      {COMMON_MAKES.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="model" className="block text-sm font-semibold text-gray-700 mb-1">
                      Model <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="model"
                      type="text"
                      required
                      placeholder="e.g., Camry, F-150, Model 3"
                      value={vehicleInfo.vehicleModel}
                      onChange={(e) => setVehicleInfo((v) => ({ ...v, vehicleModel: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    />
                  </div>

                  <div>
                    <label htmlFor="mileage" className="block text-sm font-semibold text-gray-700 mb-1">
                      Current Mileage
                    </label>
                    <input
                      id="mileage"
                      type="number"
                      min="0"
                      placeholder="e.g., 24500"
                      value={vehicleInfo.currentMileage}
                      onChange={(e) => setVehicleInfo((v) => ({ ...v, currentMileage: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    />
                  </div>

                  <div className="col-span-2">
                    <label htmlFor="purchaseDate" className="block text-sm font-semibold text-gray-700 mb-1">
                      Purchase / Lease Date <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="purchaseDate"
                      type="date"
                      required
                      value={vehicleInfo.purchaseDate}
                      max={new Date().toISOString().split("T")[0]}
                      onChange={(e) => setVehicleInfo((v) => ({ ...v, purchaseDate: e.target.value }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    />
                  </div>

                  <div className="col-span-2">
                    <fieldset>
                      <legend className="block text-sm font-semibold text-gray-700 mb-2">
                        Vehicle Condition <span className="text-red-500">*</span>
                      </legend>
                      <div className="flex gap-4">
                        {[
                          { value: true, label: "New Vehicle", desc: "Purchased new from dealer" },
                          { value: false, label: "Used Vehicle", desc: "Pre-owned / certified pre-owned" },
                        ].map((opt) => (
                          <label
                            key={String(opt.value)}
                            className={`flex-1 flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition ${
                              vehicleInfo.isNew === opt.value
                                ? "border-[#d4a017] bg-yellow-50"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name="vehicleCondition"
                              checked={vehicleInfo.isNew === opt.value}
                              onChange={() => setVehicleInfo((v) => ({ ...v, isNew: opt.value }))}
                              className="mt-0.5 accent-[#d4a017]"
                            />
                            <div>
                              <div className="text-sm font-semibold text-gray-800">{opt.label}</div>
                              <div className="text-xs text-gray-500">{opt.desc}</div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!step1Valid}
                  className="w-full py-3 rounded-xl font-bold text-[#1a1a2e] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: step1Valid ? "linear-gradient(90deg, #d4a017, #e8b820)" : "#e5e7eb" }}
                >
                  Continue to Problem History →
                </button>
              </form>
            )}

            {/* Step 2: Problem History */}
            {step === 2 && (
              <form onSubmit={handleStep2Submit} className="space-y-5" aria-label="Problem history form">
                <div>
                  <label htmlFor="defectCategory" className="block text-sm font-semibold text-gray-700 mb-1">
                    Primary Defect Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="defectCategory"
                    required
                    value={problemHistory.defectCategory}
                    onChange={(e) => setProblemHistory((p) => ({ ...p, defectCategory: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                  >
                    <option value="">Select defect type...</option>
                    {DEFECT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="defectDescription" className="block text-sm font-semibold text-gray-700 mb-1">
                    Describe the Problem <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="defectDescription"
                    required
                    minLength={10}
                    rows={3}
                    placeholder="Describe the defect in detail — when it started, how often it occurs, symptoms..."
                    value={problemHistory.defectDescription}
                    onChange={(e) => setProblemHistory((p) => ({ ...p, defectDescription: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="repairAttempts" className="block text-sm font-semibold text-gray-700 mb-1">
                      Repair Attempts for This Issue
                    </label>
                    <select
                      id="repairAttempts"
                      value={problemHistory.repairAttempts}
                      onChange={(e) => setProblemHistory((p) => ({ ...p, repairAttempts: parseInt(e.target.value) }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>{n === 10 ? "10+" : n}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="daysOut" className="block text-sm font-semibold text-gray-700 mb-1">
                      Total Days Out of Service
                    </label>
                    <input
                      id="daysOut"
                      type="number"
                      min="0"
                      max="999"
                      placeholder="0"
                      value={problemHistory.daysOutOfService || ""}
                      onChange={(e) => setProblemHistory((p) => ({ ...p, daysOutOfService: parseInt(e.target.value) || 0 }))}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:border-[#d4a017] focus:ring-1 focus:ring-[#d4a017] outline-none transition"
                    />
                  </div>
                </div>

                <div>
                  <fieldset>
                    <legend className="block text-sm font-semibold text-gray-700 mb-2">
                      Has this problem made the vehicle unsafe to drive?
                    </legend>
                    <div className="flex gap-4">
                      {[
                        { value: true, label: "Yes — safety concern" },
                        { value: false, label: "No — not a safety issue" },
                      ].map((opt) => (
                        <label
                          key={String(opt.value)}
                          className={`flex-1 flex items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition text-sm ${
                            problemHistory.isUnsafe === opt.value
                              ? "border-[#d4a017] bg-yellow-50 font-semibold"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <input
                            type="radio"
                            name="unsafe"
                            checked={problemHistory.isUnsafe === opt.value}
                            onChange={() => setProblemHistory((p) => ({ ...p, isUnsafe: opt.value }))}
                            className="accent-[#d4a017]"
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {problemHistory.isUnsafe && (
                    <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                      ⚠️ Safety defects often have a lower repair attempt threshold — this strengthens your claim.
                    </div>
                  )}
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-5 py-3 rounded-xl border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={!step2Valid}
                    className="flex-1 py-3 rounded-xl font-bold text-[#1a1a2e] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{ background: step2Valid ? "linear-gradient(90deg, #d4a017, #e8b820)" : "#e5e7eb" }}
                  >
                    Continue to Documentation →
                  </button>
                </div>
              </form>
            )}

            {/* Step 3: Documentation */}
            {step === 3 && (
              <form onSubmit={handleStep3Submit} className="space-y-5" aria-label="Documentation form">
                <p className="text-sm text-gray-600 bg-blue-50 border border-blue-100 rounded-lg p-3">
                  Documentation significantly affects your claim strength. Answer honestly for the most accurate analysis.
                </p>

                {[
                  {
                    key: "hasRepairReceipts" as keyof DocumentationInfo,
                    label: "Do you have repair invoices or receipts?",
                    desc: "Dealership repair orders, invoices, or written estimates for the defect repairs",
                    yesLabel: "Yes, I have repair records",
                    noLabel: "No, I don't have them yet",
                  },
                  {
                    key: "notifiedManufacturer" as keyof DocumentationInfo,
                    label: "Have you notified the manufacturer in writing?",
                    desc: "Sent a letter or email directly to the manufacturer (not just the dealer)",
                    yesLabel: "Yes, I notified them",
                    noLabel: "No, not yet",
                  },
                  {
                    key: "underWarranty" as keyof DocumentationInfo,
                    label: "Is the vehicle still under the manufacturer's warranty?",
                    desc: "The factory/manufacturer warranty (not extended warranty)",
                    yesLabel: "Yes, still under warranty",
                    noLabel: "No, warranty has expired",
                  },
                ].map((field) => (
                  <div key={field.key}>
                    <fieldset>
                      <legend className="block text-sm font-semibold text-gray-700 mb-1">{field.label}</legend>
                      <p className="text-xs text-gray-500 mb-2">{field.desc}</p>
                      <div className="flex gap-3">
                        {[
                          { value: true, label: field.yesLabel },
                          { value: false, label: field.noLabel },
                        ].map((opt) => (
                          <label
                            key={String(opt.value)}
                            className={`flex-1 flex items-center gap-2 p-3 rounded-lg border-2 cursor-pointer transition text-sm ${
                              documentation[field.key] === opt.value
                                ? "border-[#d4a017] bg-yellow-50 font-semibold"
                                : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name={field.key}
                              checked={documentation[field.key] === opt.value}
                              onChange={() => setDocumentation((d) => ({ ...d, [field.key]: opt.value }))}
                              className="accent-[#d4a017]"
                            />
                            {opt.label}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                ))}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="px-5 py-3 rounded-xl border border-gray-300 text-gray-600 text-sm font-medium hover:bg-gray-50 transition"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={isAnalyzing}
                    className="flex-1 py-3 rounded-xl font-bold text-[#1a1a2e] transition-all disabled:opacity-70"
                    style={{ background: "linear-gradient(90deg, #d4a017, #e8b820)" }}
                  >
                    {isAnalyzing ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Analyzing Your Case...
                      </span>
                    ) : (
                      "Analyze My Case →"
                    )}
                  </button>
                </div>
              </form>
            )}

            {/* Step 4: Results */}
            {step === 4 && result && (
              <div ref={resultsRef} className="space-y-6">
                {/* Status */}
                <div className="text-center">
                  <StatusBadge status={result.status} />
                  <h3 className="text-lg font-bold text-gray-900 mt-3">{result.stateData.state} Lemon Law Analysis</h3>
                  <p className="text-sm text-gray-500 mt-1">{result.stateData.statute}</p>
                  <p className="text-sm text-gray-700 mt-3 leading-relaxed">{result.summary}</p>
                </div>

                {/* Urgency */}
                {result.urgencyMessage && (
                  <div className={`p-3 rounded-lg text-sm font-medium ${
                    result.daysUntilDeadline !== null && result.daysUntilDeadline < 90
                      ? "bg-red-50 border border-red-200 text-red-800"
                      : "bg-amber-50 border border-amber-200 text-amber-800"
                  }`}>
                    {result.urgencyMessage}
                  </div>
                )}

                {/* Checks */}
                <div>
                  <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wide mb-3">Your Situation vs. Requirements</h4>
                  <div className="space-y-2">
                    {result.checks.map((check) => (
                      <CheckItem key={check.label} {...check} />
                    ))}
                  </div>
                </div>

                {/* Key numbers */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide">Estimated Claim Value</div>
                    <div className="text-xl font-bold text-gray-900 mt-1">
                      ${result.estimatedClaimValueLow.toLocaleString()} – ${result.estimatedClaimValueHigh.toLocaleString()}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">Based on vehicle age and segment</div>
                  </div>
                  <div className={`rounded-xl p-4 border ${
                    result.daysUntilDeadline !== null && result.daysUntilDeadline < 90
                      ? "bg-red-50 border-red-200"
                      : "bg-gray-50 border-gray-200"
                  }`}>
                    <div className="text-xs text-gray-500 font-semibold uppercase tracking-wide">Filing Deadline</div>
                    <div className={`text-base font-bold mt-1 ${
                      result.daysUntilDeadline !== null && result.daysUntilDeadline < 90
                        ? "text-red-700"
                        : "text-gray-900"
                    }`}>
                      {result.solDeadline}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {result.stateData.solMonths}-month statute of limitations
                    </div>
                  </div>
                </div>

                {/* State details */}
                <div className="bg-[#1a1a2e]/5 rounded-xl p-4 border border-[#1a1a2e]/10">
                  <h4 className="text-sm font-bold text-[#1a1a2e] mb-2">{result.stateData.statuteName}</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                    <div><span className="font-semibold">Presumption Period:</span> {result.stateData.presumptionPeriod}</div>
                    <div><span className="font-semibold">Arbitration:</span> {result.stateData.arbitrationRequired ? "Required" : "Optional"}</div>
                    <div><span className="font-semibold">Covers Used:</span> {result.stateData.coversUsed ? "Yes" : "No"}</div>
                    <div><span className="font-semibold">Filing Fee:</span> {result.stateData.filingFee}</div>
                  </div>
                  {result.stateData.notes && (
                    <p className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-200">{result.stateData.notes}</p>
                  )}
                </div>

                {/* CTA */}
                <div className="rounded-xl p-6 text-center" style={{ background: "linear-gradient(135deg, #1a1a2e, #252547)" }}>
                  <div className="text-[#d4a017] font-bold text-lg mb-1">Get Your Complete Claim Package</div>
                  <p className="text-white/70 text-sm mb-4">
                    Everything you need to file your lemon law claim — demand letter, manufacturer contacts, state filing guide, and more.
                  </p>
                  <ul className="text-white/80 text-xs text-left inline-block mb-5 space-y-1">
                    {[
                      "Pre-filled demand letter with your vehicle details",
                      "Manufacturer's lemon law claim contact info",
                      "Step-by-step state filing guide",
                      "Evidence checklist & documentation worksheet",
                      "Timeline & deadline tracker",
                      "Arbitration preparation guide",
                    ].map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <span className="text-[#d4a017]">✓</span> {item}
                      </li>
                    ))}
                  </ul>

                  {checkoutError && (
                    <div className="mb-3 p-2 bg-red-900/50 text-red-200 text-xs rounded-lg border border-red-700">
                      {checkoutError}
                    </div>
                  )}

                  <button
                    onClick={handlePurchase}
                    disabled={checkoutLoading}
                    className="w-full py-4 rounded-xl font-bold text-[#1a1a2e] text-lg transition-all hover:scale-[1.02] active:scale-[0.99] disabled:opacity-70"
                    style={{ background: "linear-gradient(90deg, #d4a017, #e8b820)" }}
                  >
                    {checkoutLoading ? (
                      <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Processing...
                      </span>
                    ) : (
                      "Get Complete Claim Package — $14.99"
                    )}
                  </button>
                  <p className="text-white/40 text-xs mt-2">Secure checkout via Stripe · Instant download</p>
                </div>

                <button
                  onClick={() => { setStep(1); setResult(null); }}
                  className="w-full text-center text-gray-500 text-sm hover:text-gray-700 transition"
                >
                  ← Start over with a different vehicle
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Trust signals */}
      <section className="max-w-5xl mx-auto px-4 pb-16 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            {
              icon: "🔒",
              title: "Completely Private",
              desc: "All analysis runs in your browser. We never store your personal information.",
            },
            {
              icon: "⚖️",
              title: "Legally Researched",
              desc: "Statute citations and thresholds researched for all 50 states + DC.",
            },
            {
              icon: "⚡",
              title: "Instant Results",
              desc: "No forms to mail, no waiting. Know your rights in under 60 seconds.",
            },
          ].map((item) => (
            <div key={item.title} className="bg-white/5 border border-white/10 rounded-xl p-5 text-center">
              <div className="text-3xl mb-3">{item.icon}</div>
              <div className="text-white font-semibold mb-1">{item.title}</div>
              <div className="text-white/60 text-sm">{item.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 no-print">
        <div className="max-w-5xl mx-auto px-4 py-6 text-center text-white/40 text-xs">
          <p>LemonCheck is an informational tool and does not constitute legal advice. For complex claims, consult a licensed lemon law attorney in your state.</p>
          <p className="mt-1">© {new Date().getFullYear()} LemonCheck. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
