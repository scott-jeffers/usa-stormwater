import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SiteSearch } from "@/components/SiteSearch";
import { MobileMenu, NavLinks } from "@/components/MobileMenu";

const NAV = [
  { href: "/requirements/", label: "Requirements" },
  { href: "/jurisdictions/", label: "Jurisdictions" },
  { href: "/manual/", label: "Model manual" },
  { href: "/programs/", label: "Programs" },
  { href: "/details/", label: "Design library" },
  { href: "/resources/", label: "Resources" },
];

export function SiteHeader() {
  return (
    <header data-pagefind-ignore="all" className="sticky top-0 z-40 border-b border-edge bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 sm:gap-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-ink hover:opacity-80">
          <BrandMark className="h-7 w-7 shrink-0" />
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight max-[479px]:sr-only">Stormwater Atlas</span>
        </Link>
        <div className="hidden min-w-0 flex-1 md:block">
          <SiteSearch />
        </div>
        <NavLinks items={NAV} />
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <Link href="/search/" aria-label="Search" className="flex h-10 w-10 items-center justify-center rounded-md text-fg-secondary hover:bg-surface-muted md:hidden">
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 4 4" strokeLinecap="round" />
            </svg>
          </Link>
          <MobileMenu items={NAV} />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden
      className={className}
    >
      <rect width="64" height="64" rx="14" fill="#0b1c2c" />
      <path
        d="M32 12c8.837 0 16 6.86 16 16.5C48 40.5 32 52 32 52S16 40.5 16 28.5C16 18.86 23.163 12 32 12Z"
        fill="url(#swa-drop-mark)"
      />
      <path
        d="M22 30c1.5 5 4.8 8.6 10 10"
        stroke="#e8f2f5"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <defs>
        <linearGradient
          id="swa-drop-mark"
          x1="16"
          y1="12"
          x2="48"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#22d3ee" />
          <stop offset="1" stopColor="#0e7490" />
        </linearGradient>
      </defs>
    </svg>
  );
}
