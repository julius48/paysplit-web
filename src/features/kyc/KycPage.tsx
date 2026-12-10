import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import clsx from 'clsx'
import { forwardRef, useEffect, useId, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { qk, useApiMutation, useCountries, useKycStatus } from '../../api/hooks'
import type { Country, KycStatusResponse } from '../../api/types'
import { Button } from '../../components/ui/Button'
import { Input, PrefixField, Select } from '../../components/ui/Field'
import { FormError } from '../../components/ui/FormError'
import { Modal } from '../../components/ui/Modal'
import { Icon } from '../../components/ui/Icon'
import { MaskIcon } from '../../components/ui/MaskIcon'
import { PageBody, PageHeader } from '../../components/ui/PageHeader'
import { RadioCard } from '../../components/ui/RadioCard'
import { Segmented } from '../../components/ui/Segmented'
import profileArt from '../../assets/kyc/profile.webp'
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

  const [region, setRegion] = useState<'nigeria' | 'international' | null>(null)
  const isNigeria = region ? region === 'nigeria' : country?.region === 'nigeria' || country?.code === 'NG'

  return (
    <>
      <PageHeader title="Complete KYC" crumbs={[{ label: 'Dashboard', to: '/' }, { label: 'Onboarding' }]} />
      <PageBody className="flex flex-col gap-4 lg:flex-row lg:items-stretch">
        <aside className="flex w-full shrink-0 flex-col items-center gap-10 rounded-[20px] bg-gradient-to-b from-brand-soft to-transparent px-6 py-10 text-center lg:w-[492px] lg:gap-[70px]">
          <div className="relative size-[144px] overflow-hidden" aria-hidden>
            <img src={profileArt} alt="" className="absolute top-[-17%] left-[-35%] h-[134%] w-[169%] max-w-none mix-blend-luminosity" />
          </div>
          <div className="flex flex-col items-center gap-8">
            <ol className="flex flex-col items-center gap-5" aria-label="Verification steps">
              {STEPS.map((label, i) => {
                const isDone = done[i]
                const isCurrent = i === current && !allDone
                return (
                  <li key={label} aria-current={isCurrent ? 'step' : undefined} className="flex flex-col items-center gap-1.5">
                    {isDone ? (
                      <MaskIcon name="tick-circle-bold" size={27} className="text-black" />
                    ) : isCurrent ? (
                      <Icon name="tick-circle-bold" size={27} />
                    ) : (
                      <span className="opacity-50"><Icon name="tick-circle" size={27} /></span>
                    )}
                    <span className={clsx('text-xl', isCurrent ? 'font-medium text-brand' : isDone ? 'text-[#727272]' : 'text-[#727272]/60')}>{label}</span>
                    <span className="sr-only">{isDone ? '(completed)' : isCurrent ? '(current step)' : '(not started)'}</span>
                  </li>
                )
              })}
            </ol>
            <p className="max-w-[330px] text-base text-black">{HINTS[current]}</p>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-2.5 rounded-3xl border border-line bg-panel p-2" aria-live="polite">
          <div className="flex h-[41px] items-center justify-between px-4">
            <button
              className="flex items-center gap-1 text-base text-ink disabled:opacity-50"
              disabled={current === 0 || allDone}
              onClick={() => setStep(current - 1)}
            >
              <Icon name="arrow-left" size={18} /> Previous
            </button>
            {!allDone && current < 2 && (
              <button className="flex items-center gap-1 text-base text-brand hover:underline" onClick={() => setStep(current + 1)}>
                Skip step <Icon name="arrow-right-blue" size={18} />
              </button>
            )}
          </div>
          <div className="flex min-h-[560px] flex-1 flex-col rounded-[20px] lg:min-h-[690px] border border-line bg-white p-6 sm:p-10 xl:p-[70px]">
            {status.isPending || countries.isPending ? (
              <Spinner label="Loading your verification progress" />
            ) : status.isError || countries.isError ? (
              <ErrorState error={status.error ?? countries.error} onRetry={() => { status.refetch(); countries.refetch() }} />
            ) : allDone ? (
              <Approved />
            ) : current === 0 ? (
              <ProfileStep countries={countries.data ?? []} country={country} setCountry={setCountry} defaults={status.data} onDone={() => setStep(1)} />
            ) : current === 1 ? (
              <IdentityStep isNigeria={isNigeria} setRegion={setRegion} country={country} onDone={() => setStep(2)} />
            ) : (
              <LivenessStep onDone={() => setApprovedOpen(true)} />
            )}
          </div>
        </section>
      </PageBody>
      <ApprovedModal open={approvedOpen} onOpenChange={setApprovedOpen} />
    </>
  )
}

