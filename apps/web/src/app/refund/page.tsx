import { Navbar } from '@/components/public/Navbar';
import { Footer } from '@/components/public/Footer';

export const metadata = { title: 'Refund Policy | CheapTop' };

export default function RefundPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pt-28 pb-24">
        <p className="text-brand-400 text-sm font-semibold uppercase tracking-widest mb-3">Legal</p>
        <h1 className="text-4xl font-black text-white mb-2">Refund Policy</h1>
        <p className="text-slate-500 text-sm mb-12">Last updated: June 1, 2025</p>

        <div className="space-y-10 text-slate-300 text-sm leading-relaxed">
          <section>
            <h2 className="text-white font-bold text-base mb-3">1. Overview</h2>
            <p>
              Due to the nature of digital goods — which are delivered instantly and consumed immediately — CheapTop applies a conditional refund policy. We evaluate each case individually and are committed to fair, transparent resolution. By completing a purchase on CheapTop, you acknowledge and accept this policy.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">2. Eligible for Refund</h2>
            <p className="mb-3">We will issue a full refund in the following situations:</p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>Payment was successfully charged but the in-game item or currency was not delivered within 24 hours.</li>
              <li>The wrong game, item, or amount was delivered due to a CheapTop system error (not user error).</li>
              <li>A duplicate charge occurred due to a payment gateway malfunction.</li>
              <li>The ordered item is no longer available and cannot be fulfilled.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">3. Not Eligible for Refund</h2>
            <p className="mb-3">Refunds will not be issued in the following cases:</p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>The item was successfully delivered to the correct account and you changed your mind.</li>
              <li>Incorrect in-game ID, server, character name, or region was provided by the user at checkout.</li>
              <li>The in-game account was banned, restricted, or suspended by the game publisher after top-up.</li>
              <li>The refund request is submitted more than 7 days after the order date.</li>
              <li>The purchase was made for a promotional or discounted item clearly marked as non-refundable.</li>
              <li>Fraudulent chargeback attempts after receiving the digital goods.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">4. How to Request a Refund</h2>
            <ol className="list-decimal list-inside space-y-3 text-slate-400 pl-2">
              <li>
                Email <span className="text-brand-400">support@cheaptop.vn</span> with the subject line:{' '}
                <span className="text-slate-300 font-medium">Refund Request — [Order ID]</span>.
              </li>
              <li>
                Include the following in your email:
                <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                  <li>Your order ID and account email.</li>
                  <li>A clear description of the issue.</li>
                  <li>Screenshots of the transaction and any error messages (if applicable).</li>
                </ul>
              </li>
              <li>Our support team will review your request and respond within <strong className="text-slate-300">24 business hours</strong>.</li>
              <li>If approved, your refund will be processed within the timeframes below.</li>
            </ol>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">5. Refund Methods & Processing Times</h2>
            <div className="overflow-hidden rounded-xl border border-white/8">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-white/5 text-slate-400">
                    <th className="text-left px-4 py-3 font-medium">Method</th>
                    <th className="text-left px-4 py-3 font-medium">Processing Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  <tr>
                    <td className="px-4 py-3 text-slate-300">CheapTop Reward Points</td>
                    <td className="px-4 py-3 text-green-400">Instant</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-slate-300">Bank transfer / E-wallet (MoMo, ZaloPay)</td>
                    <td className="px-4 py-3 text-slate-400">3–5 business days</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-slate-300">Credit / Debit card</td>
                    <td className="px-4 py-3 text-slate-400">5–10 business days</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-slate-500">
              Refunds are always returned to the original payment method used at the time of purchase, except when issued as Reward Points.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">6. Chargebacks</h2>
            <p>
              If you initiate a chargeback with your bank or card provider for a purchase where digital goods were successfully delivered, CheapTop reserves the right to suspend or permanently ban your account, dispute the chargeback with supporting evidence, and pursue recovery of the disputed amount through legal means. We encourage you to contact our support team first — most issues are resolved faster and more easily that way.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">7. Abuse of Refund Policy</h2>
            <p>
              CheapTop monitors refund patterns. Accounts that repeatedly request refunds, show signs of abuse, or attempt to defraud the platform may have their refund privileges revoked and accounts terminated without notice.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">8. Contact Support</h2>
            <p>
              Email: <span className="text-brand-400">support@cheaptop.vn</span>
              <br />
              Hotline: <span className="text-brand-400">1900 1234</span> (daily, 8:00 AM – 10:00 PM)
              <br />
              Average response time: under 2 hours during business hours.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
