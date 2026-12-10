/**
 * Response types. The OpenAPI contract describes requests only, so these are
 * our best reading of the endpoint descriptions. Fields are optional on purpose:
 * UI code must render sensibly when a field is absent.
 */
export type Id = string

export interface Onboarding {
  emailVerified?: boolean
  kycStatus?: KycStatus
  kycCompleted?: boolean
  setupCompleted?: boolean
  nextStep?: string
  [k: string]: unknown
}

export type KycStatus = 'not_started' | 'in_progress' | 'pending' | 'pending_review' | 'action_required' | 'approved' | 'rejected' | string

export interface User {
  id: Id
  firstName: string
  lastName: string
  email: string
  phoneNumber?: string | null
  profileImageUrl?: string | null
  avatarUrl?: string | null
  kycStatus?: KycStatus
  onboarding?: Onboarding
  createdAt?: string
}

export interface AuthResponse {
  accessToken?: string
  token?: string
  user?: User
  onboarding?: Onboarding
}

export interface Category {
  id: Id
  name: string
  slug: string
}

export interface Country {
  code: string
  name: string
  dialCode: string
  currency: string
  region: 'nigeria' | 'international'
  methods: string[]
}

export interface KycStep {
  key?: string
  name?: string
  label?: string
  status?: string
  completed?: boolean
}

export interface KycStatusResponse {
  status?: KycStatus
  overallStatus?: KycStatus
  countryCode?: string | null
  phoneNumber?: string | null
  currentStep?: string | number
  steps?: KycStep[] | Record<string, unknown>
  profileCompleted?: boolean
  identityCompleted?: boolean
  livenessCompleted?: boolean
  [k: string]: unknown
}

export type AccentColor = 'green' | 'orange' | 'purple' | 'blue' | 'red' | 'yellow' | 'teal' | 'pink'

export interface Wallet {
  id: Id
  name: string
  accentColor?: AccentColor
  category?: Category | null
  categoryId?: Id
  balance?: number
  availableBalance?: number
  targetAmount?: number | null
  progress?: number | null
  totalAllocated?: number
  totalMovedBack?: number
  rule?: SplitRule | null
  splitRule?: SplitRule | null
  createdAt?: string
}

export interface Bank {
  code: string
  name: string
}

export interface Beneficiary {
  id: Id
  accountName?: string
  name?: string
  accountNumber?: string
  bankName?: string
  bankCode?: string
  narration?: string | null
  status?: 'active' | 'paused'
  category?: Category | null
  totalAllocated?: number
  rule?: SplitRule | null
  splitRule?: SplitRule | null
  createdAt?: string
}

export interface SplitRule {
  id: Id
  name: string
  priority: number
  destinationType: 'wallet' | 'beneficiary'
  walletId?: Id | null
  beneficiaryId?: Id | null
  wallet?: Pick<Wallet, 'id' | 'name'> | null
  beneficiary?: Pick<Beneficiary, 'id' | 'accountName' | 'name' | 'bankName'> | null
  destinationName?: string
  method: 'fixed' | 'percentage'
  value: number
  amount?: number
  status: 'active' | 'paused' | 'draft' | string
  createdAt?: string
  updatedAt?: string
}

export interface SplitSummary {
  monthlySalary?: number
  salary?: number
  totalAllocated?: number
  allocated?: number
  remainder?: number
  remaining?: number
  allocatedPercent?: number
  bar?: Array<{ name?: string; amount?: number; percent?: number; color?: string }>
  [k: string]: unknown
}

export type TxStatus = 'pending' | 'processing' | 'success' | 'failed' | 'reversed' | 'retrying' | string

export interface Transaction {
  id: Id
  reference?: string
  description?: string
  type?: string
  direction?: 'in' | 'out'
  status?: TxStatus
  amount?: number
  signedAmount?: number
  fee?: number
  currency?: string
  category?: Category | string | null
  source?: string | { name?: string; type?: string } | null
  destination?: string | { name?: string; type?: string } | null
  destinationName?: string
  ruleName?: string | null
  splitRunId?: Id | null
  providerReference?: string | null
  failureReason?: string | null
  createdAt?: string
  date?: string
}

export interface Notification {
  id: Id
  title?: string
  message?: string
  body?: string
  type?: string
  read?: boolean
  isRead?: boolean
  readAt?: string | null
  createdAt?: string
}

export interface ChannelPrefs {
  salaryReceived?: boolean
  splitCompleted?: boolean
  transferUpdates?: boolean
  accountUpdates?: boolean
}
export interface NotificationPrefs {
  push?: ChannelPrefs
  sms?: ChannelPrefs
  email?: ChannelPrefs
}

export interface Income {
  employerName: string
  monthlyAmount: number
  paydayDay: number
}

export interface SalaryAccount {
  status?: string
  balance?: number
  accountName?: string
  accountNumber?: string
  bankName?: string
  accounts?: Array<{ accountName?: string; accountNumber?: string; bankName?: string }>
  [k: string]: unknown
}

export interface DashboardSummary {
  [k: string]: unknown
}

export interface SplitRun {
  id: Id
  status?: string
  trigger?: string
  salaryAmount?: number
  totalAllocated?: number
  remaining?: number
  createdAt?: string
  transactions?: Transaction[]
  skipped?: Array<{ ruleName?: string; reason?: string; requested?: number; available?: number }>
}