function StepHeading({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <h2 className="text-2xl font-medium text-[#171918] sm:text-[28px]">{title}</h2>
      <p className="mt-1 text-base leading-[25px] text-[#475467] sm:text-lg">{sub}</p>
    </div>
  )
}

function ProfileStep({ countries, country, setCountry, defaults, onDone }: { countries: Country[]; country: Country | null; setCountry: (c: Country) => void; defaults?: KycStatusResponse; onDone: () => void }) {
  const schema = z.object({ phoneNumber: z.string().trim().min(1, 'Enter your mobile number').regex(/^\+?[\d\s-]{7,16}$/, 'Enter a valid phone number, digits only') })
  const { register, handleSubmit, formState: { errors } } = useForm<{ phoneNumber: string }>({ resolver: zodResolver(schema), defaultValues: { phoneNumber: (defaults?.phoneNumber as string) ?? '' } })
  const save = useApiMutation((v: { phoneNumber: string }) => api('/kyc/profile', { method: 'PUT', body: { countryCode: country?.code, phoneNumber: v.phoneNumber.replace(/[\s-]/g, '') } }), [qk.kyc, qk.me])

  return (
    <form noValidate className="flex flex-1 flex-col gap-[43px]" onSubmit={handleSubmit((v) => save.mutate(v, { onSuccess: onDone }))}>
      <StepHeading title="Profile Basics" sub="Select your operating region and default currency for salary processing." />
      <div className="flex flex-col gap-5">
        <FormError error={save.error} />
        <Select label="Country" value={country?.code ?? ''} onChange={(e) => { const c = countries.find((x) => x.code === e.target.value); if (c) setCountry(c) }}>
          {countries.map((c) => <option key={c.code} value={c.code}>{c.name}{c.currency ? ` (${c.currency})` : ''}</option>)}
        </Select>
        <PrefixField
          label="Mobile Phone Number"
          type="tel"
          autoComplete="tel-national"
          inputMode="tel"
          placeholder="803 456 7890"
          prefixLabel="Country dialling code"
          prefixValue={country?.code ?? ''}
          prefixOptions={countries.map((c) => ({ value: c.code, label: c.dialCode ?? c.code }))}
          onPrefixChange={(code) => { const c = countries.find((x) => x.code === code); if (c) setCountry(c) }}
          error={errors.phoneNumber?.message}
          {...register('phoneNumber')}
        />
      </div>
      <Button type="submit" size="lg" block className="mt-auto" loading={save.isPending}>Continue</Button>
    </form>
  )
}

function IdentityStep({ isNigeria, setRegion, country, onDone }: { isNigeria: boolean; setRegion: (r: 'nigeria' | 'international') => void; country: Country | null; onDone: () => void }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="mb-[43px]"><StepHeading title="Select Verification Region" sub="Provide government identification credentials corresponding to your country." /></div>
      <fieldset className="mb-6 min-w-0">
        <legend className="sr-only">Verification region</legend>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <RadioCard name="region" checked={isNigeria} onSelect={() => setRegion('nigeria')} title="Nigeria Identity" caption="BVN + NIN" />
          <RadioCard name="region" checked={!isNigeria} onSelect={() => setRegion('international')} title="International ID" caption="Passport / Driver's License" />
        </div>
      </fieldset>
      {isNigeria ? <NigeriaIdentity onDone={onDone} /> : <InternationalIdentity country={country} onDone={onDone} />}
    </div>
  )
}

