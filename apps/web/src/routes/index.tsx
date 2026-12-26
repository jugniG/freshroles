import { createFileRoute, Link } from '@tanstack/react-router'
import { Tabs, Tab } from '@heroui/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import {
  RiInboxLine,
  RiCheckLine,
  RiSettingsLine,
  RiMailLine,
  RiLinkM,
} from 'react-icons/ri'
import { FaReddit, FaXTwitter, FaLinkedinIn } from 'react-icons/fa6'
import { Brand } from '#/components/Brand'
import { authClient } from '#/lib/auth-client'
import {
  isValidPortfolioUrl,
  normalizePortfolioUrl,
  savePendingPortfolioUrl,
} from '#/lib/pending-portfolio'
// import { PricingSection } from '#/components/pricing/PricingSection'
import { ThreadCard } from '#/components/dashboard/atoms/ThreadCard'
import { EmptyState } from '#/components/dashboard/atoms/EmptyState'
import { ChannelFilterPills, type ChannelKey } from '#/components/dashboard/atoms/ChannelFilterPills'
import { DEMO_DASHBOARD_DATA } from '#/components/dashboard/demo-data'

export const Route = createFileRoute('/')({
  component: Home,
})

const NAV_LINKS = [
  { label: 'How it works', to: '#how-it-works' },
  // { label: 'Pricing', to: '/pricing' },
]

const SOURCE_LOGOS = [
  { icon: FaLinkedinIn, alt: 'LinkedIn', color: '#0A66C2' },
  { icon: FaXTwitter, alt: 'X', color: '#18181B' },
  { icon: FaReddit, alt: 'Reddit', color: '#FF4500' },
]

const TITLE_GRADIENT: CSSProperties = {
  background: 'linear-gradient(90deg, #FF7059 0%, #F87986 25%, #E987B7 50%, #B98BDE 72%, #7E9FEA 100%)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  backgroundSize: '200% auto',
  animation: 'shimmer 6s linear infinite',
}

type DemoTab = 'jobs' | 'profile'

