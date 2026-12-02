import { Shield } from 'lucide-react';

export function PrivacyPolicyView() {
  return (
    <article className="mx-auto max-w-3xl">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-10 shadow-xs">
        <div className="border-b border-slate-100 dark:border-slate-800 pb-6">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>Legal &amp; Privacy</span>
          </div>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
            Privacy Policy for NicheScope
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Last updated: December 1, 2026
          </p>
        </div>

        <div className="mt-8 space-y-7 text-sm sm:text-[15px] text-slate-700 dark:text-slate-300 leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              1. Introduction
            </h2>
            <p>
              NicheScope (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;the app&rdquo;) is an AI-powered tool that helps content creators discover niches, trending topics, and content ideas. This policy explains what information we collect, how we use it, and your choices.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              2. Information We Collect
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Account information:</span> When you sign in with Google, we receive your name, email address, and profile photo through Google Sign-In (Firebase Authentication). We do not receive your Google password.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Search queries:</span> The topics you search for.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Saved content:</span> Ideas you choose to save and your search history, linked to your account.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Guest usage:</span> If you use the app without signing in, we may store a simple search counter in your browser to apply the guest search limit.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Technical data:</span> Basic information such as browser type and device type, and basic error logs, used to keep the app working.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              3. How We Use Your Information
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>To provide the search service and show your results.</li>
              <li>To save your history and saved ideas so you can see them later.</li>
              <li>To apply guest limits and protect the app from misuse.</li>
              <li>To fix errors and improve the app.</li>
            </ul>
            <p className="pt-1 font-medium text-slate-800 dark:text-slate-200">
              We do not sell your personal information. We do not use your data for advertising.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              4. Third-Party Services
            </h2>
            <p>
              We use services provided by Google, including Firebase Authentication, Firestore database, and the Gemini API (including Google Search grounding). Your search queries are sent to the Gemini API to generate results. These services process data under Google&rsquo;s own privacy policies. Please do not enter sensitive personal information in the search box.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              5. Cookies and Local Storage
            </h2>
            <p>
              We use browser storage only for essential functions such as keeping you signed in, remembering your theme (light/dark), and counting guest searches.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              6. Data Retention
            </h2>
            <p>
              Your history and saved ideas are kept until you delete them. You can delete your history or saved ideas at any time inside the app, or use &ldquo;Delete my data&rdquo; in the profile menu. To request deletion of your account, contact us at the email below.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              7. Data Security
            </h2>
            <p>
              We use Firebase security features to protect your data. However, no online service is completely secure, so we cannot guarantee absolute security.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              8. AI-Generated Content
            </h2>
            <p>
              Results are generated by AI and may contain mistakes or outdated information. Please verify important facts before using or publishing them.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              9. Children&rsquo;s Privacy
            </h2>
            <p>
              NicheScope is not intended for children under 13. We do not knowingly collect personal information from children under 13.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              10. Your Rights
            </h2>
            <p>
              You can access, delete, or request deletion of your data, and you can stop using the app at any time. For requests, contact us at the email below.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              11. Changes to This Policy
            </h2>
            <p>
              We may update this policy from time to time. The &ldquo;Last updated&rdquo; date at the top shows when it was last changed.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              12. Contact Us
            </h2>
            <p>
              If you have questions about this policy, contact:{' '}
              <a
                href="mailto:dilhartfull@gmail.com"
                className="font-medium text-blue-600 dark:text-blue-400 hover:underline"
              >
                dilhartfull@gmail.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