function NigeriaIdentity({ onDone }: { onDone: () => void }) {
  const [method, setMethod] = useState<'bvn' | 'nin'>('bvn')
  const schema = z.object({ idNumber: z.string().trim().regex(/^\d{11}$/, `Your ${method.toUpperCase()} is 11 digits`) })
  const { register, handleSubmit, formState: { errors } } = useForm<{ idNumber: string }>({ resolver: zodResolver(schema) })
  const verify = useApiMutation((v: { idNumber: string }) => api('/kyc/identity/nigeria', { method: 'POST', body: { method, idNumber: v.idNumber } }), [qk.kyc, qk.me])

  return (
    <form noValidate className="flex flex-1 flex-col gap-[43px]" onSubmit={handleSubmit((v) => verify.mutate(v, { onSuccess: onDone }))}>
      <div className="flex flex-col gap-1.5">
        <FormError error={verify.error} />
        <span className="text-sm leading-5 font-medium text-label">Select Identity Verification Method *</span>
        <Segmented label="Identity verification method" value={method} onChange={setMethod} options={[{ value: 'bvn', label: 'Bank Verification Number (BVN)' }, { value: 'nin', label: 'National ID (NIN)' }]} />
        <Input
          label={method === 'bvn' ? 'BVN' : 'NIN'}
          hideLabel
          inputMode="numeric"
          autoComplete="off"
          maxLength={11}
          placeholder="e.g,. 22234918239"
          hint={method === 'bvn' ? 'Dial *565*0# on your registered mobile number to check BVN. Your identifier is strictly encrypted and transmitted via secure TLS to the approved verification provider. It is never logged in plaintext.' : 'Your 11-digit NIN is on your NIMC slip or card. It is encrypted and sent only to the approved verification provider.'}
          error={errors.idNumber?.message}
          {...register('idNumber')}
        />
      </div>
      <Button type="submit" size="lg" block className="mt-auto" loading={verify.isPending}>{method === 'bvn' ? 'Verify BVN' : 'Verify NIN'}</Button>
    </form>
  )
}

const fileSchema = z.instanceof(FileList).refine((f) => f.length === 1, 'Upload a photo of your document').refine((f) => !f[0] || f[0].size <= 2 * 1024 * 1024, 'The file must be 2MB or smaller').refine((f) => !f[0] || /image\/(png|jpe?g)/.test(f[0].type), 'Use a PNG or JPG image')

function InternationalIdentity({ country, onDone }: { country: Country | null; onDone: () => void }) {
  const schema = z.object({ documentType: z.enum(['passport', 'drivers_license']), front: fileSchema, back: z.instanceof(FileList).optional() })
  type V = z.infer<typeof schema>
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema), defaultValues: { documentType: 'passport' } })
  const upload = useApiMutation((v: V) => {
    const fd = new FormData()
    fd.append('documentType', v.documentType)
    fd.append('front', v.front[0])
    if (v.back?.[0]) fd.append('back', v.back[0])
    return api('/kyc/identity/international', { method: 'POST', body: fd })
  }, [qk.kyc, qk.me])

  const methods = country?.methods ?? ['passport', 'drivers_license']
  const type = watch('documentType')
  const front = watch('front')
  return (
    <form noValidate className="flex flex-1 flex-col gap-[43px]" onSubmit={handleSubmit((v) => upload.mutate(v, { onSuccess: onDone }))}>
      <div className="flex flex-col gap-1.5">
        <FormError error={upload.error} />
        <span className="text-sm leading-5 font-medium text-label">Select Identity Verification Method *</span>
        <Segmented label="Document type" value={type} onChange={(v) => setValue('documentType', v)} options={methods.map((m) => ({ value: m as 'passport' | 'drivers_license', label: m === 'passport' ? 'Passport' : 'Driver’s License' }))} />
        <UploadBox label={`Upload ${type === 'passport' ? 'passport photo page' : 'front of driver’s license'}`} file={front?.[0]} error={errors.front?.message as string | undefined} {...register('front')} />
        {type === 'drivers_license' && <UploadBox label="Upload back of driver’s license (optional)" file={watch('back')?.[0]} {...register('back')} />}
      </div>
      <Button type="submit" size="lg" block className="mt-auto" loading={upload.isPending}>Submit for verification</Button>
    </form>
  )
}

