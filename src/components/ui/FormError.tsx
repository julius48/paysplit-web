import { AlertCircle } from 'lucide-react'
import { errorMessage } from '../../lib/api'

/** Server-side error for a whole form, announced to screen readers. */
export function FormError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{errorMessage(error)}</span>
    </div>
  )
}
