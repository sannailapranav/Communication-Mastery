import React from 'react';
import {
  Compass,
  Sparkles,
  ArrowRight,
  Languages,
  MessageSquare,
  Zap
} from 'lucide-react';

interface LandingPageProps {
  onStartLearning: () => void;
  onSignIn: () => void;
  onExploreFrameworks: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onStartLearning,
  onSignIn,
  onExploreFrameworks
}) => {
  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 selection:bg-indigo-500/20 selection:text-indigo-600 dark:selection:text-indigo-400">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/90 dark:border-zinc-800/80 py-20 lg:py-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-800/60 bg-indigo-50/80 dark:bg-indigo-950/40 px-3.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 mb-6 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Infirien — Pause. See Clearly. Respond.</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50 leading-[1.15]">
            Learn to respond with calm, clarity, and maturity.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600 dark:text-zinc-300 leading-relaxed font-normal">
            A simple, playful daily practice app for anyone aged 6 to 60—built on 10 timeless psychological frameworks, bite-sized tap games, and Sākshi, your calm witness AI mentor.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              id="landing-hero-start-btn"
              onClick={onStartLearning}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-7 py-3.5 text-base font-bold shadow-xs hover:shadow-sm transition-all cursor-pointer"
            >
              <span>Start Learning</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              id="landing-hero-signin-btn"
              onClick={onSignIn}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-7 py-3.5 text-base font-bold text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all shadow-2xs cursor-pointer"
            >
              Sign In to Your Account
            </button>
          </div>

          <div className="mt-14 border-t border-slate-200 dark:border-zinc-800/80 pt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-xs font-medium text-slate-600 dark:text-zinc-400">
            <div>
              <p className="text-slate-900 dark:text-zinc-100 font-bold text-sm sm:text-base">10 Core Frameworks</p>
              <p className="text-slate-500 dark:text-zinc-400">Explained in 20 seconds</p>
            </div>
            <div>
              <p className="text-slate-900 dark:text-zinc-100 font-bold text-sm sm:text-base">Zero-Typing Tap Games</p>
              <p className="text-slate-500 dark:text-zinc-400">6 quick rounds, streaks &amp; XP</p>
            </div>
            <div>
              <p className="text-slate-900 dark:text-zinc-100 font-bold text-sm sm:text-base">1-Tap Inline Translate</p>
              <p className="text-slate-500 dark:text-zinc-400">Flip cards into your language</p>
            </div>
            <div>
              <p className="text-slate-900 dark:text-zinc-100 font-bold text-sm sm:text-base">Practice With Sākshi AI</p>
              <p className="text-slate-500 dark:text-zinc-400">Calm witness life roleplay</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works / 4 Pillars Section */}
      <section className="py-16 lg:py-20 border-b border-slate-200/90 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">How Infirien Works</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              «Pause before reacting. See what’s really happening. Respond with dignity.»
            </h2>
            <p className="mt-4 text-slate-600 dark:text-zinc-300 leading-relaxed">
              Good communication isn’t about fancy vocabulary or winning arguments. It’s the everyday habit of staying steady, hearing others clearly, and expressing yourself with warmth and honesty.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white mb-4 shadow-2xs">
                <Compass className="h-5 w-5" />
              </div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-100">1. 10 Core Frameworks</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                Simple everyday tools like <em>Pause &amp; Observe</em>, <em>Calm Boundary</em>, and <em>Empathy Mirror</em>—explained in 20 seconds.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white mb-4 shadow-2xs">
                <Zap className="h-5 w-5" />
              </div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-100">2. Zero-Typing Tap Games</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                6 quick, interactive tap exercises per level with instant feedback, streaks, and XP—effortless and fun for every age.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white mb-4 shadow-2xs">
                <Languages className="h-5 w-5" />
              </div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-100">3. 1-Tap Inline Translate</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                Flip any lesson, situation, or answer chip between English and your preferred language right inside the card.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 dark:bg-indigo-500 text-white mb-4 shadow-2xs">
                <MessageSquare className="h-5 w-5" />
              </div>
              <h3 className="text-base font-display font-bold text-slate-900 dark:text-zinc-100">4. Practice With Sākshi AI</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-zinc-400 leading-relaxed">
                Roleplay real-life family, friendship, and emotional situations with a calm, non-judgmental witness mentor.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Everyday Life-Skill Journey */}
      <section className="py-16 lg:py-24 border-b border-slate-200/90 dark:border-zinc-800/80 bg-[#FAF9F6] dark:bg-zinc-950">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Everyday Life Skills</span>
            <h2 className="mt-2 text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              From Reactive Habits to Calm Maturity
            </h2>
            <p className="mt-3 text-slate-600 dark:text-zinc-300 leading-relaxed">
              75 short, tap-only levels built around 10 everyday psychological frameworks—designed for kids, teens, parents, and adults alike.
            </p>
          </div>

          <div className="space-y-5">
            <div className="group rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800/60 transition-all flex flex-col sm:flex-row items-start gap-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 font-bold text-indigo-600 dark:text-indigo-400 text-lg border border-indigo-200 dark:border-indigo-800/60 transition-colors group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 dark:group-hover:bg-indigo-500 dark:group-hover:border-indigo-500 group-hover:shadow-xs">
                01
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-zinc-100">Pause &amp; Emotional Steadiness</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  Catch frustration before it spills out, notice what you feel underneath the reaction, and make space for emotions before rushing to fix things.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-slate-600 dark:text-zinc-300">
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Pause &amp; Observe</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Feelings Before Fixes</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">De-escalate Heat</span>
                </div>
              </div>
            </div>

            <div className="group rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800/60 transition-all flex flex-col sm:flex-row items-start gap-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 font-bold text-indigo-600 dark:text-indigo-400 text-lg border border-indigo-200 dark:border-indigo-800/60 transition-colors group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 dark:group-hover:bg-indigo-500 dark:group-hover:border-indigo-500 group-hover:shadow-xs">
                02
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-zinc-100">Honest &amp; Gentle Expression</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  Share your own experience without pointing fingers, ask clearly for what you need, and feel comfortable admitting when you are still figuring something out.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-slate-600 dark:text-zinc-300">
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">I-Statement Instead of Blame</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Clear Ask</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Honest &ldquo;I Don&rsquo;t Know&rdquo;</span>
                </div>
              </div>
            </div>

            <div className="group rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800/60 transition-all flex flex-col sm:flex-row items-start gap-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 font-bold text-indigo-600 dark:text-indigo-400 text-lg border border-indigo-200 dark:border-indigo-800/60 transition-colors group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 dark:group-hover:bg-indigo-500 dark:group-hover:border-indigo-500 group-hover:shadow-xs">
                03
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-zinc-100">Kind Boundaries &amp; Deep Empathy</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  Say no with warmth instead of guilt, mirror what someone else is really feeling, and get curious instead of defensive when criticism arrives.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-slate-600 dark:text-zinc-300">
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Calm Boundary</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Empathy Mirror</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Curiosity Over Defensiveness</span>
                </div>
              </div>
            </div>

            <div className="group rounded-2xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-6 shadow-2xs hover:shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800/60 transition-all flex flex-col sm:flex-row items-start gap-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/50 font-bold text-indigo-600 dark:text-indigo-400 text-lg border border-indigo-200 dark:border-indigo-800/60 transition-colors group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600 dark:group-hover:bg-indigo-500 dark:group-hover:border-indigo-500 group-hover:shadow-xs">
                04
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-display font-bold text-slate-900 dark:text-zinc-100">Bridging Tension &amp; Real-Life Roleplay</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
                  Turn everyday family and friendship misunderstandings into honest connection—then practice your own real situations one-on-one with Sākshi AI.
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-slate-600 dark:text-zinc-300">
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Acknowledge &amp; Bridge</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Daily Situations</span>
                  <span className="rounded-lg bg-slate-100 dark:bg-zinc-800 px-2.5 py-1 border border-slate-200 dark:border-zinc-700">Sākshi AI Witness</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Real-Life Example Contrast */}
      <section className="py-16 lg:py-20 border-b border-slate-200/90 dark:border-zinc-800/80 bg-white dark:bg-zinc-900/60">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Everyday Example</span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-display font-extrabold tracking-tight text-slate-900 dark:text-zinc-50">
              See the Shift: Acknowledge &amp; Bridge in Action
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-zinc-300">
              Handling a heated misunderstanding with a close friend or family member—without snapping back or shutting down.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-rose-200 dark:border-rose-900/50 pb-3 mb-3">
                <span className="text-xs font-mono font-bold uppercase text-rose-700 dark:text-rose-400">Reactive Reply</span>
                <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">Defensive &amp; Heated</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold mb-2">
                SITUATION: A close friend or family member says, &ldquo;You never make time for me anymore—you only care about yourself!&rdquo;
              </p>
              <p className="text-sm text-slate-700 dark:text-zinc-300 italic leading-relaxed">
                &ldquo;That&rsquo;s completely unfair! I&rsquo;ve been exhausted all week and you always exaggerate. Why do you always blame me when I&rsquo;m already trying my best?&rdquo;
              </p>
              <div className="mt-4 pt-3 border-t border-rose-200 dark:border-rose-900/50 text-xs text-rose-800 dark:text-rose-300">
                <strong>What happens:</strong> Both people feel unheard, voices get louder, and the real hurt underneath never gets healed.
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 p-6 shadow-2xs">
              <div className="flex items-center justify-between border-b border-emerald-200 dark:border-emerald-900/50 pb-3 mb-3">
                <span className="text-xs font-mono font-bold uppercase text-emerald-800 dark:text-emerald-300">Calm Infirien Response</span>
                <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">Acknowledge → Bridge</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400 font-semibold mb-2">
                SITUATION: A close friend or family member says, &ldquo;You never make time for me anymore—you only care about yourself!&rdquo;
              </p>
              <p className="text-sm text-slate-800 dark:text-zinc-200 leading-relaxed font-medium">
                &ldquo;I can hear how hurt and left out you&rsquo;ve been feeling lately, and you really matter to me (<strong>Acknowledge</strong>). This week overwhelmed me and I dropped the ball—can we sit down together this evening and properly catch up? (<strong>Bridge</strong>)&rdquo;
              </p>
              <div className="mt-4 pt-3 border-t border-emerald-200 dark:border-emerald-900/50 text-xs text-emerald-900 dark:text-emerald-300">
                <strong>Why it works:</strong> Drops the tension in seconds, honors their feelings without losing your dignity, and opens a warm path forward.
              </div>
            </div>
          </div>

          <div className="mt-8 text-center">
            <button
              onClick={onExploreFrameworks}
              className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 underline underline-offset-4 cursor-pointer transition-colors"
            >
              <span>Explore the frameworks library</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="py-20 bg-slate-900 dark:bg-zinc-900 text-white border-t border-slate-800 dark:border-zinc-800">
        <div className="mx-auto max-w-4xl px-4 text-center">
          <h2 className="text-3xl sm:text-4xl font-display font-extrabold tracking-tight">
            Start your calm journey today.
          </h2>
          <p className="mt-4 text-slate-300 dark:text-zinc-400 text-base max-w-xl mx-auto leading-relaxed">
            Practice for just a few minutes a day with 10 everyday frameworks, playful tap lessons, and calm guidance from Sākshi.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              id="landing-cta-btn"
              onClick={onStartLearning}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3.5 text-base font-bold shadow-md transition-all cursor-pointer"
            >
              <span>Start Learning</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              id="landing-cta-signin-btn"
              onClick={onSignIn}
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border border-slate-700 dark:border-zinc-700 bg-slate-800/80 dark:bg-zinc-800 px-8 py-3.5 text-base font-bold text-slate-100 hover:bg-slate-800 dark:hover:bg-zinc-700 transition-all cursor-pointer"
            >
              Sign In to Your Account
            </button>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 dark:border-zinc-800 bg-[#FAF9F6] dark:bg-zinc-950 py-8 text-center text-xs text-slate-500 dark:text-zinc-500">
        <div className="mx-auto max-w-5xl px-4">
          <p className="font-semibold text-slate-800 dark:text-zinc-300">Infirien — Pause. See Clearly. Respond.</p>
          <p className="mt-1">
            10 timeless psychological frameworks, zero-typing tap practice, and calm guidance from Sākshi.
          </p>
        </div>
      </footer>
    </div>
  );
};