/** Figma upload box: dashed-free bordered card, "Click to upload or drag and drop", PNG/JPG up to 2MB. */
const UploadBox = forwardRef<HTMLInputElement, { label: string; file?: File; error?: string } & React.InputHTMLAttributes<HTMLInputElement>>(function UploadBox({ label, file, error, ...rest }, ref) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={clsx('flex cursor-pointer flex-col items-center gap-3 rounded-xl border bg-white px-6 py-4 text-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#0b74c4]', error ? 'border-danger-badge' : 'border-[#e4e7ec]')}>
        <span className="grid size-10 place-items-center rounded-[28px] border-[6px] border-[#f9fafb] bg-[#f2f4f7]"><Icon name="upload" size={20} /></span>
        <span className="text-sm leading-5 text-[#475467]"><span className="font-semibold text-[#202d62]">Click to upload</span> or drag and drop</span>
        <span className="text-xs leading-[18px] text-[#475467]">{file ? file.name : 'PNG, JPG (up to 2MB)'}</span>
        <span className="sr-only">{label}</span>
        <input ref={ref} id={id} type="file" accept="image/png,image/jpeg" className="sr-only" aria-invalid={!!error || undefined} {...rest} />
      </label>
      {error && <p role="alert" className="text-sm font-medium text-danger-badge">{error}</p>}
    </div>
  )
})

/** Camera capture with a file-upload fallback (no camera, or permission denied). */
function LivenessStep({ onDone }: { onDone: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const bgRef = useRef<HTMLVideoElement>(null)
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
      if (bgRef.current) bgRef.current.srcObject = stream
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
    <div className="flex flex-1 flex-col gap-[43px]">
      <StepHeading title="Biometric Liveness Verification" sub="Ensure you are in good lighting. Look directly into the camera frame." />
      <FormError error={submit.error} />
      <div className="relative grid h-[330px] w-full place-items-center overflow-hidden rounded-xl bg-panel">
        {preview ? (
          <>
            <img src={preview} alt="" aria-hidden className="absolute inset-0 size-full scale-110 object-cover opacity-30 blur-md" />
            <img src={preview} alt="Your captured selfie" className="relative size-[258px] rounded-full border-4 border-[#0f9523] object-cover" />
          </>
        ) : camError ? (
          <p className="max-w-sm p-6 text-center text-sm text-ink">{camError}</p>
        ) : (
          <>
            <video ref={bgRef} autoPlay playsInline muted aria-hidden className="absolute inset-0 size-full scale-110 -scale-x-110 object-cover opacity-30 blur-md" />
            <video ref={videoRef} autoPlay playsInline muted className="relative size-[258px] -scale-x-100 rounded-full border-4 border-[#0f9523] object-cover" aria-label="Camera preview" />
          </>
        )}
      </div>
      <p className="mt-5 text-center text-sm font-medium text-black">{shot ? 'Happy with this photo? Submit it, or retake.' : 'Position your face inside the oval'}</p>
      {camError && !shot && (
        <label className="mx-auto mt-3 cursor-pointer text-sm font-medium text-brand hover:underline">
          Upload a selfie instead
          <input type="file" accept="image/png,image/jpeg" capture="user" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setShot(f) }} />
        </label>
      )}
      <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row">
        {shot ? (
          <>
            <Button variant="secondary" size="lg" block onClick={() => { setShot(null); submit.reset() }}>Retake</Button>
            <Button size="lg" block loading={submit.isPending} onClick={() => submit.mutate(shot, { onSuccess: onDone })}>Submit</Button>
          </>
        ) : (
          <Button size="lg" block onClick={capture} disabled={!!camError}>Take shot</Button>
        )}
      </div>
    </div>
  )
}

function Approved() {
  const navigate = useNavigate()
  return (
    <div className="m-auto flex max-w-sm flex-col items-center gap-4 text-center">
      <Icon name="tick-circle-bold" size={56} />
      <h2 className="text-2xl font-medium text-[#101828]">Identity Approved</h2>
      <p className="text-muted">Splits, transfers and your dedicated salary account are unlocked.</p>
      <Button size="lg" onClick={() => navigate('/?setup=1')}>Continue to Setup Checklist</Button>
    </div>
  )
}

function ApprovedModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      size="md"
      decorated
      title="Identity Approved"
      description="Your BVN and liveness check have been authenticated by the provider."
      footer={<Button onClick={() => { qc.invalidateQueries(); onOpenChange(false); navigate('/?setup=1') }}>Continue to Setup Checklist</Button>}
    />
  )
}
