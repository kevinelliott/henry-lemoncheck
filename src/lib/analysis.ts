import { lemonLawData, StateLemonLaw } from "./lemon-law-data";

export interface VehicleInfo {
  stateCode: string;
  vehicleYear: string;
  vehicleMake: string;
  vehicleModel: string;
  purchaseDate: string;
  currentMileage: string;
  isNew: boolean;
}

export interface ProblemHistory {
  defectCategory: string;
  defectDescription: string;
  repairAttempts: number;
  daysOutOfService: number;
  isUnsafe: boolean;
}

export interface DocumentationInfo {
  hasRepairReceipts: boolean;
  notifiedManufacturer: boolean;
  underWarranty: boolean;
}

export interface AnalysisInput {
  vehicleInfo: VehicleInfo;
  problemHistory: ProblemHistory;
  documentation: DocumentationInfo;
}

export type QualificationStatus = "LIKELY_QUALIFIES" | "POSSIBLY_QUALIFIES" | "MAY_NOT_QUALIFY";

export interface RequirementCheck {
  label: string;
  met: boolean;
  detail: string;
}

export interface AnalysisResult {
  status: QualificationStatus;
  statusLabel: string;
  stateData: StateLemonLaw;
  checks: RequirementCheck[];
  estimatedClaimValueLow: number;
  estimatedClaimValueHigh: number;
  solDeadline: string;
  daysUntilDeadline: number | null;
  summary: string;
  urgencyMessage: string;
}

function calculateSOLDeadline(purchaseDate: string, solMonths: number, presumptionPeriod: string): { deadline: string; daysLeft: number | null } {
  if (!purchaseDate) return { deadline: "Unknown", daysLeft: null };

  const purchase = new Date(purchaseDate);
  if (isNaN(purchase.getTime())) return { deadline: "Unknown", daysLeft: null };

  // SOL typically runs from end of presumption period or lemon law rights period
  // Simplified: SOL months from purchase date
  const deadline = new Date(purchase);
  deadline.setMonth(deadline.getMonth() + solMonths);

  const today = new Date();
  const diffMs = deadline.getTime() - today.getTime();
  const daysLeft = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const formatted = deadline.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return { deadline: formatted, daysLeft };
}

function estimateClaimValue(vehicleYear: string, vehicleMake: string): { low: number; high: number } {
  const year = parseInt(vehicleYear, 10);
  const currentYear = new Date().getFullYear();
  const age = currentYear - year;

  // Rough MSRP ranges by manufacturer segment
  const luxuryBrands = ["BMW", "Mercedes-Benz", "Mercedes", "Audi", "Lexus", "Porsche", "Cadillac", "Infiniti", "Genesis", "Volvo", "Lincoln", "Acura"];
  const isLuxury = luxuryBrands.some((b) => vehicleMake.toLowerCase().includes(b.toLowerCase()));

  let baseLow = isLuxury ? 45000 : 28000;
  let baseHigh = isLuxury ? 95000 : 52000;

  // Depreciate roughly 15% per year
  const depreciation = Math.min(0.7, age * 0.12);
  baseLow = Math.round(baseLow * (1 - depreciation));
  baseHigh = Math.round(baseHigh * (1 - depreciation));

  // Floor at $8,000
  baseLow = Math.max(8000, baseLow);
  baseHigh = Math.max(12000, baseHigh);

  return { low: baseLow, high: baseHigh };
}

