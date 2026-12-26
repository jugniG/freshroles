import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Button, Card, CardBody, CardHeader, Checkbox, Chip, Radio, RadioGroup, Spinner, Tab, Tabs } from '@heroui/react'
import { Input } from '#/components/Input'
import { Textarea } from '#/components/Textarea'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { orpc } from '#/lib/orpc'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  clearPendingPortfolioUrl,
  getPendingPortfolioUrl,
  isValidPortfolioUrl,
  normalizePortfolioUrl,
  savePendingPortfolioUrl,
} from '#/lib/pending-portfolio'

import {
  RiSparklingFill,
  RiAddLine,
  RiCheckLine,
  RiArrowRightLine,
  RiGlobalLine,
  RiRedditLine,
  RiFileTextLine,
  RiSettingsLine,
  RiErrorWarningLine,
  RiArrowLeftLine,
  RiLock2Line,
  RiKeyLine,
  RiLinkM,
  RiUserLine,
  RiRefreshLine,
  RiMailLine,
} from 'react-icons/ri'

export const Route = createFileRoute('/_protected/dashboard/profile')({
  validateSearch: z.object({
    projectId: z.string().optional(),
    url: z.string().optional(),
    tab: z.string().optional(),
  }),
  component: ProfilePage,
})

const urlSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, 'Please enter your portfolio or LinkedIn URL')
    .transform((v) => normalizePortfolioUrl(v))
    .pipe(
      z.string().url({
        message: 'That doesn’t look like a valid URL. Try e.g. https://yourname.dev',
      }),
    ),
})
type UrlForm = z.infer<typeof urlSchema>

const aiKeySchema = z.object({
  defaultProvider: z.enum(['openai', 'anthropic', 'gemini']),
  openaiKey: z.string().optional(),
  anthropicKey: z.string().optional(),
  geminiKey: z.string().optional(),
})
type AiKeyForm = z.infer<typeof aiKeySchema>

const PROVIDERS = [
  { value: 'gemini', label: 'Gemini', desc: 'Google AI Studio (Recommended / Free tier)' },
  // { value: 'openai', label: 'OpenAI', desc: 'GPT-4o-mini' },
  // { value: 'anthropic', label: 'Anthropic', desc: 'Claude 3.5 Haiku' },
] as const

interface AnalyzedProfileData {
  url: string
  name: string
  description: string
  targetAudience?: string
  keywords: string[]
  targetSubreddits: string[]
}

type OnboardingStep = 'url' | 'key' | 'analyzing' | 'review'

const ANALYSIS_STEPS = [
  { label: 'Fetching your portfolio', icon: RiGlobalLine },
  { label: 'Reading your experience & work', icon: RiFileTextLine },
  { label: 'Identifying matching roles', icon: RiSparklingFill },
  { label: 'Finding hiring subreddits', icon: RiRedditLine },
  { label: 'Preparing your job profile', icon: RiSettingsLine },
]

