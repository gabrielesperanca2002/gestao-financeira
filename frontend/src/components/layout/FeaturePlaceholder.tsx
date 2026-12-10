import { EmptyState, PageHeader } from '@/components/ui'

export type FeaturePlaceholderProps = {
  title: string
  description: string
  pageDescription?: string
}

export function FeaturePlaceholder({
  title,
  description,
  pageDescription,
}: FeaturePlaceholderProps) {
  return (
    <>
      <PageHeader title={title} description={pageDescription} />
      <EmptyState
        title="Conteudo em preparacao"
        description={description}
      />
    </>
  )
}