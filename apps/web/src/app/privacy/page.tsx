import { Navbar } from '@/components/public/Navbar';
import { Footer } from '@/components/public/Footer';

export const metadata = { title: 'Privacy Policy | CheapTop' };

export default function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pt-28 pb-24">
        <p className="text-brand-400 text-sm font-semibold uppercase tracking-widest mb-3">Legal</p>
        <h1 className="text-4xl font-black text-white mb-2">Privacy Policy</h1>
        <p className="text-slate-500 text-sm mb-12">Last updated: June 1, 2025</p>

        <div className="space-y-10 text-slate-300 text-sm leading-relaxed">
          <section>
            <h2 className="text-white font-bold text-base mb-3">1. Introduction</h2>
            <p>
              CheapTop ("we", "us", or "our") is committed to protecting your personal information. This Privacy Policy explains what data we collect, how we use it, who we share it with, and the rights you have over your information. By using our services, you consent to the practices described in this policy.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">2. Information We Collect</h2>
            <p className="mb-3">We collect the following categories of information:</p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>
                <strong className="text-slate-300">Account information:</strong> full name, email address, phone number, and password (hashed).
              </li>
              <li>
                <strong className="text-slate-300">Transaction data:</strong> order history, amounts, payment methods (we do not store full card numbers).
              </li>
              <li>
                <strong className="text-slate-300">Game delivery details:</strong> in-game IDs, usernames, and server selections provided at checkout.
              </li>
              <li>
                <strong className="text-slate-300">Technical data:</strong> IP address, device type, browser, operating system, pages visited, and session duration.
              </li>
              <li>
                <strong className="text-slate-300">Communications:</strong> support tickets, emails, and messages you send to us.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">3. How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>Processing and fulfilling your orders.</li>
              <li>Sending transactional emails (order confirmation, delivery notification).</li>
              <li>Providing customer support and resolving disputes.</li>
              <li>Detecting, preventing, and investigating fraud or security incidents.</li>
              <li>Improving our platform through anonymized analytics and A/B testing.</li>
              <li>Sending promotional emails and offers (only with your consent; you may opt out at any time).</li>
              <li>Complying with legal obligations and regulatory requirements.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">4. Sharing Your Information</h2>
            <p className="mb-3">
              CheapTop does not sell, rent, or trade your personal data. We only share information in the following circumstances:
            </p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>
                <strong className="text-slate-300">Payment processors:</strong> to complete transactions (VNPAY, MoMo, ZaloPay). They handle payment data under their own privacy policies and PCI-DSS compliance.
              </li>
              <li>
                <strong className="text-slate-300">Game publishers:</strong> solely the in-game ID and item quantity required to complete top-up delivery.
              </li>
              <li>
                <strong className="text-slate-300">Legal authorities:</strong> when required by law, court order, or governmental request.
              </li>
              <li>
                <strong className="text-slate-300">Business transfers:</strong> in the event of a merger, acquisition, or asset sale, your data may be transferred with appropriate notice.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">5. Data Security</h2>
            <p>
              We implement industry-standard security measures to protect your data, including SSL/TLS encryption for all data in transit, bcrypt hashing for passwords, and access controls limiting data access to authorized personnel only. Payment data is handled exclusively by PCI-DSS certified processors — we never store raw card numbers on our servers. Despite these safeguards, no system is completely secure, and we cannot guarantee absolute security.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">6. Cookies and Tracking</h2>
            <p className="mb-3">We use cookies and similar technologies to:</p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>Maintain your login session and preferences.</li>
              <li>Analyze site traffic and user behavior (anonymized).</li>
              <li>Prevent fraud and abuse.</li>
            </ul>
            <p className="mt-3">
              You can disable cookies in your browser settings. Note that some features may not function properly without them. We do not use cookies for third-party advertising.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">7. Data Retention</h2>
            <p>
              We retain your personal data for as long as your account is active or as needed to provide services. Transaction records are kept for a minimum of 5 years to comply with Vietnamese accounting regulations. You may request deletion of your account at any time; however, some data may be retained for legal or fraud-prevention purposes.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">8. Children's Privacy</h2>
            <p>
              CheapTop is not directed at children under the age of 13. We do not knowingly collect personal information from children under 13. If you believe a child has provided us with personal data, please contact us immediately and we will promptly delete the information.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">9. Your Rights</h2>
            <p className="mb-3">You have the right to:</p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>Access and review your personal data via account settings.</li>
              <li>Correct inaccurate or outdated information.</li>
              <li>Request deletion of your account and associated data.</li>
              <li>Opt out of marketing communications at any time.</li>
              <li>Request a portable copy of your data in a machine-readable format.</li>
            </ul>
            <p className="mt-3">To exercise any of these rights, contact us at <span className="text-brand-400">privacy@cheaptop.vn</span>. We will respond within 30 days.</p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">10. Changes to This Policy</h2>
            <p>
              We may update this Privacy Policy from time to time. We will notify you of significant changes via email or a notice on our website. Your continued use of CheapTop after changes are posted constitutes your acceptance of the revised policy.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">11. Contact</h2>
            <p>
              For privacy-related inquiries, contact our Data Protection team at{' '}
              <span className="text-brand-400">privacy@cheaptop.vn</span> or write to us at our registered office in Ho Chi Minh City, Vietnam.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
