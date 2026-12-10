import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import clsx from 'clsx'
import { Camera, CheckCircle2, ChevronLeft, Circle, IdCard, RefreshCcw } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { qk, useApiMutation, useCountries, useKycStatus, useMe } from '../../api/hooks'
import type { Country, KycStatusResponse } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { PageHeader } from '../../components/ui/PageHeader'
import { ErrorState, Spinner } from '../../components/ui/States'
import { api } from '../../lib/api'
import { pick } from '../../lib/pick'

const STEPS = ['Profile Basics', 'Identity Verification', 'Biometrics Liveness'] as const
const HINTS = [
  'We’ll use this number for verification and messages about your account.',
  'Your ID is checked with the issuing authority. We never show the full number again.',
  'A quick selfie confirms it’s really you and matches your ID record.',
]

/** Works out which step to resume at from /kyc/status, whatever shape it returns. */
function stepsDone(s: KycStatusResponse | undefined): [boolean, boolean, boolean] {
  if (!s) return [false, false, false]
  const approved = /approved|verified/i.test(String(s.status ?? s.overallStatus ?? ''))
  const flag = (...p: string[]) => approved || !!pick(s, ...p)
  const steps = Array.isArray(s.steps) ? s.steps : []
  const fromSteps = (i: number, key: RegExp) => {
    const st = steps.find((x) => key.test(String(x.key ?? x.name ?? x.label ?? ''))) ?? steps[i]
    return !!st && (st.completed === true || /complete|done|approved|passed|success/i.test(String(st.status ?? '')))
  }
  return [
    flag('profileCompleted', 'profile.completed', 'steps.profile.completed') || fromSteps(0, /profile/i),
    flag('identityCompleted', 'identity.completed', 'steps.identity.completed') || fromSteps(1, /ident/i),
    flag('livenessCompleted', 'liveness.completed', 'steps.liveness.completed') || fromSteps(2, /live|bio/i),
  ]
}

export function KycPage() {
  const status = useKycStatus()
  const countries = useCountries()
  const done = useMemo(() => stepsDone(status.data), [status.data])
  const [step, setStep] = useState<number | null>(null)
  const [country, setCountry] = useState<Country | null>(null)
  const [approvedOpen, setApprovedOpen] = useState(false)

  // Resume at the first unfinished step (PRD: don't repeat completed steps).
  useEffect(() => {
    if (step === null && status.data) {
      const firstOpen = done.findIndex((d) => !d)
      setStep(firstOpen === -1 ? 2 : firstOpen)
    }
  }, [status.data, done, step])

  useEffect(() => {
    const code = (status.data?.countryCode as string | undefined) ?? 'NG'
    if (!country && countries.data) setCountry(countries.data.find((c) => c.code === code) ?? countries.data[0] ?? null)
  }, [countries.data, status.data, country])

  const allDone = done.every(Boolean)
  const current = step ?? 0

  return (
    <>
      <PageHeader title="Complete KYC" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Onboarding' }]} />
      <Card className="grid gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,480px)_1fr]">
        <aside className="flex flex-col items-center gap-8 rounded-2xl bg-gradient-to-b from-brand-soft to-white px-6 py-10 text-center">
          <IdCard className="size-16 text-brand-accent" aria-hidden />
          <ol className="flex flex-col items-center gap-5" aria-label="Verification steps">
            {STEPS.map((label, i) => {
              const isDone = done[i]
              const isCurrent = i === current && !allDone
              return (
                <li key={label} aria-current={isCurrent ? 'step' : undefined} className={clsx('flex flex-col items-center gap-1.5 text-lg', isCurrent || isDone ? 'text-brand' : 'text-muted')}>
                  {isDone ? <CheckCircle2 className="size-6 fill-brand text-white" aria-hidden /> : <Circle className="size-6" aria-hidden />}
                  <span>{label}</span>
                  <span className="sr-only">{isDone ? '(completed)' : isCurrent ? '(current step)' : '(not started)'}</span>
                </li>
              )
            })}
          </ol>
          <p className="max-w-xs text-sm text-ink">{HINTS[current]}</p>
        </aside>

        <section className="flex min-h-[520px] flex-col rounded-2xl border border-line bg-canvas/60" aria-live="polite">
          <div className="flex h-14 items-center justify-between px-5">
            {current > 0 && !allDone ? (
              <button className="flex items-center gap-1 text-ink-2 hover:text-ink" onClick={() => setStep(current - 1)}>
                <ChevronLeft className="size-4" aria-hidden /> Previous
              </button>
            ) : <span />}
            <span className="text-sm text-muted">Step {current + 1} of 3</span>
          </div>
          <div className="flex flex-1 flex-col rounded-2xl border border-line bg-white p-6 sm:p-12">
            {status.isPending || countries.isPending ? (
              <Spinner label="Loading your verification progress" />
            ) : status.isError || countries.isError ? (
              <ErrorState error={status.error ?? countries.error} onRetry={() => { status.refetch(); countries.refetch() }} />
            ) : allDone ? (
              <Approved />
            ) : current === 0 ? (
              <ProfileStep countries={countries.data ?? []} country={country} setCountry={setCountry} defaults={status.data} onDone={() => setStep(1)} />
            ) : current === 1 ? (
              <IdentityStep country={country} onDone={() => setStep(2)} />
            ) : (
              <LivenessStep onDone={() => setApprovedOpen(true)} />
            )}
          </div>
        </section>
      </Card>
      <ApprovedModal open={approvedOpen} onOpenChange={setApprovedOpen} />
    </>
  )
}

function StepHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mb-8">
      <h2 className="text-2xl font-medium text-ink sm:text-[28px]">{title}</h2>
      <p className="mt-1 text-ink-2">{sub}</p>
    </div>
  )
}

function ProfileStep({ countries, country, setCountry, defaults, onDone }: { countries: Country[]; country: Country | null; setCountry: (c: Country) => void; defaults?: KycStatusResponse; onDone: () => void }) {
  const schema = z.object({ phoneNumber: z.string().trim().min(1, 'Enter your mobile number').regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number, digits only') })
  const { register, handleSubmit, formState: { errors } } = useForm<{ phoneNumber: string }>({ resolver: zodResolver(schema), defaultValues: { phoneNumber: (defaults?.phoneNumber as string) ?? '' } })
  const save = useApiMutation((v: { phoneNumber: string }) => api('/kyc/profile', { method: 'PUT', body: { countryCode: country?.code, phoneNumber: v.phoneNumber.replace(/[\s-]/g, '') } }), [qk.kyc, qk.me])

  return (
    <form noValidate className="flex flex-1 flex-col" onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: onDone }))}>
      <StepHeading title="Profile Basics" sub="Select your operating region and default currency for salary processing." />
      <div className="flex flex-col gap-5">
        <FormError error={save.error} />
        <Select label="Country" value={country?.code ?? ''} onChange={(e) => { const c = countries.find((x) => x.code === e.target.value); if (c) setCountry(c) }}>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name} ({c.currency})</option>)}
        </Select>
        <Input label="Mobile phone number" type="tel" autoComplete="tel-national" inputMode="tel" prefix={<span className="text-sm text-ink">{country?.dialCode}</span>} className="pl-16" placeholder="803 456 7890" error={errors.phoneNumber?.message} {...register('phoneNumber')} />
      </div>
      <Button type="submit" size="lg" block className="mt-auto" loading={save.isPending}>Continue</Button>
    </form>
  )
}

function IdentityStep({ country, onDone }: { country: Country | null; onDone: () => void }) {
  const isNigeria = country?.region === 'nigeria' || country?.code === 'NG'
  return isNigeria ? <NigeriaIdentity onDone={onDone} /> : <InternationalIdentity country={country} onDone={onDone} />
}

