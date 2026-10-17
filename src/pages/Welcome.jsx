import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

const STEPS = [
  {
    title: 'Browse for free',
    body: 'See real listings — photos, price, location, description. No account, no payment to look.',
  },
  {
    title: 'Pay $2, once',
    body: 'Found somewhere you like? Pay a single $2 fee via EcoCash, Omari, or InnBucks.',
  },
  {
    title: 'Unlocked, for good',
    body: 'That one payment unlocks every landlord\u2019s contact details — message as many as you want, for as long as you\u2019re searching.',
  },
]

const FAQS = [
  {
    q: 'Is this legit? I\u2019ve never heard of RentWave.',
    a: 'We\u2019re a new platform focused on one thing: making it easy for tenants to find real landlords without paying an agent\u2019s commission. Every listing is reviewed before it goes live.',
  },
  {
    q: 'What if I pay and don\u2019t find a place?',
    a: 'Your $2 unlock never expires \u2014 keep browsing and contacting new landlords for as long as you\u2019re looking, at no extra cost.',
  },
  {
    q: 'Why isn\u2019t it free?',
    a: 'Browsing is free. The $2 fee keeps out spam and fake listings \u2014 every contact you unlock is from someone serious about finding a place, and it\u2019s what keeps listings free for landlords too.',
  },
  {
    q: 'What payment methods work?',
    a: 'EcoCash, Omari, and InnBucks \u2014 pay directly from your phone, no card needed.',
  },
]

function useGoogleFonts() {
  useEffect(() => {
    const id = 'welcome-fonts'
    if (document.getElementById(id)) return
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap'
    document.head.appendChild(link)
  }, [])
}

// The signature element: a mocked landlord contact card that unlocks on
// load — blur lifts, padlock flips open, details resolve. This is a
// literal picture of what $2 actually buys, rather than a stock photo.
function UnlockCard() {
  return (
    <div className="unlock-card relative mx-auto w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-indigo-950/10">
      <div className="flex items-center justify-between">
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
          Landlord contact
        </span>
        <span className="unlock-badge flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 text-slate-900 shadow-sm">
          <svg className="lock-icon h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
            <path className="shackle" strokeLinecap="round" strokeLinejoin="round" d="M8 10.5V7.5a4 4 0 1 1 8 0v3" />
            <rect x="5.5" y="10.5" width="13" height="9" rx="2" />
          </svg>
        </span>
      </div>

      <div className="unlock-content mt-5 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
          T
        </span>
        <div>
          <p className="font-['Space_Grotesk'] text-base font-semibold text-slate-900">Tendai M.</p>
          <p className="text-sm text-slate-500">Landlord &middot; Avondale, Harare</p>
        </div>
      </div>

      <div className="unlock-content mt-5 space-y-2 border-t border-dashed border-slate-200 pt-4 text-sm">
        <p className="flex items-center justify-between">
          <span className="text-slate-500">Phone</span>
          <span className="font-['IBM_Plex_Mono'] text-slate-900">+263 77 &bull;&bull;&bull; 4821</span>
        </p>
        <p className="flex items-center justify-between">
          <span className="text-slate-500">Email</span>
          <span className="font-['IBM_Plex_Mono'] text-slate-900">tendai&bull;&bull;&bull;@mail.com</span>
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
        <span className="text-xs font-medium text-slate-500">Unlocked with</span>
        <span className="font-['IBM_Plex_Mono'] text-sm font-semibold text-slate-900">$2.00 &middot; once</span>
      </div>
    </div>
  )
}

function CtaButton({ className = '' }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.98] ${className}`}
    >
      Browse listings
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
      </svg>
    </Link>
  )
}

function FaqItem({ item, isOpen, onToggle }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
        aria-expanded={isOpen}
      >
        <span className="font-medium text-slate-900">{item.q}</span>
        <svg
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-45' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.5}
        >
          <path strokeLinecap="round" d="M12 5v14M5 12h14" />
        </svg>
      </button>
      <div
        className={`grid transition-all duration-200 ease-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
      >
        <div className="overflow-hidden px-5">
          <p className="pb-4 text-sm leading-relaxed text-slate-600">{item.a}</p>
        </div>
      </div>
    </div>
  )
}