function DemoDashboard({
  tab,
  onTabChange,
}: {
  tab: DemoTab
  onTabChange: (tab: DemoTab) => void
}) {
  const [activeTab, setActiveTab] = useState<'active' | 'completed'>('active')
  const [selectedChannel, setSelectedChannel] = useState<ChannelKey>('reddit')
  const [demoName, setDemoName] = useState(DEMO_DASHBOARD_DATA.name)
  const [demoUrl, setDemoUrl] = useState(DEMO_DASHBOARD_DATA.url)
  const [demoDescription, setDemoDescription] = useState(DEMO_DASHBOARD_DATA.description)
  const [demoAudience, setDemoAudience] = useState(DEMO_DASHBOARD_DATA.targetAudience)
  const [demoKeywords, setDemoKeywords] = useState(DEMO_DASHBOARD_DATA.keywords.join(', '))
  const [demoSaved, setDemoSaved] = useState(false)
  const [demoNotifyInbounds, setDemoNotifyInbounds] = useState(true)

  // Per-channel counts computed from the static snapshot - no fetching
  const counts = useMemo(() => {
    const c: Record<ChannelKey, number> = { reddit: 0, twitter: 0, linkedin: 0 }
    for (const t of DEMO_DASHBOARD_DATA.threads) {
      if (t.channel === 'reddit' || t.channel === 'twitter' || t.channel === 'linkedin') c[t.channel]++
    }
    return c
  }, [])

  // Filter the in-memory snapshot client-side (mirrors backend listThreads ordering)
  const threads = useMemo(() => {
    const priorityRank: Record<string, number> = { high: 0, medium: 1, low: 2 }
    return DEMO_DASHBOARD_DATA.threads
      .filter((t) => t.isDone === (activeTab === 'completed'))
      .filter((t) => t.channel === selectedChannel)
      .sort(
        (a, b) =>
          (priorityRank[a.priority ?? 'medium'] ?? 1) - (priorityRank[b.priority ?? 'medium'] ?? 1) ||
          b.redditCreatedAt.getTime() - a.redditCreatedAt.getTime(),
      )
  }, [activeTab, selectedChannel])

  const tabs: { key: DemoTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { key: 'jobs', label: 'Fresh Jobs', icon: RiInboxLine },
    { key: 'profile', label: 'Profile', icon: RiSettingsLine },
  ]

  return (
    <div className="min-h-[520px]">
      {/* Demo tab bar */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-[#F0DDD7] px-5">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => onTabChange(t.key)}
            className={[
              '-mb-px flex shrink-0 cursor-pointer items-center gap-1.5 border-b-2 px-4 py-3 text-[13px] font-semibold transition-colors',
              tab === t.key
                ? 'border-[#FF6F59] text-[#332A28]'
                : 'border-transparent text-[#AA9690] hover:text-[#332A28]',
            ].join(' ')}
          >
            <t.icon className="text-sm" />
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-h-[560px] overflow-y-auto">
        {tab === 'jobs' && (
          <div className="mx-auto max-w-5xl px-6 py-8">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-ink">Fresh Hiring Posts</h1>
                <p className="mt-1 text-sm text-muted">
                  Newly posted jobs &amp; internships across Reddit, X, and LinkedIn — reach out before the crowd applies
                </p>
              </div>
            </div>

            <div className="mb-6 flex flex-col gap-4 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between">
              <Tabs
                selectedKey={activeTab}
                onSelectionChange={(key) => setActiveTab(key as 'active' | 'completed')}
                variant="underlined"
                color="primary"
                classNames={{
                  tabList: 'gap-6',
                  cursor: 'bg-coral',
                  tab: 'px-0 font-medium',
                }}
              >
                <Tab key="active" title="New Matches" />
                <Tab key="completed" title="Applied" />
              </Tabs>

              <ChannelFilterPills counts={counts} selected={selectedChannel} onSelect={setSelectedChannel} />
            </div>

            {threads.length === 0 ? (
              <EmptyState
                icon={<RiInboxLine className="text-2xl" />}
                title={activeTab === 'completed' ? 'No applied jobs yet' : 'No new roles found'}
                description={
                  activeTab === 'completed'
                    ? 'Hiring posts you mark as applied appear here.'
                    : 'RecentJobs scans Reddit, X, and LinkedIn every few hours for fresh hiring posts.'
                }
              />
            ) : (
              <div className="space-y-4">
                {threads.slice(0, 5).map((thread) => (
                  <ThreadCard key={thread.id} thread={thread} readOnly />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="mx-auto max-w-5xl px-6 py-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold tracking-tight text-ink">Job Profile</h1>
              <p className="mt-1 text-sm text-muted">Candidate context — what RecentJobs uses to match roles and write outreach</p>
            </div>
            <div className="rounded-2xl border border-line bg-card p-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  setDemoSaved(true)
                  setTimeout(() => setDemoSaved(false), 3000)
                }}
                className="space-y-5"
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-faint">
                      Target Role
                    </label>
                    <input
                      value={demoName}
                      onChange={(e) => setDemoName(e.target.value)}
                      className="control-outline w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-coral"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-faint">
                      Portfolio / LinkedIn URL
                    </label>
                    <input
                      value={demoUrl}
                      onChange={(e) => setDemoUrl(e.target.value)}
                      className="control-outline w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-coral"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-faint">
                    Your Experience & Pitch
                  </label>
                  <textarea
                    value={demoDescription}
                    onChange={(e) => setDemoDescription(e.target.value)}
                    rows={3}
                    className="control-outline w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-coral"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-faint">
                    Preferred Teams & Stage
                  </label>
                  <textarea
                    value={demoAudience}
                    onChange={(e) => setDemoAudience(e.target.value)}
                    rows={2}
                    className="control-outline w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-coral"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-faint">
                    Skills & Role Keywords
                  </label>
                  <input
                    value={demoKeywords}
                    onChange={(e) => setDemoKeywords(e.target.value)}
                    placeholder="TypeScript, React, Node.js, Remote"
                    className="control-outline w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-coral"
                  />
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-line bg-sand/60 p-4">
                  <RiMailLine className="mt-0.5 shrink-0 text-lg text-coral" />
                  <div>
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={demoNotifyInbounds}
                        onChange={(e) => setDemoNotifyInbounds(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#FF6F59]"
                      />
                      Email me new matching hiring posts
                    </label>
                    <p className="mt-1 text-xs text-muted">
                      Sent every few hours whenever fresh roles match your profile and keywords.
                    </p>
                  </div>
                </div>

                {demoSaved && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-600">
                    <RiCheckLine className="text-base" /> Job profile saved (preview)
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="rounded-full bg-coral px-8 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-coral-dark"
                  >
                    Save Job Profile
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Home() {
  const navigate = Route.useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [demoTab, setDemoTab] = useState<DemoTab>('jobs')
  const [portfolioUrl, setPortfolioUrl] = useState('')
  const [portfolioError, setPortfolioError] = useState<string | null>(null)
  const [isSubmittingUrl, setIsSubmittingUrl] = useState(false)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const gradLine1Ref = useRef<HTMLSpanElement>(null)
  const gradLine2Ref = useRef<HTMLSpanElement>(null)

  const handlePortfolioSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setPortfolioError(null)

    const trimmed = portfolioUrl.trim()
    if (!trimmed) {
      setPortfolioError('Paste your portfolio, GitHub, or LinkedIn URL to get started.')
      return
    }
    if (!isValidPortfolioUrl(trimmed)) {
      setPortfolioError('Enter a valid URL (e.g. yourname.dev or linkedin.com/in/you).')
      return
    }

    const normalized = normalizePortfolioUrl(trimmed)
    savePendingPortfolioUrl(normalized)
    setIsSubmittingUrl(true)

    try {
      const { data: session } = await authClient.getSession()
      if (session?.user) {
        void navigate({ to: '/dashboard/profile', search: { url: normalized } })
      } else {
        const redirectTarget = `/dashboard/profile?url=${encodeURIComponent(normalized)}`
        void navigate({ to: '/login', search: { redirect: redirectTarget } })
      }
    } catch (err) {
      console.error('🔴 Session check failed on portfolio submit:', err, 'URL:', normalized)
      const redirectTarget = `/dashboard/profile?url=${encodeURIComponent(normalized)}`
      void navigate({ to: '/login', search: { redirect: redirectTarget } })
    } finally {
      setIsSubmittingUrl(false)
    }
  }

  useEffect(() => {
    const gradLine1 = gradLine1Ref.current
    const gradLine2 = gradLine2Ref.current
    if (!gradLine1 || !gradLine2) return

    let raf = 0
    let startTime = 0
    const duration = 3200
    let line1Share = 0.58

    const applySweeps = (p: number) => {
      const line1Sweep = Math.min(1, p / line1Share)
      const line2Sweep = Math.min(1, Math.max(0, (p - line1Share) / (1 - line1Share)))
      gradLine1.style.setProperty('--sweep-1', `${(line1Sweep * 100).toFixed(2)}%`)
      gradLine2.style.setProperty('--sweep-2', `${(line2Sweep * 100).toFixed(2)}%`)
    }

    const tick = (now: number) => {
      if (!startTime) startTime = now
      const t = Math.min(1, (now - startTime) / duration)
      const p = 1 - Math.pow(1 - t, 2)
      applySweeps(p)
      if (t < 1) raf = requestAnimationFrame(tick)
    }

    const timer = setTimeout(() => {
      const l1 = gradLine1.getBoundingClientRect().width
      const l2 = gradLine2.getBoundingClientRect().width
      if (l1 + l2 > 0) line1Share = l1 / (l1 + l2)
      raf = requestAnimationFrame(tick)
    }, 0)

    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#FFFAF7] text-[#332A28]">
      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <header className="relative border-b border-[#F2E8E3] bg-[#FFFAF7]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[80px] max-w-[1120px] items-center justify-between px-6">
          {/* Logo */}
          <Brand />

          {/* Center nav */}
          <nav className="hidden items-center gap-9 md:flex">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.label}
                to={l.to as any}
                className="nav-link text-sm font-medium text-[#796B66] no-underline"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-[28px]">
            <Link to="/dashboard" className="hidden text-sm font-semibold text-[#332A28] no-underline sm:block">
              Dashboard
            </Link>
            <Link
              to="/login"
              className="flex h-10 items-center gap-[10px] rounded-full bg-[#302A29] px-5 text-[13px] font-semibold text-white no-underline transition-transform duration-150 hover:-translate-y-px"
            >
              Get job alerts <span className="text-[18px] leading-none">→</span>
            </Link>
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex h-9 w-9 flex-col items-center justify-center gap-[5px] md:hidden"
              aria-label="Toggle menu"
            >
              <span className="h-[2px] w-5 rounded bg-[#332A28]" />
              <span className="h-[2px] w-5 rounded bg-[#332A28]" />
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#F2E8E3] px-6 py-4 md:hidden">
            <nav className="flex flex-col gap-4">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.label}
                  to={l.to as any}
                  onClick={() => setMobileOpen(false)}
                  className="nav-link self-start text-sm font-medium text-[#796B66] no-underline"
                >
                  {l.label}
                </Link>
              ))}
              <Link
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-[#796B66] hover:text-[#332A28] no-underline"
              >
                Dashboard
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* ── Hero ───────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        {/* Subtle square grid - fades out away from center, stops before the edges */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(226,202,194,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(226,202,194,0.35) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
            maskImage:
              'radial-gradient(ellipse 60% 55% at 50% 45%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, transparent 90%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 60% 55% at 50% 45%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 55%, transparent 90%)',
          }}
        />

        {/* Atmospheric glows */}
        <div
          aria-hidden
          className="absolute -left-40 top-1/3 h-[520px] w-[520px] rounded-full opacity-[0.14]"
          style={{ background: 'radial-gradient(circle, #FFD9C9 0%, transparent 70%)' }}
        />
        <div
          aria-hidden
          className="absolute -right-32 top-20 h-[460px] w-[460px] rounded-full opacity-[0.12]"
          style={{ background: 'radial-gradient(circle, #EBD6F5 0%, transparent 70%)' }}
        />
        <div
          aria-hidden
          className="absolute bottom-0 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full opacity-[0.16]"
          style={{ background: 'radial-gradient(circle, #FFD9C2 0%, transparent 70%)' }}
        />

        <div className="relative mx-auto max-w-[1120px] px-6 pb-24 pt-[95px] text-center">
          {/* Badge */}
          <div
            className="mx-auto mb-[38px] inline-flex h-[35px] items-center gap-3 rounded-full border border-[#F0CEC5] bg-[#FFFDFC] px-6 shadow-[0_4px_18px_rgba(210,150,130,0.12)]"
            style={{ animation: 'hero-rise 0.6s ease-out' }}
          >
            <span
              className="h-[10px] w-[10px] shrink-0 rounded-full bg-[#FF6F59]"
              style={{ animation: 'dot-pulse 2.2s ease-in-out infinite' }}
            />
            <span className="text-center text-[11px] font-semibold uppercase leading-[13px] tracking-[2px]" style={TITLE_GRADIENT}>
              New jobs &amp; internships emailed every few hours
            </span>
          </div>

          {/* Headline */}
          <h1
            ref={titleRef}
            className="relative mx-auto flex flex-col items-center gap-y-2 text-[clamp(36px,6.2vw,70px)] font-medium leading-[1.14] tracking-[-2px]"
            style={{ fontFamily: "'Recoleta', serif", animation: 'hero-rise 0.6s ease-out 0.05s both' }}
          >
            {/* Layer 1: dark base text */}
            <span className="text-[#332A28]">Increase your shortlisting</span>
            <span className="text-[#332A28]">
              percentage by 90
              <span style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}>%</span>
            </span>

            {/* Layer 2: gradient overlay, revealed by the sweep (per-line, reading order) */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 hidden flex-col items-center gap-y-2 sm:flex"
            >
              <span
                ref={gradLine1Ref}
                style={{
                  ...TITLE_GRADIENT,
                  maskImage:
                    'linear-gradient(to right, black 0%, black var(--sweep-1, 0%), transparent var(--sweep-1, 0%), transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to right, black 0%, black var(--sweep-1, 0%), transparent var(--sweep-1, 0%), transparent 100%)',
                }}
              >
                Increase your shortlisting
              </span>
              <span
                ref={gradLine2Ref}
                style={{
                  ...TITLE_GRADIENT,
                  maskImage:
                    'linear-gradient(to right, black 0%, black var(--sweep-2, 0%), transparent var(--sweep-2, 0%), transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(to right, black 0%, black var(--sweep-2, 0%), transparent var(--sweep-2, 0%), transparent 100%)',
                }}
              >
                percentage by 90
                <span style={{ fontFamily: "'Instrument Serif', Georgia, serif" }}>%</span>
              </span>
            </span>
          </h1>

          {/* Description with inline source logos */}
          <p
            className="mx-auto mt-7 max-w-[660px] text-[18px] leading-[32px] text-[#806F69]"
            style={{ animation: 'hero-rise 0.6s ease-out 0.1s both' }}
          >
            We scrape{' '}
            <span className="mx-1 inline-flex items-center align-middle -translate-y-[1px]">
              {SOURCE_LOGOS.map((logo, i) => (
                <span
                  key={logo.alt}
                  title={logo.alt}
                  className="-ml-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-[#F0E0DA] bg-white shadow-sm transition-transform duration-200 first:ml-0 hover:z-10 hover:scale-110"
                  style={{ animation: `hero-rise 0.45s ease-out ${0.18 + i * 0.06}s both` }}
                >
                  <logo.icon style={{ color: logo.color }} className="block h-3.5 w-3.5" />
                </span>
              ))}
            </span>{' '}
            to email you{' '}
            <span className="mx-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#FF6F59]/12 text-[#FF6F59] align-middle -translate-y-[1px]">
              <RiMailLine className="h-3.5 w-3.5" />
            </span>{' '}
            new job &amp; internship posts every few hours — so you always reach out first.
          </p>

          {/* CTA row: Portfolio URL input */}
          <form
            onSubmit={handlePortfolioSubmit}
            noValidate
            className="mx-auto mt-[34px] w-full max-w-[560px]"
            style={{ animation: 'hero-rise 0.6s ease-out 0.15s both' }}
          >
            <div
              className={[
                'flex flex-col gap-2 rounded-[26px] border bg-white p-2 shadow-[0_10px_30px_rgba(80,45,35,0.08)] transition-colors sm:flex-row sm:items-center sm:rounded-full',
                portfolioError
                  ? 'border-red-300 focus-within:border-red-400'
                  : 'border-[#E9D4CD] focus-within:border-[#FF6F59]',
              ].join(' ')}
            >
              <div className="flex flex-1 items-center gap-2.5 pl-4 pr-2">
                <RiLinkM className="shrink-0 text-lg text-[#AA9690]" />
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => {
                    setPortfolioUrl(e.target.value)
                    if (portfolioError) setPortfolioError(null)
                  }}
                  placeholder="Paste your portfolio or LinkedIn link"
                  aria-label="Portfolio or LinkedIn URL"
                  className="h-10 w-full bg-transparent text-[14px] text-[#332A28] placeholder:text-[#B39B93] outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmittingUrl}
                className="flex h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#FF6F59] px-6 text-[13px] font-semibold text-white shadow-[0_8px_20px_rgba(255,111,89,0.2)] transition-all duration-200 hover:-translate-y-px hover:bg-[#F87563] hover:shadow-[0_10px_24px_rgba(255,111,89,0.28)] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmittingUrl ? 'Checking…' : 'Find roles'}
                {!isSubmittingUrl && <span className="text-[17px] leading-none">→</span>}
              </button>
            </div>
            {portfolioError && (
              <p className="mt-2.5 text-center text-xs font-medium text-red-600">{portfolioError}</p>
            )}
          </form>

          {/* Secondary link */}
          <div
            className="mt-4 flex items-center justify-center"
            style={{ animation: 'hero-rise 0.6s ease-out 0.18s both' }}
          >
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 text-xs font-medium text-[#756661] no-underline transition-colors hover:text-[#332A28]"
            >
              <svg width="8" height="10" viewBox="0 0 10 12" fill="none" aria-hidden>
                <path d="M0 0l10 6-10 6V0z" fill="currentColor" />
              </svg>
              See how it works
            </a>
          </div>

          {/* Microcopy */}
          <p
            className="mt-[16px] text-xs tracking-[0.1px] text-[#AA9690]"
            style={{ animation: 'hero-rise 0.6s ease-out 0.2s both' }}
          >
            Free to try · Powered by Context.dev · LinkedIn, X &amp; Reddit
          </p>
        </div>

        {/* Product preview shell */}
        <div className="relative mx-auto max-w-[1100px] px-6 pb-16">
          <div className="overflow-hidden rounded-[22px] border border-[#E9D4CD] bg-[#FFFCFA] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_5px_rgba(80,45,35,0.05),0_12px_24px_-6px_rgba(80,45,35,0.06),0_32px_80px_-16px_rgba(80,45,35,0.12)]">
            <div className="flex h-10 items-center justify-between border-b border-[#F0DDD7] px-5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-[6px]">
                  <span className="h-[7px] w-[7px] rounded-full bg-[#FF6F59]" />
                  <span className="h-[7px] w-[7px] rounded-full bg-[#F5C78E]" />
                  <span className="h-[7px] w-[7px] rounded-full bg-[#9FCE9F]" />
                </div>
                <span className="ml-2 text-[10px] font-semibold uppercase tracking-[1px] text-[#B39B93]">
                  recentjobs<span className="text-[#D9C6BE]"> /</span> workspace
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-[7px] w-[7px] rounded-full bg-[#7BC77B]" />
                <span className="text-[10px] font-medium text-[#9A8B85]">live · Context.dev search</span>
              </div>
            </div>
            <DemoDashboard tab={demoTab} onTabChange={setDemoTab} />
          </div>
        </div>
      </section>

      {/* ── Why it works + Flow ───────────────────────────────────────────── */}
      <section id="how-it-works" className="border-t border-[#F2E8E3] py-20">
        <div className="mx-auto max-w-[1120px] px-6">
          <div className="mx-auto max-w-[680px] text-center">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#FF6F59]">
              Why you get ghosted
            </p>
            <h2
              className="text-[clamp(30px,4.2vw,44px)] font-medium leading-[1.15] tracking-[-1.2px] text-[#332A28]"
              style={{ fontFamily: "'Recoleta', serif" }}
            >
              Most of the time, you are just late in line.
            </h2>
            <p className="mt-4 text-[16px] leading-[26px] text-[#806F69]">
              Reach out to recruiters and founders as soon as they post a job or internship, before hundreds of resumes pile up.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-4">
            {[
              {
                step: '01',
                title: 'Paste your portfolio link',
                desc: 'Drop your portfolio, GitHub, or LinkedIn URL in the box above. Takes seconds.',
              },
              {
                step: '02',
                title: 'We match hiring posts',
                desc: 'We scrape your portfolio via Context.dev and search LinkedIn, X, and Reddit for jobs & internships using your exact keywords.',
              },
              {
                step: '03',
                title: 'We email you immediately',
                desc: 'Whenever a matching hiring post goes live, you get an email straight away with the direct link.',
              },
              {
                step: '04',
                title: 'Reach first, get noticed first',
                desc: 'Message them while the post is still warm. Reach out first, get noticed first, get shortlisted first.',
              },
            ].map(({ step, title, desc }, i) => (
              <div key={step} className="relative flex flex-col">
                <div className="card-surface flex h-full flex-col gap-3 p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tabular-nums text-[#FF6F59]">{step}</span>
                    {i < 3 && (
                      <span
                        aria-hidden
                        className="hidden text-sm text-[#D9C6BE] md:inline"
                      >
                        →
                      </span>
                    )}
                  </div>
                  <h3 className="text-[15px] font-semibold text-[#332A28]">{title}</h3>
                  <p className="text-sm leading-relaxed text-[#806F69]">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault()
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
              className="inline-flex h-[46px] items-center gap-2 rounded-full bg-[#302A29] px-7 text-[13px] font-semibold text-white no-underline transition-transform duration-150 hover:-translate-y-px"
            >
              Paste your portfolio link <span className="text-base leading-none">↑</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── Pricing (disabled while validating as a free tool) ──────────────
      <section className="border-t border-[#F2E8E3] py-16">
        <div className="mx-auto max-w-3xl px-6">
          <PricingSection />
        </div>
      </section>
      */}

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer className="border-t border-[#F2E8E3]">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between px-6 py-8">
          <Brand size="sm" />
          <p className="text-xs text-[#AA9690]">© 2026 RecentJobs · Powered by Context.dev</p>
        </div>
      </footer>

      <style>{`
        @keyframes hero-rise {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes logo-drop {
          0% { opacity: 0; transform: translateY(-90px) scale(0.7); }
          60% { opacity: 1; transform: translateY(10px) scale(1.05); }
          80% { transform: translateY(-4px) scale(0.99); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes logo-pop {
          0% { opacity: 0; transform: translateY(-90px) scale(0.7); }
          60% { opacity: 1; transform: translateY(10px) scale(1.05); }
          80% { transform: translateY(-4px) scale(0.99); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes logo-float {
          0%, 100% { transform: translateY(0) rotate(0deg); }
          50% { transform: translateY(-6px) rotate(-3deg); }
        }
        @keyframes mail-bob {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        @keyframes shimmer {
          to { background-position: 200% center; }
        }
        @keyframes dot-pulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(255, 111, 89, 0.45); }
          50% { opacity: 0.7; box-shadow: 0 0 0 6px rgba(255, 111, 89, 0); }
        }
      `}</style>
    </div>
  )
}
