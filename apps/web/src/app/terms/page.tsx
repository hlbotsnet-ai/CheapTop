import { Navbar } from '@/components/public/Navbar';
import { Footer } from '@/components/public/Footer';

export const metadata = { title: 'Terms of Service | CheapTop' };

export default function TermsPage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 pt-28 pb-24">
        <p className="text-brand-400 text-sm font-semibold uppercase tracking-widest mb-3">Legal</p>
        <h1 className="text-4xl font-black text-white mb-2">Terms of Service</h1>
        <p className="text-slate-500 text-sm mb-12">Last updated: June 1, 2025</p>

        <div className="space-y-10 text-slate-300 text-sm leading-relaxed">
          <section>
            <h2 className="text-white font-bold text-base mb-3">1. Acceptance of Terms</h2>
            <p>
              By accessing or using CheapTop's services, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any part of these terms, please discontinue use of our services immediately. These terms apply to all visitors, users, and others who access or use the service.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">2. Description of Service</h2>
            <p>
              CheapTop is an online game top-up platform that enables users to purchase in-game currencies such as diamonds, coins, gems, and other digital items for 100+ popular titles at competitive prices. We act as an authorized intermediary between game publishers and end users. All digital goods are delivered electronically and are non-tangible.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">3. User Accounts</h2>
            <p className="mb-3">When you create an account with CheapTop, you are responsible for:</p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>Providing accurate, current, and complete registration information.</li>
              <li>Maintaining the confidentiality of your password and account credentials.</li>
              <li>Notifying us immediately of any unauthorized access or security breach.</li>
              <li>All activities that occur under your account, whether or not authorized by you.</li>
              <li>Ensuring your account information remains up to date at all times.</li>
            </ul>
            <p className="mt-3">
              CheapTop reserves the right to terminate accounts that violate these terms, with or without prior notice.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">4. Purchases and Pricing</h2>
            <p className="mb-3">
              All transactions are processed in Vietnamese Dong (VND). Displayed prices are final and include applicable taxes where required by law. By completing a purchase, you authorize CheapTop to charge your selected payment method for the total amount shown at checkout.
            </p>
            <p>
              CheapTop reserves the right to modify prices at any time without prior notice. However, price changes will not affect orders that have already been confirmed and paid. In the event of a pricing error, we will notify you and offer the option to proceed at the correct price or cancel the order.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">5. Delivery of Digital Goods</h2>
            <p className="mb-3">
              Digital items are delivered automatically to the in-game account or ID specified during checkout. Delivery typically occurs within minutes of payment confirmation. In rare cases involving high demand or technical issues, delivery may take up to 24 hours.
            </p>
            <p>
              It is your responsibility to provide the correct in-game ID, server, and any other required details. CheapTop is not liable for failed or incorrect deliveries caused by inaccurate information provided by the user.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">6. Prohibited Conduct</h2>
            <p className="mb-3">You agree not to engage in any of the following:</p>
            <ul className="list-disc list-inside space-y-2 text-slate-400 pl-2">
              <li>Using fraudulent, stolen, or unauthorized payment methods.</li>
              <li>Filing false chargeback claims after successfully receiving digital goods.</li>
              <li>Using bots, scripts, or automated tools to manipulate the platform.</li>
              <li>Reselling CheapTop services without express written permission.</li>
              <li>Attempting to exploit vulnerabilities or disrupt platform operations.</li>
              <li>Impersonating another user, CheapTop staff, or any other entity.</li>
              <li>Any activity that violates applicable laws or regulations of Vietnam.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">7. Intellectual Property</h2>
            <p>
              All content on CheapTop — including but not limited to logos, text, graphics, interfaces, and software — is owned by or licensed to CheapTop and protected by applicable intellectual property laws. You may not reproduce, distribute, modify, or create derivative works without our prior written consent. Game names, logos, and assets remain the property of their respective publishers.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">8. Limitation of Liability</h2>
            <p>
              To the maximum extent permitted by law, CheapTop shall not be liable for any indirect, incidental, special, consequential, or punitive damages — including but not limited to loss of profits, data, goodwill, or service interruption — arising from your use of, or inability to use, our services. Our total liability for any claim arising from or relating to these terms or your use of the service shall not exceed the amount you paid to CheapTop in the 30 days prior to the event giving rise to the claim.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">9. Modifications to Terms</h2>
            <p>
              CheapTop reserves the right to update these Terms of Service at any time. We will notify users of material changes via email or a prominent notice on our website at least 7 days before the changes take effect. Continued use of the service after changes take effect constitutes acceptance of the revised terms.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">10. Governing Law</h2>
            <p>
              These terms are governed by and construed in accordance with the laws of the Socialist Republic of Vietnam. Any disputes arising from these terms or your use of CheapTop services shall be subject to the exclusive jurisdiction of competent courts in Ho Chi Minh City, Vietnam.
            </p>
          </section>

          <section>
            <h2 className="text-white font-bold text-base mb-3">11. Contact</h2>
            <p>
              For questions regarding these Terms of Service, please contact us at{' '}
              <span className="text-brand-400">support@cheaptop.vn</span> or call{' '}
              <span className="text-brand-400">1900 1234</span> (daily, 8:00 AM – 10:00 PM).
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