function NigeriaIdentity({ onDone }: { onDone: () => void }) {
  const [method, setMethod] = useState<'bvn' | 'nin'>('bvn')
  const schema = z.object({ idNumber: z.string().trim().regex(/^\d{11}$/, `Your ${method.toUpperCase()} is 11 digits`) })
  const { register, handleSubmit, formState: { errors } } = useForm<{ idNumber: string }>({ resolver: zodResolver(schema) })
  const verify = useApiMutation((v: { idNumber: string }) => api('/kyc/identity/nigeria', { method: 'POST', body: { method, idNumber: v.idNumber } }), [qk.kyc, qk.me])

  return (
    <form noValidate className="flex flex-1 flex-col" onSubmit={handleSubmit((v) => verify.mutate(v, { onSuccess: onDone }))}>
      <StepHeading title="Identity Verification" sub="Choose one: your Bank Verification Number or National Identification Number." />
      <div className="flex flex-col gap-5">
        <FormError error={verify.error} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Verification method</legend>
          <div className="grid grid-cols-2 gap-3">
            {(['bvn', 'nin'] as const).map((m) => (
              <label key={m} className={clsx('flex cursor-pointer items-center gap-3 rounded-xl border p-4 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand', method === m ? 'border-brand bg-brand-soft' : 'border-line')}>
                <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="accent-[var(--color-brand)]" />
                <span className="font-medium">{m.toUpperCase()}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Input label={method === 'bvn' ? 'BVN' : 'NIN'} inputMode="numeric" autoComplete="off" maxLength={11} hint={method === 'bvn' ? 'Dial *565*0# on your registered line to get your BVN.' : 'Your 11-digit NIN is on your NIMC slip or card.'} error={errors.idNumber?.message} {...register('idNumber')} />
      </div>
      <Button type="submit" size="lg" block className="mt-auto" loading={verify.isPending}>Verify identity</Button>
    </form>
  )
}

const fileSchema = z.instanceof(FileList).refine((f) => f.length === 1, 'Upload a photo of your document').refine((f) => !f[0] || f[0].size <= 2 * 1024 * 1024, 'The file must be 2MB or smaller').refine((f) => !f[0] || /image\/(png|jpe?g)/.test(f[0].type), 'Use a PNG or JPG image')

function InternationalIdentity({ country, onDone }: { country: Country | null; onDone: () => void }) {
  const schema = z.object({ documentType: z.enum(['passport', 'drivers_license']), front: fileSchema, back: z.instanceof(FileList).optional() })
  type V = z.infer<typeof schema>
  const { register, handleSubmit, watch, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema), defaultValues: { documentType: 'passport' } })
  const upload = useApiMutation((v: V) => {
    const fd = new FormData()
    fd.append('documentType', v.documentType)
    fd.append('front', v.front[0])
    if (v.back?.[0]) fd.append('back', v.back[0])
    return api('/kyc/identity/international', { method: 'POST', body: fd })
  }, [qk.kyc, qk.me])

  const methods = country?.methods ?? ['passport', 'drivers_license']
  return (
    <form noValidate className="flex flex-1 flex-col" onSubmit={handleSubmit((v) => upload.mutate(v, { onSuccess: onDone }))}>
      <StepHeading title="Identity Verification" sub={`Upload a government-issued ID for ${country?.name ?? 'your country'}.`} />
      <div className="flex flex-col gap-5">
        <FormError error={upload.error} />
        <Select label="Document type" {...register('documentType')}>
          {methods.map((m) => <option key={m} value={m}>{m === 'passport' ? 'Passport' : 'Driver’s license'}</option>)}
        </Select>
        <Input label="Front of document" type="file" accept="image/png,image/jpeg" className="pt-2.5" hint="PNG or JPG, up to 2MB" error={errors.front?.message as string | undefined} {...register('front')} />
        {watch('documentType') === 'drivers_license' && <Input label="Back of document" optional type="file" accept="image/png,image/jpeg" className="pt-2.5" {...register('back')} />}
      </div>
      <Button type="submit" size="lg" block className="mt-auto" loading={upload.isPending}>Upload and continue</Button>
    </form>
  )
}

/** Camera capture with a file-upload fallback (no camera, or permission denied). */
function LivenessStep({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [camError, setCamError] = useState<string | null>(null)
  const [shot, setShot] = useState<Blob | null>(null)
  const preview = useMemo(() => (shot ? URL.createObjectURL(shot) : null), [shot])
  const submit = useApiMutation((blob: Blob) => {
    const fd = new FormData()
    fd.append('selfie', blob, 'selfie.jpg')
    return api('/kyc/liveness', { method: 'POST', body: fd })
  }, [qk.kyc, qk.me, qk.dashboard])

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }
  const start = async () => {
    setCamError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch {
      setCamError('We couldn’t access your camera. Allow camera access in your browser, or upload a clear selfie instead.')
    }
  }
  useEffect(() => {
    if (!shot) start()
    return stop
  }, [shot])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const capture = () => {
    const v = videoRef.current
    if (!v || !v.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d')?.drawImage(v, 0, 0)
    canvas.toBlob((b) => b && setShot(b), 'image/jpeg', 0.9)
    stop()
  }

  return (
    <div className="flex flex-1 flex-col">
      <StepHeading title="Biometrics Liveness" sub="Face the camera in good light. Remove glasses or hats, and keep your face inside the frame." />
      <FormError error={submit.error} />
      <div className="mx-auto mt-2 grid aspect-[4/3] w-full max-w-md place-items-center overflow-hidden rounded-3xl bg-ink">
        {preview ? (
          <img src={preview} alt="Your captured selfie" className="size-full object-cover" />
        ) : camError ? (
          <p className="p-6 text-center text-sm text-white">{camError}</p>
        ) : (
          <video ref={videoRef} autoPlay playsInline muted className="size-full -scale-x-100 object-cover" aria-label="Camera preview" />
        )}
      </div>
      {camError && !shot && (
        <label className="mx-auto mt-4 cursor-pointer text-sm font-medium text-brand hover:underline">
          Upload a selfie instead
          <input type="file" accept="image/png,image/jpeg" capture="user" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setShot(f) }} />
        </label>
      )}
      <div className="mt-auto flex flex-col gap-3 pt-8 sm:flex-row">
        {shot ? (
          <>
            <Button variant="secondary" size="lg" block onClick={() => { setShot(null); submit.reset() }}><RefreshCcw className="size-4" aria-hidden /> Retake</Button>
            <Button size="lg" block loading={submit.isPending} onClick={() => submit.mutate(shot, { onSuccess: onDone })}>Submit selfie</Button>
          </>
        ) : (
          <Button size="lg" block onClick={capture} disabled={!!camError}><Camera className="size-4" aria-hidden /> Take shot</Button>
        )}
      </div>
    </div>
  )
}

function Approved() {
  const navigate = useNavigate()
  return (
    <div className="m-auto flex max-w-sm flex-col items-center gap-4 text-center">
      <CheckCircle2 className="size-14 text-success" aria-hidden />
      <h2 className="text-2xl font-medium">You’re verified</h2>
      <p className="text-ink-2">Splits, transfers and your salary account are unlocked.</p>
      <Button size="lg" onClick={() => navigate('/')}>Go to Dashboard</Button>
    </div>
  )
}

function ApprovedModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const me = useMe()
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Identity Approved"
      description={`Thanks${me.data?.firstName ? `, ${me.data.firstName}` : ''}. Your identity is verified, so you can now run splits and receive salary into PaySplit.`}
      footer={<Button block onClick={() => { qc.invalidateQueries(); navigate('/') }}>Go to Dashboard</Button>}
    />
  )
}
