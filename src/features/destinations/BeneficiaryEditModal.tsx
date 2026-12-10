import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { MONEY_KEYS, useApiMutation, useCategories } from '../../api/hooks'
import type { Beneficiary } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Input, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { Segmented } from '../../components/ui/Segmented'
import { api } from '../../lib/api'

/** Edit what can change after a beneficiary is verified: category, narration, and whether splits pay it. */
export function BeneficiaryEditModal({ beneficiary, onClose }: { beneficiary: Beneficiary | null; onClose: () => void }) {
  const cats = useCategories()
  const [categoryId, setCategoryId] = useState('')
  const [narration, setNarration] = useState('')
  const [status, setStatus] = useState<'active' | 'paused'>('active')
  useEffect(() => {
    if (!beneficiary) return
    setCategoryId(beneficiary.category?.id ?? '')
    setNarration(beneficiary.narration ?? '')
    setStatus(beneficiary.status === 'paused' ? 'paused' : 'active')
  }, [beneficiary])
  const save = useApiMutation(
    () => api(`/beneficiaries/${beneficiary!.id}`, { method: 'PATCH', body: { categoryId: categoryId || undefined, narration: narration.trim() || null, status } }),
    MONEY_KEYS,
  )
  const tooLong = narration.length > 100

  return (
    <Modal
      open={!!beneficiary}
      onOpenChange={(o) => !o && onClose()}
      size="lg"
      decorated
      title="Edit Beneficiary"
      description={beneficiary ? `${beneficiary.accountName ?? beneficiary.name ?? ''} · ${beneficiary.bankName ?? ''}` : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="ben-edit" loading={save.isPending} disabled={tooLong}>Save</Button>
        </>
      }
    >
      <form id="ben-edit" noValidate className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined, { onSuccess: () => { toast.success('Beneficiary updated'); onClose() } }) }}>
        <FormError error={save.error} />
        <Select label="Select Category" placeholder="Select category" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Input label="Payment Narration / Reference Note (optional)" placeholder="e.g., payment for rent" value={narration} onChange={(e) => setNarration(e.target.value)} error={tooLong ? 'Keep the narration under 100 characters' : undefined} />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm leading-5 font-medium text-label">Status</span>
          <Segmented label="Beneficiary status" value={status} onChange={setStatus} options={[{ value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }]} />
          <p className="text-sm text-muted">Paused beneficiaries are skipped when your salary is split.</p>
        </div>
      </form>
    </Modal>
  )
}
