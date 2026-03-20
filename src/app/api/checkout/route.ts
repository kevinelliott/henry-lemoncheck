import { NextRequest } from "next/server";

let _stripe: import("stripe").default | null = null;

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;

  if (!_stripe) {
    // Dynamic import to avoid build errors when key is not set
    const Stripe = require("stripe");
    _stripe = new Stripe(key);
  }
  return _stripe;
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { vehicleInfo, problemHistory, analysisStatus, stateCode } = body;

  const stripe = getStripe();

  // Demo mode — Stripe not configured
  if (!stripe) {
    return Response.json({ demoMode: true });
  }

  const origin = request.headers.get("origin") || "http://localhost:3000";

  try {
    const vehicleLabel = [vehicleInfo?.vehicleYear, vehicleInfo?.vehicleMake, vehicleInfo?.vehicleModel]
      .filter(Boolean)
      .join(" ");

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Lemon Law Claim Package",
              description: `Complete lemon law claim package${vehicleLabel ? ` for ${vehicleLabel}` : ""}`,
              images: [],
            },
            unit_amount: 1499, // $14.99
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${origin}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/`,
      metadata: {
        stateCode: stateCode || "",
        vehicleYear: vehicleInfo?.vehicleYear || "",
        vehicleMake: vehicleInfo?.vehicleMake || "",
        vehicleModel: vehicleInfo?.vehicleModel || "",
        purchaseDate: vehicleInfo?.purchaseDate || "",
        isNew: String(vehicleInfo?.isNew ?? true),
        defectCategory: problemHistory?.defectCategory || "",
        repairAttempts: String(problemHistory?.repairAttempts || 0),
        daysOutOfService: String(problemHistory?.daysOutOfService || 0),
        isUnsafe: String(problemHistory?.isUnsafe ?? false),
        analysisStatus: analysisStatus || "",
      },
    });

    return Response.json({ url: session.url });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Checkout failed";
    console.error("Stripe checkout error:", error);
    return Response.json({ error: message }, { status: 500 });
  }
}
