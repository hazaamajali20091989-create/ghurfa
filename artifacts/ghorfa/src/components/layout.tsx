import { useState, type ReactNode } from 'react';
import { Show, useClerk } from '@clerk/react';
import { Link, useLocation } from 'wouter';
import { Compass, Heart, Home, Info, KeyRound, Menu, Search, Users, X } from 'lucide-react';

export const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

export function DoorLogo({ size = 36 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 160 160" aria-hidden="true" className="door-logo">
    <rect width="160" height="160" rx="42" fill="#0F2D52"/>
    <path d="M34 76 80 38l46 38v49a8 8 0 0 1-8 8H42a8 8 0 0 1-8-8V76Z" fill="#F8FAFC"/>
    <path d="M58 133V84h44v49Z" fill="#163a66"/>
    <path d="M66 133V90l28-4v47Z" fill="#4A90E2"/>
    <path d="M52 140h56l-8-7H60Z" fill="#D4B890"/>
    <circle cx="88" cy="112" r="2.8" fill="#F8FAFC"/>
  </svg>;
}

export function Brand() {
  return <Link href="/" className="brand" data-testid="link-brand" aria-label="غرفة - الصفحة الرئيسية">
    <DoorLogo/><span className="brand-name">غُرفة<small>GHORFA</small></span>
  </Link>;
}

export function ConceptNotice({ compact = false }: { compact?: boolean }) {
  return <div className={`concept-notice ${compact ? 'is-compact' : ''}`} role="note" data-testid="notice-concept">
    <Info size={16}/>
    <span><b>نموذج تصوّري.</b> البيع والرفقاء والمراحل المستقبلية بيانات تجريبية. لا دفع، لا تحصيل إيجار، لا حجز، ولا استثمار فعلي.</span>
  </div>;
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { signOut } = useClerk();
  return <header className="site-header" dir="rtl">
    <div className="header-inner">
      <Brand/>
      <button className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'} data-testid="button-menu">{menuOpen ? <X size={21}/> : <Menu size={21}/>}</button>
      <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="التنقل الرئيسي" onClick={() => setMenuOpen(false)}>
        <Link href="/listings" data-testid="link-listings">إيجار</Link>
        <Link href="/buy" data-testid="link-buy">شراء</Link>
        <Link href="/roommates" data-testid="link-roommates">رفيق سكن</Link>
        <Link href="/favorites" data-testid="link-favorites">المحفوظات</Link>
        <Link href="/owner" data-testid="link-owner">للمالكين</Link>
        <Link href="/vision" data-testid="link-vision">خارطة الطريق</Link>
      </nav>
      <div className="header-actions">
        <Show when="signed-out"><Link href="/sign-in" className="sign-link" data-testid="link-sign-in">دخول</Link><Link href="/sign-up" className="button button-primary button-small" data-testid="link-sign-up">ابدأ حسابك</Link></Show>
        <Show when="signed-in"><button className="sign-link" onClick={() => signOut({ redirectUrl: basePath || '/' })} data-testid="button-sign-out">تسجيل الخروج</button><Link href="/owner" className="button button-primary button-small" data-testid="link-my-account">حسابي</Link></Show>
      </div>
    </div>
  </header>;
}

function MobileNav() {
  const [loc] = useLocation();
  const items = [
    { href: '/', label: 'الرئيسية', icon: <Home size={19}/>, match: (p: string) => p === '/' },
    { href: '/listings', label: 'بحث', icon: <Search size={19}/>, match: (p: string) => p.startsWith('/listings') || p.startsWith('/buy') },
    { href: '/roommates', label: 'رفقاء', icon: <Users size={19}/>, match: (p: string) => p.startsWith('/roommates') },
    { href: '/favorites', label: 'المفضلة', icon: <Heart size={19}/>, match: (p: string) => p.startsWith('/favorites') },
    { href: '/vision', label: 'القادم', icon: <Compass size={19}/>, match: (p: string) => p.startsWith('/vision') },
  ];
  return <nav className="mobile-nav" dir="rtl" aria-label="تنقل الهاتف">
    {items.map((it) => <Link key={it.href} href={it.href} className={it.match(loc) ? 'is-active' : ''} data-testid={`mobile-nav-${it.href.replace('/', '') || 'home'}`}>{it.icon}<span>{it.label}</span></Link>)}
  </nav>;
}

function Footer() {
  return <footer className="site-footer" dir="rtl">
    <div className="footer-main"><Brand/><p>مكانك يبدأ من هنا. منصة أردنية تصوّرية للسكن ورفقاء السكن.</p><div className="footer-links">
      <Link href="/listings" data-testid="footer-link-search">إيجار</Link><Link href="/buy" data-testid="footer-link-buy">شراء</Link><Link href="/roommates" data-testid="footer-link-roommates">رفقاء</Link><Link href="/owner" data-testid="footer-link-owner">اعرض سكنك</Link><Link href="/vision" data-testid="footer-link-vision">خارطة الطريق</Link>
    </div></div>
    <div className="footer-bottom"><span><KeyRound size={12}/> نموذج تصوّري، لا يستقبل أموالاً.</span><span>من الأردن، وإلك.</span></div>
  </footer>;
}

export function PageFrame({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  return <div className="app-frame" dir="rtl"><Header/><main>{children}</main>{footer && <Footer/>}<MobileNav/></div>;
}

export function VerifyChip({ ok, label, pendingText }: { ok: boolean | null; label: string; pendingText?: string }) {
  return <span className={`verify-chip ${ok === true ? 'ok' : ok === false ? 'no' : 'unknown'}`}>
    <i/>{label}: {ok === true ? 'موثّق' : ok === false ? (pendingText ?? 'غير موثّق') : 'غير متوفر'}
  </span>;
}
