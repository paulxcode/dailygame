const CONTACT = 'trifanpaul99@gmail.com'

export default function Legal({
  kind,
  onBack,
}: {
  kind: 'privacy' | 'terms'
  onBack: () => void
}) {
  return (
    <div className="relative min-h-screen">
      <div className="scanlines" aria-hidden="true" />
      <div className="mx-auto max-w-2xl px-4 py-8">
        <button
          onClick={onBack}
          className="arcade-btn mb-6 bg-slate-700 px-3 py-2 text-white"
        >
          Back
        </button>
        <div className="arcade-card p-6">
          <h1 className="pixel glow-cyan text-[14px] text-cyan-300">
            {kind === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
          </h1>
          <p className="pixel mt-2 text-[8px] uppercase text-slate-400">Last updated 25 November 2026</p>
          <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-300">
            {kind === 'privacy' ? <Privacy /> : <Terms />}
          </div>
        </div>
      </div>
    </div>
  )
}

function Privacy() {
  return (
    <>
      <h2 className="pixel text-[9px] text-cyan-300">What we collect</h2>
      <p>
        Your email address (used to sign in), an optional display name, the goals you select, the
        tasks you create, and the dates and XP of tasks you complete. Nothing else is collected.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Why we collect it</h2>
      <p>
        Only to run the app: authenticate you, build your daily task list, and show your progress.
        The legal basis is performance of the service you asked for.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Where it is stored</h2>
      <p>
        Data is stored in Supabase (PostgreSQL) with row-level security, so your rows are only
        readable by your account. Your login token is kept in your device's local storage. We do
        not use cookies, analytics, or third-party trackers.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Who we share it with</h2>
      <p>
        Supabase acts as our hosting and authentication processor. We do not sell or share your
        data with anyone else.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">How long we keep it</h2>
      <p>
        Until you delete it. “Delete all my data” in Settings removes your profile, tasks and
        completion history. To also remove the email identity itself, email {CONTACT}.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Your rights</h2>
      <p>
        You can access and delete your data at any time. Depending on where you live you may also
        have rights to correct, export, restrict or object to processing. Contact {CONTACT} to
        exercise them.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Children</h2>
      <p>This app is not directed at children under 16, and we do not knowingly collect their data.</p>

      <h2 className="pixel text-[9px] text-cyan-300">Contact</h2>
      <p>{CONTACT}</p>
    </>
  )
}

function Terms() {
  return (
    <>
      <h2 className="pixel text-[9px] text-cyan-300">Using the app</h2>
      <p>
        dailygame is a personal task and habit tracker. You may use it for your own personal
        purposes. You must be old enough to consent to data processing where you live.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Your account</h2>
      <p>
        Keep your password private. You are responsible for activity under your account. Use a real
        email you control.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Acceptable use</h2>
      <p>
        Do not attempt to access other users' data, break or overload the service, or use it to
        break the law. We may suspend accounts that abuse the service.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">No professional advice</h2>
      <p>
        The app helps you track goals. It is not medical, financial, legal or career advice. Task
        suggestions are generic and you are responsible for what you choose to do.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">No warranty</h2>
      <p>
        The app is provided “as is”, without warranties of any kind. It may be unavailable or lose
        data; keep your own records of anything important.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Liability</h2>
      <p>
        To the extent permitted by law, we are not liable for indirect or consequential damages
        arising from your use of the app.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Ending use</h2>
      <p>
        You can stop using the app and delete your data at any time. We may end access for abuse of
        these terms.
      </p>

      <h2 className="pixel text-[9px] text-cyan-300">Governing law</h2>
      <p>These terms are governed by the laws of Romania, without regard to conflict-of-law rules.</p>

      <h2 className="pixel text-[9px] text-cyan-300">Contact</h2>
      <p>{CONTACT}</p>
    </>
  )
}
