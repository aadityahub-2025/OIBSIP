const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

export function loadRazorpayScript() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout({
  keyId,
  razorpayOrderId,
  amount,
  currency = "INR",
  customerName,
  customerEmail,
  customerPhone,
}) {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error("Could not load Razorpay Checkout. Check your connection and try again.");
  }

  return new Promise((resolve, reject) => {
    const instance = new window.Razorpay({
      key: keyId,
      amount,
      currency,
      name: "PizzaChamber",
      description: "Artisanal Pizza Order (Test Mode)",
      order_id: razorpayOrderId,
      prefill: {
        name: customerName || "",
        email: customerEmail || "",
        contact: customerPhone || "",
      },
      theme: {
        color: "#f97316",
      },
      handler: (response) => {
        resolve(response);
      },
      modal: {
        ondismiss: () => {
          reject(new Error("Payment checkout was cancelled."));
        },
      },
    });

    instance.on("payment.failed", (failure) => {
      reject(new Error(failure?.error?.description || "Razorpay test payment failed."));
    });

    instance.open();
  });
}
