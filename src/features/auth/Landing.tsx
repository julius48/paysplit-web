import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import arrowRight from '../../assets/icons/arrow-right-white.svg'
import apple from '../../assets/landing/apple.svg'
import googlePlay from '../../assets/landing/google-play.svg'
import macbook from '../../assets/landing/macbook.webp'
import platform from '../../assets/landing/platform.webp'
import screen from '../../assets/landing/screen.webp'
import { Logo } from '../../components/layout/Logo'
import { setDocumentTitle } from '../../components/layout/RouteFocus'

const BG =
  "radial-gradient(37% 110% at 13% 115%, rgba(51,167,245,.31), rgba(51,167,245,0)), radial-gradient(31% 106% at 67% 112%, rgba(51,167,245,.23), rgba(51,167,245,.17) 45%, rgba(51,167,245,0)), linear-gradient(90deg, #000, #121212)"

/** Figma "Landing Page" (6239:53804): top bar, Arimo 70 headline, store badges and the MacBook mockup. */
export function Landing({ backdrop }: { backdrop?: boolean }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden" style={{ backgroundImage: BG }}>
      <header className="relative z-[2] flex items-center justify-between gap-4 px-5 py-[21px] sm:px-[50px]">
        <Link to="/welcome" aria-label="PaySplit home" className="w-[240px]"><Logo invert /></Link>
        <nav aria-label="Site" className="hidden items-center gap-10 text-base leading-6 text-[#faf9f6] md:flex">
          {/* No marketing pages exist yet; these mirror the design. */}
          <span>About PaySplit</span>
          <span>Blog</span>
          <span>Contact</span>
        </nav>
        <div className="flex items-center justify-end gap-2 sm:w-[240px] sm:justify-between">
          <Link to="/login" className="flex h-[60px] items-center gap-2 rounded-xl px-4 text-sm text-white hover:bg-white/10">
            Login <img src={arrowRight} alt="" aria-hidden width={16} height={16} />
          </Link>
          <Link to="/signup" className="flex h-[60px] items-center gap-2 rounded-xl bg-brand px-4 text-[13.846px] leading-[1.3] text-white hover:bg-brand-hover">
            Get Started <img src={arrowRight} alt="" aria-hidden width={16} height={16} />
          </Link>
        </div>
      </header>

      <main id={backdrop ? undefined : 'main'} className="relative z-[1] min-h-[801px] flex-1">
        {/* MacBook mockup: frame, app screen and the lit platform, positioned as in the 1440 frame. */}
        <div aria-hidden className="pointer-events-none absolute top-[-155px] left-[80px] hidden h-[1198px] w-[1597px] lg:block">
          <img src={macbook} alt="" className="absolute top-[324px] left-[190px] h-[613px] w-[1009px] object-cover" />
          <img src={screen} alt="" className="absolute top-[336px] left-[534px] h-[560px] w-[651px] object-cover" />
          <img src={platform} alt="" className="absolute top-[825px] left-0 h-[372px] w-[1597px] object-cover" />
        </div>
        <div aria-hidden className="pointer-events-none absolute top-[497px] bottom-[-416px] left-[calc(50%+260px)] w-[720px] -translate-x-1/2 rounded-[720px] bg-[#121212cc] blur-[97px]" />

        <div className="relative flex flex-col items-start gap-[33px] px-5 pt-16 sm:px-14 lg:pt-[170px]">
          <h1 className="max-w-[493px] font-display text-5xl leading-[1] text-white sm:text-[70px] sm:leading-[61px]">We automate salary partitions that ignite financial clarity.</h1>
          <div className="flex flex-wrap gap-2 font-poppins">
            <StoreBadge icon={apple} iconSize={28} store="App Store" />
            <StoreBadge icon={googlePlay} iconSize={24} store="Google play" />
          </div>
        </div>
      </main>
    </div>
  )
}

/** The apps are not published yet, so the badges are presentational. */
function StoreBadge({ icon, iconSize, store }: { icon: string; iconSize: number; store: string }) {
  return (
    <span className="flex w-[175px] items-center justify-center gap-1.5 rounded-[20px] bg-[#121212] px-5 py-2.5">
      <span className="grid size-7 place-items-center"><img src={icon} alt="" aria-hidden style={{ height: iconSize, width: 'auto' }} /></span>
      <span className="flex flex-col">
        <span className="w-[100px] text-[11px] leading-[1.3] text-[#b3b3b3]">Download on the</span>
        <span className="w-[100px] text-base leading-[1.5] font-medium text-white">{store}</span>
      </span>
    </span>
  )
}

/** Public landing route. */
export function LandingPage() {
  useEffect(() => setDocumentTitle('Automated salary splits'), [])
  return <Landing />
}
