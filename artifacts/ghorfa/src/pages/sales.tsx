import { useMemo, useState } from 'react';
import { Link, useRoute } from 'wouter';
import { ArrowLeft, Bath, BedDouble, Building2, FileText, Lock, MapPin, Search, Square } from 'lucide-react';
import { ConceptNotice, PageFrame, VerifyChip } from '@/components/layout';
import { saleListings, type SaleListing } from '@/lib/demo-data';

const money = (n: number) => new Intl.NumberFormat('ar-JO', { maximumFractionDigits: 0 }).format(n);

export function ModeSwitch({ mode }: { mode: 'rent' | 'sale' }) {
  return <div className="mode-switch" role="tablist" aria-label="نوع المعاملة">
    <Link href="/listings" role="tab" aria-selected={mode === 'rent'} className={mode === 'rent' ? 'is-on' : ''} data-testid="tab-rent">إيجار</Link>
    <Link href="/buy" role="tab" aria-selected={mode === 'sale'} className={mode === 'sale' ? 'is-on' : ''} data-testid="tab-sale">شراء</Link>
  </div>;
}

function SaleCard({ s }: { s: SaleListing }) {
  return <article className="listing-card" data-testid={`card-sale-${s.id}`}>
    <Link href={`/buy/${s.id}`} className="listing-photo"><img src={s.image} alt={s.title}/><span className="type-pill">للبيع · {s.propertyType}</span><span className="sample-pill">بيانات تجريبية</span></Link>
    <div className="listing-copy">
      <div className="listing-place"><MapPin size={14}/>{s.area}، {s.city}</div>
      <Link href={`/buy/${s.id}`} className="listing-title">{s.title}</Link>
      <div className="listing-meta"><span><BedDouble size={15}/>{s.bedrooms} غرف</span><span><Bath size={15}/>{s.bathrooms} حمام</span><span><Square size={14}/>{s.sizeSqm} م²</span></div>
      <div className="listing-price"><b><span>{money(s.totalPriceJod)}</span> د.أ</b><small>السعر الإجمالي</small></div>
      <p className="card-term"><FileText size={13}/>{s.terms[0]}</p>
      <div className="verify-row"><VerifyChip ok={s.ownerVerified} label="المالك"/><VerifyChip ok={s.propertyVerified} label="العقار"/></div>
    </div>
  </article>;
}

export function SalesPage() {
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [max, setMax] = useState('');
  const results = useMemo(() => saleListings.filter((s) =>
    (!q || `${s.title} ${s.area} ${s.propertyType}`.includes(q.trim())) && (!city || s.city === city) && (!max || s.totalPriceJod <= Number(max))
  ), [q, city, max]);
  return <PageFrame><div className="results-page page-enter" dir="rtl">
    <ModeSwitch mode="sale"/>
    <div className="results-intro"><span className="eyebrow">عقارات للبيع · معاينة</span><h1>بيت تملكه.</h1><p>أسعار إجمالية وشروط واضحة. التفاوض والمعاملة تتم خارج المنصة.</p></div>
    <ConceptNotice compact/>
    <form className="search-panel search-compact" onSubmit={(e) => e.preventDefault()} data-testid="form-sale-search">
      <label className="search-field"><span>كلمة أو منطقة</span><div><Search size={18}/><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثلاً: خلدا" data-testid="input-sale-query"/></div></label>
      <label className="search-field"><span>المدينة</span><div><MapPin size={18}/><select value={city} onChange={(e) => setCity(e.target.value)} data-testid="select-sale-city"><option value="">كل المدن</option><option value="عمّان">عمّان</option><option value="إربد">إربد</option><option value="الزرقاء">الزرقاء</option></select></div></label>
      <label className="search-field"><span>أعلى سعر إجمالي</span><div><Building2 size={17}/><input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ''))} placeholder="د.أ" data-testid="input-sale-max"/></div></label>
      <button type="button" className="button button-outline search-submit" onClick={() => { setQ(''); setCity(''); setMax(''); }} data-testid="button-sale-clear">مسح</button>
    </form>
    <p className="result-count">{results.length} عقار للبيع</p>
    {results.length ? <div className="listing-grid">{results.map((s) => <SaleCard key={s.id} s={s}/>)}</div>
      : <div className="state-panel"><span className="state-icon"><Building2 size={24}/></span><h3>لا يوجد عقار بهذه الشروط</h3><p>وسّع الميزانية أو غيّر المدينة.</p></div>}
  </div></PageFrame>;
}

export function SaleDetailPage() {
  const [, params] = useRoute('/buy/:saleId');
  const s = saleListings.find((x) => x.id === params?.saleId);
  if (!s) return <PageFrame><div className="state-panel auth-prompt"><h2>العقار غير موجود</h2><Link href="/buy" className="button button-primary">رجوع لعقارات البيع</Link></div></PageFrame>;
  return <PageFrame><div className="detail-page page-enter" dir="rtl">
    <Link href="/buy" className="back-link"><ArrowLeft size={16}/> عقارات البيع</Link>
    <ConceptNotice compact/>
    <div className="detail-heading"><div><div className="detail-badges"><span className="type-pill static-pill">للبيع · {s.propertyType}</span><span className="sample-pill sample-pill-static">بيانات تجريبية</span></div><h1>{s.title}</h1><p><MapPin size={16}/>{s.area}، {s.city}</p></div></div>
    <img className="sale-hero" src={s.image} alt={s.title}/>
    <div className="detail-columns"><div className="detail-main">
      <div className="detail-facts">{[`${s.bedrooms} غرف نوم`, `${s.bathrooms} حمام`, `${s.sizeSqm} م²`, s.floor, `سنة البناء ${s.year}`].map((t) => <div className="fact" key={t}><span>{t}</span></div>)}</div>
      <section className="detail-block"><span className="eyebrow">عن العقار</span><h2>وصف مختصر</h2><p>{s.description}</p></section>
      <section className="detail-block"><span className="eyebrow">شروط البيع</span><h2>قبل ما تقرر</h2><ul className="terms-list" data-testid="list-sale-terms">{s.terms.map((t) => <li key={t}>{t}</li>)}</ul></section>
      <section className="detail-block"><span className="eyebrow">حالة التحقق</span><h2>المالك والعقار منفصلان</h2><div className="verify-row"><VerifyChip ok={s.ownerVerified} label="هوية المالك"/><VerifyChip ok={s.propertyVerified} label="أوراق العقار"/></div><p className="muted-note">التحقق من العقار لا يعني التحقق من المالك، والعكس. لا نطلب صور هوية أو فيديو بشكل افتراضي.</p></section>
    </div><aside className="inquiry-card"><span className="eyebrow">السعر الإجمالي</span><div className="detail-price"><b>{money(s.totalPriceJod)} <small>د.أ</small></b><span>مرة واحدة</span></div><div className="inquiry-rule"/>
      <button className="button button-primary inquiry-submit" disabled data-testid="button-sale-contact"><Lock size={16}/> التواصل مع البائع قريباً</button>
      <p className="muted-note">هذه معاينة. لا يتم الشراء أو الدفع أو حجز العقار عبر غرفة.</p>
    </aside></div>
  </div></PageFrame>;
}
