# henry-lemoncheck — Lemon Law Claim Toolkit 🍋

## What to Build
A Next.js consumer tool that helps people determine if their defective vehicle qualifies under their state's lemon law, then sells them a complete claim package.

## Architecture
- Next.js 15 App Router + TypeScript + Tailwind CSS
- Single-page app with sections (landing → analyzer → results → purchase)
- Stripe Checkout for $14.99 one-time payment
- No database needed — analysis is client-side, Stripe handles payment

## Pages & Routes

### `/` — Landing Page + Analyzer
**Above the fold:**
- Headline: "Is Your Car a Lemon? Find Out in 60 Seconds."
- Subhead: "Free instant analysis against your state's lemon law. No lawyers needed."
- Stats bar: "350,000+ lemon law claims filed annually • Average settlement: $15,000-$35,000 • Most consumers don't know they qualify"

**Analyzer Form (multi-step wizard):**
Step 1: Vehicle Info
- State (dropdown, all 50 + DC)
- Vehicle year, make (common manufacturers dropdown)
- Purchase/lease date
- Current mileage
- New or Used (important — some states only cover new)

Step 2: Problem History
- Primary defect category (dropdown): Engine/Transmission, Electrical, Brakes/Steering, Body/Paint, Safety Systems, AC/Heat, Suspension, Other
- Describe the problem (textarea)
- Number of repair attempts for this issue (1-10+)
- Total days vehicle was out of service for repairs (input)
- Has this problem made the vehicle unsafe to drive? (Y/N)

Step 3: Documentation
- Do you have repair receipts/invoices? (Y/N)
- Did you notify the manufacturer in writing? (Y/N)
- Is the vehicle still under manufacturer warranty? (Y/N)

**Results Panel (appears after submission):**
Show a detailed analysis card:
- **Qualification Status**: LIKELY QUALIFIES / POSSIBLY QUALIFIES / MAY NOT QUALIFY (with color coding green/yellow/red)
- **State Law**: "[State] Lemon Law — [Statute citation]"
- **Your Situation vs Requirements**:
  - Repair attempts: "You've had 4 attempts. [State] requires 3+ attempts." ✅
  - Days out of service: "Vehicle was out for 45 days. [State] threshold is 30 days." ✅
  - Warranty status: checked/not
  - Vehicle coverage: New/Used covered?
- **Estimated Claim Value**: Range based on vehicle value
- **Statute of Limitations**: "You have X days/months remaining to file"
- **Next Steps** with urgency messaging

**CTA: "Get Your Complete Lemon Law Claim Package — $14.99"**

### `/api/checkout` — Stripe Checkout Session
Creates a Stripe Checkout session for $14.99 "Lemon Law Claim Package"
- Pass state, vehicle info, analysis results as metadata
- Success URL: `/success?session_id={CHECKOUT_SESSION_ID}`
- Cancel URL: `/`

### `/success` — Purchase Confirmation + Claim Package
Display the complete claim package:
1. **Demand Letter Template** — Pre-filled with their vehicle info, state statute citations, specific legal language
2. **Manufacturer Contact Directory** — Exact address for lemon law claims for their manufacturer
3. **Repair Documentation Worksheet** — Structured form to organize all repair visits with dates, mileage, descriptions
4. **State Filing Guide** — Step-by-step instructions specific to their state (where to file, filing fees, arbitration vs court)
5. **Evidence Checklist** — What to gather: repair orders, correspondence, payment receipts, photos
6. **Timeline & Deadline Tracker** — Key dates based on their purchase date and state SOL
7. **Arbitration Prep Guide** — What to expect, how to present your case, common manufacturer defenses

## State Data (lib/lemon-law-data.ts)

Create comprehensive data for ALL 50 states + DC. Each state entry needs:

```typescript
interface StateLemonLaw {
  state: string;
  stateCode: string;
  statute: string; // e.g., "Cal. Civ. Code §§ 1793.2-1793.26"
  statuteName: string; // e.g., "Song-Beverly Consumer Warranty Act"
  coversNew: boolean;
  coversUsed: boolean;
  repairAttemptsThreshold: number; // typical: 2-4
  daysOutOfServiceThreshold: number; // typical: 15-30
  presumptionPeriod: string; // e.g., "18 months or 18,000 miles"
  solMonths: number; // statute of limitations in months
  remedies: string[]; // e.g., ["Replacement", "Refund", "Cash settlement"]
  arbitrationRequired: boolean;
  arbitrationBody: string; // e.g., "BBB Auto Line" or "State-run program"
  manufacturerNoticeRequired: boolean;
  noticeAddress: string; // who to notify
  filingFee: string; // e.g., "None" or "$50"
  notes: string; // state-specific quirks
  consumerProtectionAgency: string;
  agencyPhone: string;
  agencyUrl: string;
}
```

Use REAL statute citations and accurate thresholds. Research each state carefully.

## Manufacturer Data (lib/manufacturer-data.ts)

Include lemon law claim contact info for top 20 manufacturers:
- Toyota, Honda, Ford, Chevrolet/GM, Hyundai, Kia, Nissan, Subaru, BMW, Mercedes-Benz, Volkswagen, Audi, Tesla, Jeep/Stellantis, Mazda, Lexus, Dodge/Ram, Volvo, Acura, Buick

Each entry:
```typescript
interface ManufacturerContact {
  name: string;
  parent: string; // parent company
  lemonLawAddress: string;
  phone: string;
  email: string;
  arbitrationProgram: string; // e.g., "BBB Auto Line", "NCDS"
  websiteUrl: string;
}
```

## Design
- Modern, professional, trustworthy feel — this is legal/financial, not playful
- Color scheme: Deep navy (#1a1a2e) + amber/gold (#d4a017) + white
- Clean card-based layout for analysis results
- Green/yellow/red status indicators
- Prominent urgency messaging around SOL deadlines
- Mobile-responsive
- Print-friendly success page (users will want to print their package)

## Stripe Integration
- Use Stripe Checkout (server-side session creation)
- Product: "Lemon Law Claim Package"
- Price: $14.99 one-time
- Environment variable: STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
- Graceful fallback if Stripe keys not configured (show "Coming Soon" or demo mode)

## Important Technical Notes
- All analysis logic runs client-side — no personal data stored
- State data must be comprehensive and accurate
- The success page should be printable (good print CSS)
- SEO: Good meta tags, title "Is Your Car a Lemon? Free Lemon Law Analysis | LemonCheck"
- Ensure the form is accessible (labels, aria, keyboard navigation)

## Files to Create/Modify:
1. `src/app/page.tsx` — Main landing page with analyzer
2. `src/app/success/page.tsx` — Purchase confirmation + claim package
3. `src/app/api/checkout/route.ts` — Stripe checkout API
4. `src/lib/lemon-law-data.ts` — 50-state lemon law database
5. `src/lib/manufacturer-data.ts` — Manufacturer contact directory
6. `src/lib/analysis.ts` — Qualification analysis engine
7. `src/app/layout.tsx` — Update with fonts, metadata
8. `src/app/globals.css` — Tailwind customization
9. `tailwind.config.ts` — Custom theme colors

Build everything. Make it production-ready. The landing page should be compelling enough that someone with a defective car would immediately use it.
