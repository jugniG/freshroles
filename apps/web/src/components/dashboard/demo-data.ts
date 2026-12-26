import type { RedditThread, ProjectSubreddit } from '@repo/database'

export interface DemoProjectContext {
  url: string
  description: string
  targetAudience: string
  keywords: string[]
}

export interface DemoDashboardData extends DemoProjectContext {
  name: string
  threads: RedditThread[]
  subreddits: ProjectSubreddit[]
}

// Static snapshot of the demo workspace shown on the landing page preview.
// No fetching - data is embedded in the web bundle.
export const DEMO_DASHBOARD_DATA: DemoDashboardData = {
  name: 'Senior Full-Stack Engineer',
  url: 'https://linkedin.com/in/your-profile',
  description:
    'Full-stack TypeScript & React engineer with 4+ years building SaaS products end-to-end (Node.js, PostgreSQL, Next.js/TanStack). Open to remote startup roles with strong product ownership.',
  targetAudience:
    'Seed to Series B startups, developer tools teams, and remote-first founders actively hiring full-stack or frontend engineers.',
  keywords: ['TypeScript', 'React', 'Node.js', 'Full-Stack', 'Remote Engineer'],
  threads: [
    {
      id: 'rj-demo-1',
      redditId: 'hiring_ts_01',
      channel: 'reddit',
      projectId: 'rj-project-1',
      subreddit: 'r/forhire',
      title: '[Hiring] Senior Full-Stack Engineer (TypeScript / React / Postgres) — Remote, $140k–$170k',
      body: "We're a 9-person developer-tools startup (Series A) looking for a product-minded full-stack engineer to own our dashboard and billing flows. Ship daily, work directly with the founders. DM your GitHub or portfolio — no cover letter needed.",
      author: 'founder_northstar',
      url: 'https://reddit.com/r/forhire',
      score: 18,
      commentCount: 3,
      redditCreatedAt: new Date('2026-12-24T15:10:00.000Z'),
      priority: 'high',
      intentReason:
        'Posted under 1 hour ago with only 3 replies. Founders explicitly asked for direct DMs and stack matches TypeScript, React, and PostgreSQL.',
      isDone: false,
      isDismissed: false,
      dismissedAt: null,
      generatedReply:
        "Hey! Saw you're hiring a full-stack engineer to own dashboard + billing at Northstar. I've shipped end-to-end TypeScript/React/Postgres apps (including Stripe/Dodo billing & auth) over the last 4 years. Happy to share a quick demo or GitHub repo if you're still reviewing!",
      fetchedAt: new Date('2026-12-24T15:40:00.000Z'),
    },
    {
      id: 'rj-demo-2',
      redditId: 'hiring_ts_02',
      channel: 'reddit',
      projectId: 'rj-project-1',
      subreddit: 'r/hiring',
      title: '[Hiring] Founding Frontend / Full-Stack Engineer at AI Workflow Startup (Remote)',
      body: "Just raised our seed round and looking for engineer #2 to help shape our UI and API layer. Stack: React 19, Tailwind, Node.js, Postgres. Competitive salary + meaningful equity. Reply or message me directly with something you've built.",
      author: 'maya_builds',
      url: 'https://reddit.com/r/hiring',
      score: 11,
      commentCount: 2,
      redditCreatedAt: new Date('2026-12-24T13:25:00.000Z'),
      priority: 'high',
      intentReason:
        'Direct hiring post from a seed-stage founder with almost zero competition yet. Exact stack match (React, Tailwind, Node.js, Postgres).',
      isDone: false,
      isDismissed: false,
      dismissedAt: null,
      generatedReply:
        "Congrats on the seed round! I love working as an early engineer where you own both UI polish and backend APIs. I've built production React + Tailwind + Node/Postgres SaaS products from scratch — here's a link to my latest project.",
      fetchedAt: new Date('2026-12-24T14:00:00.000Z'),
    },
    {
      id: 'rj-demo-3',
      redditId: 'hiring_ts_03',
      channel: 'reddit',
      projectId: 'rj-project-1',
      subreddit: 'r/reactjobs',
      title: 'Looking for a React + Node.js contractor (possible full-time) to launch v2 dashboard',
      body: "Our B2B analytics tool needs a sharp React/TypeScript engineer for a 3-month sprint starting early Jan, converting to full-time for the right person. Remote (EU/US overlap). Drop a link to shipped UI work.",
      author: 'ops_kieran',
      url: 'https://reddit.com/r/reactjobs',
      score: 6,
      commentCount: 1,
      redditCreatedAt: new Date('2026-12-24T11:45:00.000Z'),
      priority: 'medium',
      intentReason:
        'Strong contract-to-hire match with only 1 comment so far. Reached out first while the founder is actively checking replies.',
      isDone: false,
      isDismissed: false,
      dismissedAt: null,
      generatedReply: null,
      fetchedAt: new Date('2026-12-24T12:10:00.000Z'),
    },
    {
      id: 'rj-demo-4',
      redditId: 'hiring_x_01',
      channel: 'twitter',
      projectId: 'rj-project-1',
      subreddit: 'x/search',
      title: "We're hiring a cracked TypeScript full-stack dev to join our 6-person team (remote)",
      body: "Skipping LinkedIn Easy Apply spam this time. If you've built real SaaS products with React + Node + Postgres and care about speed/design, reply or DM me a link to something you shipped.",
      author: '@dan_shipping',
      url: 'https://x.com',
      score: 42,
      commentCount: 5,
      redditCreatedAt: new Date('2026-12-24T14:50:00.000Z'),
      priority: 'high',
      intentReason:
        'Founder explicitly bypassing job boards and asking for direct DMs. Only 5 replies so far — high shortlist probability if you message now.',
      isDone: false,
      isDismissed: false,
      dismissedAt: null,
      generatedReply:
        "Huge fan of hiring via demos instead of Easy Apply. I recently shipped a full-stack TypeScript/React/Postgres SaaS end-to-end (API, auth, billing, UI). Sending over the live link and repo — would love to chat!",
      fetchedAt: new Date('2026-12-24T15:05:00.000Z'),
    },
    {
      id: 'rj-demo-5',
      redditId: 'hiring_x_02',
      channel: 'twitter',
      projectId: 'rj-project-1',
      subreddit: 'x/search',
      title: 'Hiring: Product Engineer (Remote, $130k–$160k) — DM me directly',
      body: "Need someone who can take a Figma idea to production in a day. TypeScript, Tailwind, SQL, and good taste in UX. Interviewing this week.",
      author: '@priya_dev',
      url: 'https://x.com',
      score: 29,
      commentCount: 4,
      redditCreatedAt: new Date('2026-12-24T12:20:00.000Z'),
      priority: 'high',
      intentReason:
        'Interviewing this week, direct DM requested, strong fit for full-stack product engineering.',
      isDone: false,
      isDismissed: false,
      dismissedAt: null,
      generatedReply: null,
      fetchedAt: new Date('2026-12-24T13:00:00.000Z'),
    },
    {
      id: 'rj-demo-6',
      redditId: 'hiring_li_01',
      channel: 'linkedin',
      projectId: 'rj-project-1',
      subreddit: 'linkedin/search',
      title: 'We are hiring a Senior Full-Stack Engineer (TypeScript, React, Node.js)',
      body: "My team just opened a remote Senior Full-Stack role before we post it on the job boards next Monday. Reach out directly if you've built customer-facing SaaS products.",
      author: 'Alex Rivera',
      url: 'https://linkedin.com',
      score: 14,
      commentCount: 2,
      redditCreatedAt: new Date('2026-12-24T14:15:00.000Z'),
      priority: 'high',
      intentReason:
        'Unlisted role shared by hiring manager before it hits job boards. First-mover message gives you a massive edge.',
      isDone: false,
      isDismissed: false,
      dismissedAt: null,
      generatedReply: null,
      fetchedAt: new Date('2026-12-24T14:30:00.000Z'),
    },
  ],
  subreddits: [
    {
      id: 'rj-sub-1',
      projectId: 'rj-project-1',
      name: 'r/forhire',
      relevance: 98,
      description: 'Direct freelance and full-time hiring posts from founders, agencies, and startups looking for talent.',
      rulesJson: null,
      createdAt: new Date('2026-12-24T10:00:00.000Z'),
      updatedAt: new Date('2026-12-24T10:00:00.000Z'),
    },
    {
      id: 'rj-sub-2',
      projectId: 'rj-project-1',
      name: 'r/hiring',
      relevance: 96,
      description: 'Active community for immediate job openings posted straight by hiring managers and teams.',
      rulesJson: null,
      createdAt: new Date('2026-12-24T10:00:00.000Z'),
      updatedAt: new Date('2026-12-24T10:00:00.000Z'),
    },
    {
      id: 'rj-sub-3',
      projectId: 'rj-project-1',
      name: 'r/reactjobs',
      relevance: 94,
      description: 'Remote and onsite React, Next.js, and TypeScript roles shared directly by engineering teams.',
      rulesJson: null,
      createdAt: new Date('2026-12-24T10:00:00.000Z'),
      updatedAt: new Date('2026-12-24T10:00:00.000Z'),
    },
    {
      id: 'rj-sub-4',
      projectId: 'rj-project-1',
      name: 'r/remotedeveloperjobs',
      relevance: 92,
      description: 'Curated remote software engineering roles with direct founder and recruiter contact details.',
      rulesJson: null,
      createdAt: new Date('2026-12-24T10:00:00.000Z'),
      updatedAt: new Date('2026-12-24T10:00:00.000Z'),
    },
  ],
}
