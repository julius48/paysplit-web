import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { TxFilters } from '../../api/hooks'
import { api, errorMessage } from '../../lib/api'

/** Downloads "Export Statement CSV" with the same filters as the list (server caps at 5,000 rows). */
export function useExportCsv() {
  return useMutation({
    mutationFn: async (filters: Omit<TxFilters, 'page' | 'limit'>) => {
      const res = await api<Response>('/transactions/export', { query: { ...filters }, raw: true })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `paysplit-statement-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
    onSuccess: () => toast.success('Statement downloaded'),
    onError: (e) => toast.error(`Export failed: ${errorMessage(e)}`),
  })
}