function StepIndicator({ current }: { current: OnboardingStep }) {
  const activeIdx = current === 'url' ? 0 : current === 'key' ? 1 : 2
  const steps = [
    { label: 'Portfolio link', icon: RiLinkM },
    { label: 'Gemini API key', icon: RiKeyLine },
    { label: 'Review profile', icon: RiUserLine },
  ]

  return (
    <div className="mb-8 flex items-center gap-2">
      {steps.map(({ label, icon: Icon }, i) => {
        const done = i < activeIdx
        const active = i === activeIdx
        return (
          <div key={label} className="flex flex-1 items-center gap-2 last:flex-none">
            <div className="flex items-center gap-2">
              <span
                className={[
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                  done
                    ? 'bg-emerald-500 text-white'
                    : active
                      ? 'bg-coral text-white shadow-sm'
                      : 'border border-line bg-sand text-faint',
                ].join(' ')}
              >
                {done ? <RiCheckLine className="text-sm" /> : <Icon className="text-xs" />}
              </span>
              <span
                className={[
                  'hidden text-xs font-semibold sm:inline',
                  done ? 'text-emerald-700' : active ? 'text-ink' : 'text-faint',
                ].join(' ')}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={`h-px flex-1 ${done ? 'bg-emerald-300' : 'bg-line'}`} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function AnalyzingState() {
  const [step, setStep] = useState(0)

  useEffect(() => {
    const id = setInterval(() => {
      setStep((s) => Math.min(s + 1, ANALYSIS_STEPS.length - 1))
    }, 1400)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center px-6 py-10 text-center">
      <div className="relative mb-8 flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-2xl bg-coral/15" />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-coral text-white shadow-lg">
          <RiSparklingFill className="animate-pulse text-2xl" />
        </div>
      </div>

      <h2 className="text-2xl font-bold tracking-tight text-ink">Give us a moment</h2>
      <p className="mt-2 text-sm text-muted">
        We're reading your portfolio via Context.dev and pulling out your skills.
      </p>

      <div className="mt-10 w-full max-w-sm space-y-2.5">
        {ANALYSIS_STEPS.map(({ label, icon: Icon }, i) => {
          const done = i < step
          const active = i === step
          return (
            <div
              key={label}
              className={[
                'flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-300',
                done
                  ? 'border-emerald-200 bg-emerald-50'
                  : active
                    ? 'border-coral/30 bg-coral/10 shadow-sm'
                    : 'border-line bg-card opacity-50',
              ].join(' ')}
            >
              <Icon
                className={[
                  'shrink-0 text-base',
                  done ? 'text-emerald-500' : active ? 'text-coral' : 'text-faint',
                ].join(' ')}
              />
              <span
                className={[
                  'flex-1 text-sm font-medium',
                  done ? 'text-emerald-700' : active ? 'text-coral-dark' : 'text-muted',
                ].join(' ')}
              >
                {label}
              </span>
              {done ? (
                <RiCheckLine className="shrink-0 text-emerald-500" />
              ) : active ? (
                <Spinner size="sm" color="primary" />
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ProfilePage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { url: searchUrl, tab: searchTab } = Route.useSearch()
  const autoRoutedRef = useRef<string | null>(null)

  const [step, setStep] = useState<OnboardingStep>('url')
  const [inRescanFlow, setInRescanFlow] = useState(false)
  const [activeTab, setActiveTab] = useState<string>(searchTab === 'api-key' ? 'api-key' : 'profile')
  const [pendingUrl, setPendingUrl] = useState<string>('')
  const [analyzedData, setAnalyzedData] = useState<AnalyzedProfileData | null>(null)
  const [analyzeError, setAnalyzeError] = useState<string | null>(null)
  const [keyError, setKeyError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saveSuccess, setSaveSuccess] = useState<'profile' | 'ai' | null>(null)

  // Editable returning-user profile state
  const [profileName, setProfileName] = useState('')
  const [profileUrl, setProfileUrl] = useState('')
  const [profileDesc, setProfileDesc] = useState('')
  const [profileKeywords, setProfileKeywords] = useState<string[]>([])
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [newKeyword, setNewKeyword] = useState('')
  const [newSubreddit, setNewSubreddit] = useState('')
  const [subError, setSubError] = useState<string | null>(null)

  useEffect(() => {
    if (searchTab === 'api-key') setActiveTab('api-key')
    else if (searchTab === 'profile') setActiveTab('profile')
  }, [searchTab])

  const { data: projects = [], isLoading: projectsLoading } = useQuery({
    ...orpc.listProjects.queryOptions(),
    staleTime: 0,
  })
  const existingProject = projects[0]

  const { data: apiConfig, isLoading: apiConfigLoading } = useQuery({
    ...orpc.getApiConfig.queryOptions(),
    staleTime: 0,
  })

  const { data: alertPref } = useQuery({
    ...orpc.getAlertPref.queryOptions(),
    staleTime: 0,
  })

  const hasAiKey = Boolean(
    apiConfig && (apiConfig.hasOpenaiKey || apiConfig.hasAnthropicKey || apiConfig.hasGeminiKey),
  )

  useEffect(() => {
    if (existingProject) {
      setProfileName(existingProject.name)
      setProfileUrl(existingProject.url ?? '')
      setProfileDesc(existingProject.description)
      setProfileKeywords(existingProject.keywords ?? [])
    }
  }, [existingProject])

  useEffect(() => {
    if (alertPref) {
      setEmailAlerts(alertPref.notifyInbounds)
    }
  }, [alertPref])

  const {
    register: registerUrl,
    handleSubmit: handleSubmitUrl,
    setValue: setUrlValue,
    formState: { errors: urlErrors },
  } = useForm<UrlForm>({
    resolver: zodResolver(urlSchema),
    defaultValues: { url: searchUrl ?? existingProject?.url ?? '' },
  })

  const {
    register: registerKey,
    handleSubmit: handleSubmitKey,
    setValue: setKeyValue,
    watch: watchKey,
  } = useForm<AiKeyForm>({
    resolver: zodResolver(aiKeySchema),
    defaultValues: {
      defaultProvider: 'gemini',
      openaiKey: '',
      anthropicKey: '',
      geminiKey: '',
    },
  })

  const selectedProvider = watchKey('defaultProvider')

  useEffect(() => {
    setKeyValue('defaultProvider', 'gemini')
    if (apiConfig?.hasGeminiKey) {
      setKeyValue('geminiKey', '••••••••••••••••')
    }
  }, [apiConfig, setKeyValue])

  useEffect(() => {
    if (!searchUrl && existingProject?.url && !pendingUrl) {
      setUrlValue('url', existingProject.url)
    }
  }, [searchUrl, existingProject?.url, pendingUrl, setUrlValue])

  const analyzeMutation = useMutation(
    orpc.analyzeProduct.mutationOptions({
      onSuccess: (data) => {
        setAnalyzeError(null)
        setAnalyzedData({
          url: data.url,
          name: data.name,
          description: data.description,
          targetAudience: data.targetAudience,
          keywords: data.keywords,
          targetSubreddits: data.targetSubreddits,
        })
        setStep('review')
      },
      onError: (err) => {
        const msg = err instanceof Error ? err.message : 'Analysis failed. Please try again.'
        setAnalyzeError(msg)
        setStep('url')
        console.error('🔴 Portfolio analysis failed:', err, 'Context:', { url: analyzeMutation.variables?.url })
      },
    }),
  )

  const startAnalysis = (normalizedUrl: string) => {
    clearPendingPortfolioUrl()
    setPendingUrl(normalizedUrl)
    setUrlValue('url', normalizedUrl)
    setAnalyzeError(null)
    setInRescanFlow(true)
    setStep('analyzing')
    analyzeMutation.mutate({ url: normalizedUrl })
  }

  // Incoming URL from landing CTA / login redirect: go to Step 2 (AI key) if no key, else analyze straight away.
  useEffect(() => {
    if (apiConfigLoading || projectsLoading) return
    const incoming = searchUrl ?? getPendingPortfolioUrl()
    if (!incoming || !isValidPortfolioUrl(incoming)) return

    const normalized = normalizePortfolioUrl(incoming)
    if (autoRoutedRef.current === normalized) return
    autoRoutedRef.current = normalized

    setPendingUrl(normalized)
    setUrlValue('url', normalized)
    savePendingPortfolioUrl(normalized)
    setInRescanFlow(true)

    if (hasAiKey) {
      startAnalysis(normalized)
    } else {
      setStep('key')
    }
  }, [apiConfigLoading, projectsLoading, hasAiKey, searchUrl, setUrlValue])

  const saveKeyMutation = useMutation(
    orpc.saveApiConfig.mutationOptions({
      onSuccess: () => {
        setKeyError(null)
        queryClient.invalidateQueries({ queryKey: orpc.getApiConfig.key() })
        if (!existingProject || inRescanFlow) {
          const urlToAnalyze = pendingUrl || getPendingPortfolioUrl()
          if (urlToAnalyze && isValidPortfolioUrl(urlToAnalyze)) {
            startAnalysis(normalizePortfolioUrl(urlToAnalyze))
          } else {
            setStep('url')
          }
          return
        }
        setSaveSuccess('ai')
        setTimeout(() => setSaveSuccess(null), 3000)
      },
      onError: (err) => {
        const msg = err instanceof Error ? err.message : 'Failed to save API key. Please try again.'
        setKeyError(msg)
        console.error('🔴 API key save failed:', err)
      },
    }),
  )

  const createMutation = useMutation(
    orpc.createProject.mutationOptions({
      onSuccess: (createdProject) => {
        clearPendingPortfolioUrl()
        setInRescanFlow(false)
        queryClient.invalidateQueries()
        void navigate({
          to: '/dashboard/jobs',
          search: { projectId: createdProject.id },
        })
      },
      onError: (err) => {
        const msg = err instanceof Error ? err.message : 'Failed to save your profile. Please try again.'
        setSaveError(msg)
        console.error('🔴 Failed to create profile:', err)
      },
    }),
  )

  const updateMutation = useMutation(
    orpc.updateProject.mutationOptions({
      onSuccess: (updatedProject) => {
        clearPendingPortfolioUrl()
        setInRescanFlow(false)
        queryClient.invalidateQueries()
        if (step === 'review') {
          void navigate({
            to: '/dashboard/jobs',
            search: { projectId: updatedProject.id },
          })
          return
        }
        setSaveSuccess('profile')
        setTimeout(() => setSaveSuccess(null), 3000)
      },
      onError: (err) => {
        const msg = err instanceof Error ? err.message : 'Failed to update your profile. Please try again.'
        setSaveError(msg)
        console.error('🔴 Failed to update profile:', err)
      },
    }),
  )

  const saveAlertMutation = useMutation(
    orpc.saveAlertPref.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.getAlertPref.key() })
      },
      onError: (err) => {
        console.error('🔴 Failed to save email alert preference:', err)
      },
    }),
  )

  const addSubredditMutation = useMutation(
    orpc.addSubreddit.mutationOptions({
      onSuccess: () => {
        setNewSubreddit('')
        setSubError(null)
        queryClient.invalidateQueries()
      },
      onError: (err) => {
        const msg = err instanceof Error ? err.message : 'Failed to add subreddit'
        setSubError(msg)
        console.error('🔴 Failed to add subreddit:', err)
      },
    }),
  )

  const removeSubredditMutation = useMutation(
    orpc.removeSubreddit.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries()
      },
      onError: (err) => {
        console.error('🔴 Failed to remove subreddit:', err)
      },
    }),
  )

  const refreshSubredditsMutation = useMutation(
    orpc.refreshSubreddits.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries()
      },
      onError: (err) => {
        console.error('🔴 Failed to rediscover subreddits:', err)
      },
    }),
  )

  const isSaving = createMutation.isPending || updateMutation.isPending

  const handleSaveOnboarding = () => {
    if (!analyzedData) return
    setSaveError(null)
    const fallbackAudience =
      existingProject?.targetAudience || analyzedData.targetAudience || 'Hiring managers and founders'

    if (existingProject) {
      updateMutation.mutate({
        projectId: existingProject.id,
        url: analyzedData.url,
        name: analyzedData.name,
        description: analyzedData.description,
        targetAudience: fallbackAudience,
        keywords: analyzedData.keywords,
      })
    } else {
      createMutation.mutate({
        url: analyzedData.url,
        name: analyzedData.name,
        description: analyzedData.description,
        targetAudience: fallbackAudience,
        keywords: analyzedData.keywords,
        targetSubreddits: analyzedData.targetSubreddits,
      })
    }
  }

  const handleSaveReturningProfile = () => {
    if (!existingProject) return
    setSaveError(null)
    const normalizedUrl = normalizePortfolioUrl(profileUrl)
    if (!profileName.trim() || !profileDesc.trim() || !isValidPortfolioUrl(normalizedUrl)) {
      setSaveError('Please enter a valid portfolio URL, target role, and bio.')
      return
    }
    updateMutation.mutate({
      projectId: existingProject.id,
      url: normalizedUrl,
      name: profileName.trim(),
      description: profileDesc.trim(),
      targetAudience: existingProject.targetAudience || 'Hiring managers and founders',
      keywords: profileKeywords,
    })
  }

  const handleKeySubmit = (data: AiKeyForm) => {
    setKeyError(null)
    const rawKey = data.geminiKey?.trim()
    if (!rawKey && !hasAiKey) {
      setKeyError('Please paste your Gemini API key to continue.')
      return
    }
    saveKeyMutation.mutate({ ...data, defaultProvider: 'gemini' })
  }

  if (apiConfigLoading || projectsLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner size="lg" />
      </div>
    )
  }

  const showOnboarding = !existingProject || inRescanFlow

  // ── ONBOARDING / RE-SCAN FLOW ─────────────────────────────────────────────
  if (showOnboarding) {
    if (step === 'url') {
      return (
        <div className="mx-auto max-w-2xl px-6 py-10">
          {!existingProject && <StepIndicator current="url" />}

          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              {existingProject ? 'Re-scan portfolio link' : 'Paste your portfolio link'}
            </h1>
            <p className="mt-1.5 text-sm text-muted">
              Paste your portfolio, GitHub, or LinkedIn URL. We’ll read it via Context.dev and pull out your role, bio, and skills.
            </p>
          </div>

          {analyzeError && (
            <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
              <RiErrorWarningLine className="mt-0.5 shrink-0 text-lg text-red-500" />
              <div>
                <p className="text-sm font-semibold text-red-700">Something went wrong</p>
                <p className="mt-0.5 text-sm text-red-600">{analyzeError}</p>
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-line bg-card p-6">
            <form
              onSubmit={handleSubmitUrl((data) => {
                const normalized = normalizePortfolioUrl(data.url)
                setPendingUrl(normalized)
                savePendingPortfolioUrl(normalized)
                if (hasAiKey) {
                  startAnalysis(normalized)
                } else {
                  setStep('key')
                }
              })}
              className="flex flex-col gap-4"
            >
              <Input
                {...registerUrl('url')}
                placeholder="yourportfolio.dev or linkedin.com/in/you"
                label="Portfolio / LinkedIn URL"
                isInvalid={!!urlErrors.url}
                errorMessage={urlErrors.url?.message}
                size="lg"
              />

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Button
                  type="submit"
                  color="primary"
                  size="lg"
                  className="font-semibold"
                  endContent={<RiArrowRightLine />}
                >
                  {existingProject ? 'Re-scan portfolio' : 'Continue'}
                </Button>
                {existingProject && (
                  <Button variant="flat" size="lg" onPress={() => setInRescanFlow(false)}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </div>
        </div>
      )
    }

    if (step === 'key') {
      return (
        <div className="mx-auto max-w-2xl px-6 py-10">
          <StepIndicator current="key" />

          <div className="mb-8">
            <h1 className="text-2xl font-bold tracking-tight text-ink">Connect your Gemini key</h1>
            <p className="mt-1.5 text-sm text-muted">
              Add your free Gemini API key to read{' '}
              {pendingUrl ? (
                <span className="font-medium text-ink">{pendingUrl.replace(/^https?:\/\//, '')}</span>
              ) : (
                'your portfolio'
              )}{' '}
              and match fresh hiring posts.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-card p-6">
            <form onSubmit={handleSubmitKey(handleKeySubmit)} className="space-y-6">
              <div>
                <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-faint">
                  AI Provider
                </label>
                <RadioGroup
                  value={selectedProvider}
                  onValueChange={(val) => setKeyValue('defaultProvider', val as any)}
                  orientation="horizontal"
                  classNames={{ wrapper: 'gap-4' }}
                >
                  {PROVIDERS.map((p) => (
                    <Radio key={p.value} value={p.value} description={p.desc}>
                      {p.label}
                    </Radio>
                  ))}
                </RadioGroup>
              </div>

              <div className="border-t border-line pt-5">
                <Input
                  label="Google Gemini API Key"
                  type="password"
                  placeholder="AIzaSy..."
                  description="Get a free key from aistudio.google.com"
                  {...registerKey('geminiKey')}
                />
              </div>

              <p className="flex items-center gap-1.5 text-xs text-faint">
                <RiLock2Line className="shrink-0" /> Encrypted with AES-256 before storing. You can change it anytime in Profile → AI API Key.
              </p>

              {keyError && (
                <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                  <RiErrorWarningLine className="mt-0.5 shrink-0" />
                  <span>{keyError}</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <Button variant="flat" onPress={() => setStep('url')} startContent={<RiArrowLeftLine />}>
                  Back
                </Button>
                <Button
                  type="submit"
                  color="primary"
                  size="lg"
                  isLoading={saveKeyMutation.isPending}
                  className="px-6 font-semibold"
                  endContent={!saveKeyMutation.isPending && <RiArrowRightLine />}
                >
                  {saveKeyMutation.isPending ? 'Saving…' : 'Save & analyze portfolio'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )
    }

    if (step === 'analyzing' || analyzeMutation.isPending) {
      return (
        <div className="mx-auto max-w-2xl px-6 py-10">
          {!existingProject && <StepIndicator current="review" />}
          <AnalyzingState />
        </div>
      )
    }

    // Step 3: Review extracted profile
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        {!existingProject && <StepIndicator current="review" />}

        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Review your profile</h1>
          <p className="mt-1.5 text-sm text-muted">
            Tweak anything below, then save to start matching fresh hiring posts immediately.
          </p>
        </div>

        {saveError && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
            <RiErrorWarningLine className="mt-0.5 shrink-0 text-lg text-red-500" />
            <p className="text-sm text-red-600">{saveError}</p>
          </div>
        )}

        <div className="space-y-6 rounded-2xl border border-line bg-card p-6">
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
              Target Role / Title
            </label>
            <Input
              value={analyzedData?.name || ''}
              placeholder="e.g. Senior Full-Stack Engineer"
              onChange={(e) => analyzedData && setAnalyzedData({ ...analyzedData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
              Bio / Experience
            </label>
            <Textarea
              minRows={3}
              value={analyzedData?.description || ''}
              placeholder="Short summary of your experience, projects, and the kind of role you want."
              onChange={(e) =>
                analyzedData && setAnalyzedData({ ...analyzedData, description: e.target.value })
              }
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
              Skills &amp; Role Keywords
            </label>
            <div className="mb-3 flex flex-wrap gap-2">
              {analyzedData?.keywords.map((kw) => (
                <Chip
                  key={kw}
                  onClose={() =>
                    analyzedData &&
                    setAnalyzedData({ ...analyzedData, keywords: analyzedData.keywords.filter((k) => k !== kw) })
                  }
                  variant="flat"
                  color="secondary"
                  size="sm"
                >
                  {kw}
                </Chip>
              ))}
            </div>
            <div className="flex max-w-sm items-center gap-2">
              <Input
                size="sm"
                placeholder="Add skill or role (e.g. react, remote)"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    const kw = newKeyword.trim().toLowerCase()
                    if (kw && analyzedData && !analyzedData.keywords.includes(kw)) {
                      setAnalyzedData({ ...analyzedData, keywords: [...analyzedData.keywords, kw] })
                    }
                    setNewKeyword('')
                  }
                }}
              />
              <Button
                size="sm"
                variant="flat"
                onPress={() => {
                  const kw = newKeyword.trim().toLowerCase()
                  if (kw && analyzedData && !analyzedData.keywords.includes(kw)) {
                    setAnalyzedData({ ...analyzedData, keywords: [...analyzedData.keywords, kw] })
                  }
                  setNewKeyword('')
                }}
                startContent={<RiAddLine />}
              >
                Add
              </Button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
              Hiring Subreddits
            </label>
            <div className="mb-3 flex flex-wrap gap-2">
              {analyzedData?.targetSubreddits.map((sub) => (
                <Chip
                  key={sub}
                  onClose={() =>
                    analyzedData &&
                    setAnalyzedData({
                      ...analyzedData,
                      targetSubreddits: analyzedData.targetSubreddits.filter((s) => s !== sub),
                    })
                  }
                  variant="flat"
                  color="warning"
                  size="sm"
                  startContent={<RiRedditLine />}
                >
                  {sub}
                </Chip>
              ))}
            </div>
            <div className="flex max-w-sm items-center gap-2">
              <Input
                size="sm"
                placeholder="Add subreddit (e.g. r/forhire)"
                value={newSubreddit}
                onChange={(e) => setNewSubreddit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    let sub = newSubreddit.trim()
                    if (!sub) return
                    if (!sub.startsWith('r/')) sub = `r/${sub}`
                    if (analyzedData && !analyzedData.targetSubreddits.includes(sub)) {
                      setAnalyzedData({ ...analyzedData, targetSubreddits: [...analyzedData.targetSubreddits, sub] })
                    }
                    setNewSubreddit('')
                  }
                }}
              />
              <Button
                size="sm"
                variant="flat"
                onPress={() => {
                  let sub = newSubreddit.trim()
                  if (!sub) return
                  if (!sub.startsWith('r/')) sub = `r/${sub}`
                  if (analyzedData && !analyzedData.targetSubreddits.includes(sub)) {
                    setAnalyzedData({ ...analyzedData, targetSubreddits: [...analyzedData.targetSubreddits, sub] })
                  }
                  setNewSubreddit('')
                }}
                startContent={<RiAddLine />}
              >
                Add
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-end gap-3">
          <Button
            variant="flat"
            onPress={() => setStep('url')}
            isDisabled={isSaving}
            startContent={<RiArrowLeftLine />}
          >
            Back
          </Button>
          <Button
            color="primary"
            size="lg"
            className="px-8 font-semibold"
            isLoading={isSaving}
            onPress={handleSaveOnboarding}
            startContent={!isSaving && <RiCheckLine />}
            endContent={!isSaving && <RiArrowRightLine />}
          >
            {isSaving ? 'Saving…' : existingProject ? 'Save profile' : 'Save & find jobs'}
          </Button>
        </div>
      </div>
    )
  }

  // ── MERGED PROFILE & SETTINGS VIEW (RETURNING USER) ───────────────────────
  const subreddits = existingProject.subreddits ?? []

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Profile &amp; Settings</h1>
          <p className="mt-1 text-sm text-muted">
            Manage your job profile, hiring subreddits, email alerts, and Gemini key in one place.
          </p>
        </div>
        <Button
          variant="flat"
          color="primary"
          size="sm"
          startContent={<RiRefreshLine />}
          onPress={() => {
            setInRescanFlow(true)
            setStep('url')
          }}
        >
          Re-scan portfolio
        </Button>
      </div>

      <Tabs
        variant="underlined"
        color="primary"
        selectedKey={activeTab}
        onSelectionChange={(key) => {
          const next = String(key)
          setActiveTab(next)
          void navigate({
            to: '/dashboard/profile',
            search: { projectId: existingProject.id, tab: next },
            replace: true,
          })
        }}
        classNames={{
          tabList: 'gap-6 border-b border-line w-full mb-6',
          cursor: 'bg-coral',
          tab: 'px-0 font-medium',
        }}
      >
        <Tab
          key="profile"
          title={
            <div className="flex items-center gap-2">
              <RiUserLine /> Job Profile
            </div>
          }
        >
          <div className="space-y-6">
            <Card className="card-surface" radius="lg">
              <CardBody className="space-y-5 p-6">
                {saveError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                    <RiErrorWarningLine className="mt-0.5 shrink-0" />
                    <span>{saveError}</span>
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <Input
                    label="Target Role / Title"
                    placeholder="Senior Full-Stack Engineer"
                    value={profileName}
                    onValueChange={setProfileName}
                  />
                  <Input
                    label="Portfolio / LinkedIn URL"
                    placeholder="https://yourname.dev"
                    value={profileUrl}
                    onValueChange={setProfileUrl}
                  />
                </div>

                <Textarea
                  label="Bio / Experience"
                  minRows={3}
                  placeholder="Short summary of your experience and the roles you want."
                  value={profileDesc}
                  onValueChange={setProfileDesc}
                />

                <div>
                  <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted">
                    Skills &amp; Role Keywords
                  </label>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {profileKeywords.map((kw) => (
                      <Chip
                        key={kw}
                        onClose={() => setProfileKeywords((prev) => prev.filter((k) => k !== kw))}
                        variant="flat"
                        color="secondary"
                        size="sm"
                      >
                        {kw}
                      </Chip>
                    ))}
                  </div>
                  <div className="flex max-w-sm items-center gap-2">
                    <Input
                      size="sm"
                      placeholder="Add skill or role (e.g. react, remote)"
                      value={newKeyword}
                      onValueChange={setNewKeyword}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          const kw = newKeyword.trim().toLowerCase()
                          if (kw && !profileKeywords.includes(kw)) setProfileKeywords((prev) => [...prev, kw])
                          setNewKeyword('')
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      variant="flat"
                      onPress={() => {
                        const kw = newKeyword.trim().toLowerCase()
                        if (kw && !profileKeywords.includes(kw)) setProfileKeywords((prev) => [...prev, kw])
                        setNewKeyword('')
                      }}
                      startContent={<RiAddLine />}
                    >
                      Add
                    </Button>
                  </div>
                </div>

                {/* Hiring Subreddits (inline) */}
                <div className="border-t border-line pt-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                      Hiring Subreddits
                    </label>
                    <Button
                      size="sm"
                      variant="light"
                      color="primary"
                      isLoading={refreshSubredditsMutation.isPending}
                      startContent={!refreshSubredditsMutation.isPending && <RiRefreshLine />}
                      onPress={() => refreshSubredditsMutation.mutate({ projectId: existingProject.id })}
                      className="h-7 text-xs font-medium"
                    >
                      Rediscover
                    </Button>
                  </div>
                  <div className="mb-3 flex flex-wrap gap-2">
                    {subreddits.map((sub: any) => (
                      <Chip
                        key={sub.id}
                        onClose={() =>
                          removeSubredditMutation.mutate({ projectId: existingProject.id, name: sub.name })
                        }
                        variant="flat"
                        color="warning"
                        size="sm"
                        startContent={<RiRedditLine />}
                      >
                        {sub.name}
                      </Chip>
                    ))}
                    {subreddits.length === 0 && (
                      <span className="text-xs text-faint">No subreddits added yet.</span>
                    )}
                  </div>
                  <div className="flex max-w-sm items-center gap-2">
                    <Input
                      size="sm"
                      placeholder="Add subreddit (e.g. r/forhire)"
                      value={newSubreddit}
                      onValueChange={(v) => {
                        setNewSubreddit(v)
                        if (subError) setSubError(null)
                      }}
                      isInvalid={!!subError}
                      errorMessage={subError || undefined}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newSubreddit.trim()) {
                          e.preventDefault()
                          addSubredditMutation.mutate({
                            projectId: existingProject.id,
                            name: newSubreddit.trim(),
                          })
                        }
                      }}
                    />
                    <Button
                      size="sm"
                      variant="flat"
                      isLoading={addSubredditMutation.isPending}
                      isDisabled={!newSubreddit.trim()}
                      onPress={() =>
                        addSubredditMutation.mutate({
                          projectId: existingProject.id,
                          name: newSubreddit.trim(),
                        })
                      }
                      startContent={!addSubredditMutation.isPending && <RiAddLine />}
                    >
                      Add
                    </Button>
                  </div>
                </div>

                {/* Email-only alerts toggle */}
                <div className="border-t border-line pt-5">
                  <div className="flex items-start gap-3 rounded-xl border border-line bg-sand/60 p-4">
                    <RiMailLine className="mt-0.5 shrink-0 text-lg text-coral" />
                    <div className="flex-1">
                      <Checkbox
                        isSelected={emailAlerts}
                        onValueChange={(checked) => {
                          setEmailAlerts(checked)
                          saveAlertMutation.mutate({
                            notifyInbounds: checked,
                            notifyOutbound: false,
                            channels: ['Email'],
                          })
                        }}
                        classNames={{ label: 'text-sm font-medium text-ink' }}
                      >
                        Email me new matching hiring posts
                      </Checkbox>
                      <p className="mt-1 text-xs text-muted">
                        We email you every few hours as soon as fresh roles match your profile and keywords.
                      </p>
                    </div>
                  </div>
                </div>

                {saveSuccess === 'profile' && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-600">
                    <RiCheckLine className="text-base" /> Job profile saved successfully!
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <Button
                    color="primary"
                    isLoading={updateMutation.isPending}
                    onPress={handleSaveReturningProfile}
                    className="px-8 font-medium"
                  >
                    Save Job Profile
                  </Button>
                </div>
              </CardBody>
            </Card>
          </div>
        </Tab>

        <Tab
          key="api-key"
          title={
            <div className="flex items-center gap-2">
              <RiKeyLine /> AI API Key
            </div>
          }
        >
          <Card className="card-surface" radius="lg">
            <CardHeader className="px-6 pt-5 pb-0">
              <div>
                <h2 className="font-semibold text-ink">Bring Your Own Gemini Key</h2>
                <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                  <RiLock2Line className="shrink-0" /> Encrypted with AES-256 before storing.
                </p>
              </div>
            </CardHeader>
            <CardBody className="px-6 pb-6 pt-4">
              <form onSubmit={handleSubmitKey(handleKeySubmit)} className="space-y-6">
                <div>
                  <label className="mb-3 block text-xs font-semibold uppercase tracking-wider text-faint">
                    AI Provider
                  </label>
                  <RadioGroup
                    value={selectedProvider}
                    onValueChange={(val) => setKeyValue('defaultProvider', val as any)}
                    orientation="horizontal"
                    classNames={{ wrapper: 'gap-4' }}
                  >
                    {PROVIDERS.map((p) => (
                      <Radio key={p.value} value={p.value} description={p.desc}>
                        {p.label}
                      </Radio>
                    ))}
                  </RadioGroup>
                </div>

                <div className="border-t border-line pt-5">
                  <Input
                    label="Google Gemini API Key"
                    type="password"
                    placeholder={apiConfig?.hasGeminiKey ? '•••••••••••••••• (Key Configured)' : 'AIzaSy...'}
                    description="Get a free key from aistudio.google.com"
                    {...registerKey('geminiKey')}
                  />
                </div>

                {keyError && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-600">
                    <RiErrorWarningLine className="mt-0.5 shrink-0" />
                    <span>{keyError}</span>
                  </div>
                )}

                {saveSuccess === 'ai' && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-600">
                    <RiCheckLine className="text-base" /> Gemini API key saved successfully!
                  </div>
                )}

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    color="primary"
                    isLoading={saveKeyMutation.isPending}
                    className="px-8 font-medium"
                  >
                    Save API Key
                  </Button>
                </div>
              </form>
            </CardBody>
          </Card>
        </Tab>
      </Tabs>
    </div>
  )
}