export function analyzeCase(input: AnalysisInput): AnalysisResult {
  const { vehicleInfo, problemHistory, documentation } = input;
  const stateData = lemonLawData[vehicleInfo.stateCode];

  if (!stateData) {
    throw new Error(`No lemon law data found for state: ${vehicleInfo.stateCode}`);
  }

  const checks: RequirementCheck[] = [];

  // 1. Coverage check (new vs used)
  const coverageCheck = vehicleInfo.isNew
    ? stateData.coversNew
    : stateData.coversUsed;

  checks.push({
    label: "Vehicle Type Coverage",
    met: coverageCheck,
    detail: vehicleInfo.isNew
      ? stateData.coversNew
        ? `${stateData.state} lemon law covers new vehicles.`
        : `${stateData.state} lemon law may not cover new vehicles purchased as-is.`
      : stateData.coversUsed
      ? `${stateData.state} lemon law covers used vehicles.`
      : `${stateData.state} lemon law generally does not cover used vehicles. Consider claims under federal Magnuson-Moss Warranty Act.`,
  });

  // 2. Repair attempts check
  const effectiveThreshold =
    problemHistory.isUnsafe && stateData.safetyDefectAttemptsThreshold !== null
      ? stateData.safetyDefectAttemptsThreshold
      : stateData.repairAttemptsThreshold;

  const attemptsCheck = problemHistory.repairAttempts >= effectiveThreshold;
  checks.push({
    label: "Repair Attempts",
    met: attemptsCheck,
    detail: attemptsCheck
      ? `You've had ${problemHistory.repairAttempts} repair attempt${problemHistory.repairAttempts !== 1 ? "s" : ""}. ${stateData.state} requires ${effectiveThreshold}+ attempt${effectiveThreshold !== 1 ? "s" : ""}${problemHistory.isUnsafe ? " for safety-related defects" : ""}.`
      : `You've had ${problemHistory.repairAttempts} repair attempt${problemHistory.repairAttempts !== 1 ? "s" : ""}. ${stateData.state} requires at least ${effectiveThreshold} attempt${effectiveThreshold !== 1 ? "s" : ""}${problemHistory.isUnsafe ? " for safety-related defects" : ""}.`,
  });

  // 3. Days out of service check
  const daysCheck = problemHistory.daysOutOfService >= stateData.daysOutOfServiceThreshold;
  checks.push({
    label: "Days Out of Service",
    met: daysCheck,
    detail: daysCheck
      ? `Your vehicle was out of service for ${problemHistory.daysOutOfService} days. ${stateData.state}'s threshold is ${stateData.daysOutOfServiceThreshold} days.`
      : `Your vehicle was out of service for ${problemHistory.daysOutOfService} days. ${stateData.state} requires ${stateData.daysOutOfServiceThreshold} days. You may still qualify based on repair attempts.`,
  });

  // 4. Warranty check
  checks.push({
    label: "Warranty Coverage",
    met: documentation.underWarranty,
    detail: documentation.underWarranty
      ? "Vehicle is still under the manufacturer's warranty — this strongly supports your claim."
      : "Vehicle is no longer under manufacturer's warranty. Most lemon law claims require defects reported during the warranty period.",
  });

  // 5. Documentation check
  checks.push({
    label: "Repair Documentation",
    met: documentation.hasRepairReceipts,
    detail: documentation.hasRepairReceipts
      ? "You have repair invoices/receipts. This is critical evidence for your claim."
      : "You do not have repair invoices. Obtaining these from the dealer is critical — request copies immediately.",
  });

  // 6. Manufacturer notification
  checks.push({
    label: "Manufacturer Notification",
    met: documentation.notifiedManufacturer || !stateData.manufacturerNoticeRequired,
    detail: !stateData.manufacturerNoticeRequired
      ? `${stateData.state} does not require prior written notice to the manufacturer.`
      : documentation.notifiedManufacturer
      ? "You have notified the manufacturer in writing — this satisfies a key requirement."
      : `${stateData.state} requires written notice to the manufacturer. Send a certified letter immediately.`,
  });

  // Determine overall status
  const metCount = checks.filter((c) => c.met).length;
  const criticalChecksMet =
    coverageCheck &&
    (attemptsCheck || daysCheck) &&
    documentation.underWarranty;

  let status: QualificationStatus;
  let statusLabel: string;

  if (criticalChecksMet && metCount >= 4) {
    status = "LIKELY_QUALIFIES";
    statusLabel = "LIKELY QUALIFIES";
  } else if ((attemptsCheck || daysCheck) && coverageCheck) {
    status = "POSSIBLY_QUALIFIES";
    statusLabel = "POSSIBLY QUALIFIES";
  } else {
    status = "MAY_NOT_QUALIFY";
    statusLabel = "MAY NOT QUALIFY";
  }

  // SOL calculation
  const { deadline, daysLeft } = calculateSOLDeadline(
    vehicleInfo.purchaseDate,
    stateData.solMonths,
    stateData.presumptionPeriod
  );

  // Estimate value
  const { low, high } = estimateClaimValue(vehicleInfo.vehicleYear, vehicleInfo.vehicleMake);

  // Summary
  const summaries: Record<QualificationStatus, string> = {
    LIKELY_QUALIFIES: `Based on your situation, your ${vehicleInfo.vehicleYear} ${vehicleInfo.vehicleMake} ${vehicleInfo.vehicleModel} appears to meet the key requirements under the ${stateData.statuteName}. You have a strong case — but time is critical.`,
    POSSIBLY_QUALIFIES: `Your situation meets some requirements under the ${stateData.statuteName}. Additional documentation or repair attempts may strengthen your claim significantly.`,
    MAY_NOT_QUALIFY: `Your situation may face challenges under the ${stateData.statuteName}, but you may still have options. Consider the federal Magnuson-Moss Warranty Act or consulting a lemon law attorney.`,
  };

  // Urgency messaging
  let urgencyMessage = "";
  if (daysLeft !== null) {
    if (daysLeft < 0) {
      urgencyMessage = "⚠️ CRITICAL: Your statute of limitations may have expired. Contact a lemon law attorney immediately to evaluate your options.";
    } else if (daysLeft < 30) {
      urgencyMessage = `🚨 URGENT: Only ${daysLeft} days remaining to file your claim. Act TODAY.`;
    } else if (daysLeft < 90) {
      urgencyMessage = `⚠️ WARNING: Only ${daysLeft} days remaining before your filing deadline. File your claim soon.`;
    } else if (daysLeft < 180) {
      urgencyMessage = `📅 ${daysLeft} days remaining before your filing deadline. Don't delay — gather your documentation now.`;
    } else {
      urgencyMessage = `You have approximately ${daysLeft} days before your filing deadline. Start preparing your claim now.`;
    }
  }

  return {
    status,
    statusLabel,
    stateData,
    checks,
    estimatedClaimValueLow: low,
    estimatedClaimValueHigh: high,
    solDeadline: deadline,
    daysUntilDeadline: daysLeft,
    summary: summaries[status],
    urgencyMessage,
  };
}
