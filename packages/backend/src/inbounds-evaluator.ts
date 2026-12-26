import { callAI, type AIProvider } from './ai.js'

export interface RawPostCandidate {
  id: string
  title: string
  body: string
  author: string
  url: string
  subreddit: string
  score: number
  commentCount: number
  createdUtc: number
  channel?: 'reddit' | 'twitter' | 'linkedin'
}

export interface EvaluatedLead {
  id: string
  isValid: boolean
  priority: 'high' | 'medium' | 'low'
  intentReason: string
  indirectPitchStrategy?: string
}

export interface ProjectContext {
  name: string
  url?: string | null
  description: string
  targetAudience?: string | null
}

const MAX_BATCH_CHARS = 5000 // Limit total character payload per AI request
const MAX_BATCH_COUNT = 8    // Max posts evaluated per AI prompt call

/**
 * Narrow filter to drop obvious "[For Hire]" / job-seeker posts so only
 * actual hiring posts remain.
 */
const FOR_HIRE_PATTERNS: RegExp[] = [
  /^\s*\[?\s*for\s*hire\s*\]?/i,
  /\blooking for (a )?(job|role|work|internship|opportunity|position)\b/i,
  /\bopen to work\b/i,
  /\bhire me\b/i,
]

function isJobSeekerPost(title: string, body?: string | null): boolean {
  return FOR_HIRE_PATTERNS.some((re) => re.test(title)) ||
    FOR_HIRE_PATTERNS.some((re) => re.test((body || '').slice(0, 200)))
}

/**
 * Groups raw posts into character-budgeted batches and evaluates lead validity with AI.
 */
export async function evaluatePostsBatchWithAI(
  rawPosts: RawPostCandidate[],
  project: ProjectContext,
  aiOptions: { provider: AIProvider; apiKey: string },
): Promise<Map<string, EvaluatedLead>> {
  const resultMap = new Map<string, EvaluatedLead>()
  if (rawPosts.length === 0) {
    console.log('[Evaluator] 🔵 No raw posts to evaluate, skipping AI calls')
    return resultMap
  }

  console.log(`[Evaluator] 📦 Total candidates: ${rawPosts.length}`)

  // Construct character-budgeted batches to avoid overwhelming LLM
  const batches: RawPostCandidate[][] = []
  let currentBatch: RawPostCandidate[] = []
  let currentChars = 0

  const MAX_POST_CHARS = 600

  for (const post of rawPosts) {
    const rawContent = `${post.title}\n${post.body || ''}`
    const trimmedBody = rawContent.length > MAX_POST_CHARS ? rawContent.slice(post.title.length).slice(0, MAX_POST_CHARS - post.title.length) + '...' : post.body
    const postLen = Math.min(rawContent.length, MAX_POST_CHARS)

    if (currentBatch.length >= MAX_BATCH_COUNT || currentChars + postLen > MAX_BATCH_CHARS) {
      if (currentBatch.length > 0) batches.push(currentBatch)
      currentBatch = [{ ...post, body: trimmedBody }]
      currentChars = postLen
    } else {
      currentBatch.push({ ...post, body: trimmedBody })
      currentChars += postLen
    }
  }
  if (currentBatch.length > 0) batches.push(currentBatch)

  console.log(`[Evaluator] 📊 Batched into ${batches.length} batch(es) (${MAX_BATCH_COUNT} posts or ${MAX_BATCH_CHARS} chars max per batch)`)

  const system = `You are a recruiting AI matching a job seeker to FRESH HIRING POSTS on Reddit, X (Twitter), and LinkedIn.
Candidate Profile:
- Target Role / Title: ${project.name}
- Portfolio URL: ${project.url || 'N/A'}
- Bio / Experience: ${project.description}

Strict Selection Rules:
1. ONLY select posts where a company, founder, recruiter, or hiring manager is ACTIVELY HIRING or looking for someone with skills matching this candidate (full-time, part-time, contract, freelance, internship, or founding engineer roles).
2. REJECT "[For Hire]" posts or other candidates looking for work ("open to work", "hire me", "looking for a job", resume reviews).
3. REJECT unrelated tutorials, memes, product promotions, courses, newsletters, and general tech discussions that are NOT hiring.
4. Set isValid = true ONLY for genuine hiring posts that are a reasonable match for the candidate's role/skills.
5. Assign priority = "high" (strong role/stack match & direct contact/DM invited), "medium" (good match), or "low" (partial match).
6. Provide a short intentReason explaining why this role fits the candidate, and indirectPitchStrategy suggesting a concise first-mover DM/reply angle.

Note: Score and comment counts may be 0 depending on the source. Judge posts purely on hiring intent and fit.`

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i]
    const postsText = batch
      .map(
        (p, i) =>
          `[Item #${i + 1}] ID: ${p.id} | Channel: ${p.channel || 'reddit'}\nTitle: ${p.title}\nBody: ${p.body}`,
      )
      .join('\n---\n')

    const prompt = `Evaluate the following posts for hiring matches:\n${postsText}\n\nReturn ONLY a valid JSON array of objects for posts with isValid == true:\n[\n  {\n    "id": "post_id",\n    "isValid": true,\n    "priority": "high",\n    "intentReason": "Startup hiring a full-stack React/TypeScript engineer directly via DM",\n    "indirectPitchStrategy": "Mention your relevant shipped project and link your portfolio in a short direct message"\n  }\n]`

    console.log(`[Evaluator] 🤖 Batch ${i + 1}/${batches.length} - ${batch.length} posts, calling AI...`)

    try {
      const responseText = await callAI({
        provider: aiOptions.provider,
        apiKey: aiOptions.apiKey,
        prompt,
        system,
      })

      const match = responseText.match(/\[[\s\S]*\]/)
      if (match) {
        const evaluatedList: EvaluatedLead[] = JSON.parse(match[0])
        const approvedCount = evaluatedList.filter((item) => item.isValid).length
        evaluatedList.forEach((item) => {
          if (item.isValid) {
            resultMap.set(item.id, item)
          }
        })
        console.log(`[Evaluator] ✅ Batch ${i + 1}/${batches.length} - ${approvedCount} approved, total approved so far: ${resultMap.size}`)
      } else {
        console.log(`[Evaluator] ⚠️  Batch ${i + 1}/${batches.length} - no valid JSON in response, 0 approved`)
      }
    } catch (err) {
      console.error(`[Evaluator] 🔴 Batch ${i + 1}/${batches.length} - AI call failed:`, err)
    }
  }

  console.log(`[Evaluator] 🏁 Done - ${resultMap.size}/${rawPosts.length} total approved`)

  // Safety net: force-drop obvious "[For Hire]" / job-seeker posts
  const postById = new Map(rawPosts.map((p) => [p.id, p]))
  let droppedJobSeekers = 0
  for (const id of [...resultMap.keys()]) {
    const post = postById.get(id)
    if (post && isJobSeekerPost(post.title, post.body)) {
      resultMap.delete(id)
      droppedJobSeekers++
      console.log(`[Evaluator] 🗑️ Dropped job-seeker post ${id}: "${post.title.slice(0, 60)}"`)
    }
  }
  if (droppedJobSeekers > 0) {
    console.log(`[Evaluator] 🗑️ Safety net dropped ${droppedJobSeekers} [For Hire] post(s)`)
  }

  return resultMap
}