export default function Welcome() {
  useGoogleFonts()
  const [listingCount, setListingCount] = useState(null)
  const [openFaq, setOpenFaq] = useState(0)

  useEffect(() => {
    api.get('/properties/')
      .then((res) => setListingCount(Array.isArray(res.data) ? res.data.length : null))
      .catch(() => setListingCount(null))
  }, [])

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <style>{`
        @keyframes unlockBlurLift {
          0%   { filter: blur(6px); }
          60%  { filter: blur(6px); }
          100% { filter: blur(0); }
        }
        @keyframes unlockShackle {
          0%   { transform: translateY(0) rotate(0deg); }
          55%  { transform: translateY(0) rotate(0deg); }
          75%  { transform: translateY(-2px) rotate(-18deg); }
          100% { transform: translateY(-2px) rotate(-18deg); }
        }
        @keyframes unlockGlow {
          0%   { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0); }
          65%  { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0); }
          80%  { box-shadow: 0 0 0 10px rgba(251, 191, 36, 0.25); }
          100% { box-shadow: 0 0 0 0 rgba(251, 191, 36, 0); }
        }
        .unlock-card .unlock-content { animation: unlockBlurLift 1.8s ease-out both; }
        .unlock-card .lock-icon .shackle { transform-origin: 8px 10px; animation: unlockShackle 1.8s ease-out both; }
        .unlock-card .unlock-badge { animation: unlockGlow 1.8s ease-out both; }

        @media (prefers-reduced-motion: reduce) {
          .unlock-card .unlock-content,
          .unlock-card .lock-icon .shackle,
          .unlock-card .unlock-badge {
            animation: none !important;
            filter: none !important;
            transform: none !important;
          }
        }
      `}</style>

      {/* Minimal brand mark only — no nav links, one path through this page. */}
      <div className="flex justify-center pt-6">
        <span className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
            R
          </span>
          <span className="font-['Space_Grotesk'] text-base font-semibold tracking-tight text-slate-900">RentWave</span>
        </span>
      </div>

      {/* Hero */}
      <section className="mx-auto mt-8 max-w-6xl px-6 sm:mt-12">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.15em] text-indigo-700">
              Rental leads, unlocked
            </p>
            <h1 className="mt-5 font-['Space_Grotesk'] text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
              Stop paying agent fees on every single lead.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-600">
              Browse real rental listings across Zimbabwe. Pay <span className="font-['IBM_Plex_Mono'] font-semibold text-slate-900">$2</span> once
              — unlock every landlord's contact details, forever.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <CtaButton />
              {listingCount !== null && listingCount > 0 && (
                <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="font-['IBM_Plex_Mono']">{listingCount}</span> listings available now
                </span>
              )}
            </div>
          </div>

          <UnlockCard />
        </div>
      </section>

      {/* How it works — a real sequence, so numbered stops are earned here */}
      <section className="mx-auto mt-24 max-w-5xl px-6">
        <h2 className="text-center font-['Space_Grotesk'] text-2xl font-bold text-slate-900 sm:text-3xl">How it works</h2>

        <div className="relative mt-12 grid gap-8 sm:grid-cols-3">
          <div className="pointer-events-none absolute left-0 right-0 top-5 hidden h-px bg-slate-200 sm:block" />
          {STEPS.map((step, index) => {
            const isLast = index === STEPS.length - 1
            return (
              <div key={step.title} className="relative">
                <span
                  className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold ${
                    isLast ? 'bg-amber-400 text-slate-900' : 'bg-indigo-600 text-white'
                  }`}
                >
                  {isLast ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  ) : (
                    index + 1
                  )}
                </span>
                <h3 className="mt-4 font-['Space_Grotesk'] text-lg font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Pricing — styled like the mobile-money confirmation this audience already trusts */}
      <section className="mx-auto mt-24 max-w-md px-6">
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 p-6">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
            RentWave &middot; Unlock receipt
          </p>
          <div className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Item</span>
              <span className="font-medium text-slate-900">Landlord contact access</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Coverage</span>
              <span className="font-medium text-slate-900">Every landlord</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Expires</span>
              <span className="font-medium text-slate-900">Never</span>
            </div>
          </div>
          <div className="my-5 border-t border-dashed border-slate-300" />
          <div className="flex items-center justify-between">
            <span className="font-['Space_Grotesk'] text-base font-semibold text-slate-900">Total</span>
            <span className="font-['IBM_Plex_Mono'] text-2xl font-semibold text-slate-900">$2.00</span>
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-slate-500">
          Pay with EcoCash, Omari, or InnBucks — no card needed.
        </p>
      </section>

      {/* FAQ */}
      <section className="mx-auto mt-24 max-w-2xl px-6">
        <h2 className="text-center font-['Space_Grotesk'] text-2xl font-bold text-slate-900 sm:text-3xl">Common questions</h2>
        <div className="mt-8 space-y-3">
          {FAQS.map((item, index) => (
            <FaqItem
              key={item.q}
              item={item}
              isOpen={openFaq === index}
              onToggle={() => setOpenFaq(openFaq === index ? -1 : index)}
            />
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="mx-auto my-24 max-w-2xl px-6 text-center">
        <h2 className="font-['Space_Grotesk'] text-2xl font-bold text-slate-900 sm:text-3xl">Ready to find your next place?</h2>
        <div className="mt-6 flex justify-center">
          <CtaButton />
        </div>
        <p className="mt-4 text-sm text-slate-500">Free to browse — pay only when you're ready to unlock contacts.</p>
      </section>
    </div>
  )
}