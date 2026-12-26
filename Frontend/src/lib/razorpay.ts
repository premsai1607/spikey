export type Checkout = { key: string; subscription_id: string; name: string; description: string; prefill: { name: string; email: string } };
type Paid = { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string };
declare global {
  interface Window { Razorpay?: new (options: object) => { open: () => void } }
}

const load = () =>
  new Promise<void>((done, fail) => {
    if (window.Razorpay) return done();
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => done();
    script.onerror = () => { script.remove(); fail(new Error("The payment window did not load. Check your connection or ad blocker and try again.")); };
    document.head.append(script);
  });

/** Opens Razorpay's own window, which collects the card or UPI details. Null when the customer closes it without paying. */
export async function openCheckout(checkout: Checkout) {
  await load();
  return new Promise<Paid | null>((done) =>
    new window.Razorpay!({ ...checkout, theme: { color: "#111111" }, handler: done, modal: { ondismiss: () => done(null), confirm_close: true } }).open());
}
