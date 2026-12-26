import { createFileRoute } from '@tanstack/react-router'
import { InboundsFeed } from '#/components/dashboard/InboundsFeed'
import { validateProjectSearch } from '#/lib/project-search'

export const Route = createFileRoute('/_protected/dashboard/jobs')({
  validateSearch: validateProjectSearch,
  component: JobsPage,
})

function JobsPage() {
  const { projectId } = Route.useSearch()
  return <InboundsFeed activeProjectId={projectId ?? ''} />
}
