import { Link, useRoute } from 'wouter';
import { ArrowLeft, ArrowUpLeft, Building2, CalendarDays, Lock, Scale, ShieldAlert, Wrench } from 'lucide-react';
import { ConceptNotice, PageFrame } from '@/components/layout';
import { futurePreviews, investmentOpportunity as inv, phases } from '@/lib/demo-data';

const money = (n: number) => new Intl.NumberFormat('ar-JO', { maximumFractionDigits: 0 }).format(n);
const statusText = { now: 'متاح الآن', next: 'معاينة', later: 'مستقبلي', review: 'بعد مراجعة قانونية' } as const;
const previewHref: Record<string, string> = { students: '/roommates', sale: '/buy', hotels: '/vision/hotels', services: '/vision/services', investment: '/vision/investment' };

export function VisionPage() {
  return <PageFrame><div className="results-page page-enter" dir="rtl">
    <div className="results-intro"><span className="eyebrow">خارطة الطريق</span><h1>خمس مراحل، بالترتيب.</h1><p>نبدأ بما يحتاجه الطلاب والعائلات اليوم، ونؤجل كل ما يحتاج أموالاً أو حجوزات حتى يصبح جاهزاً وقانونياً.</p></div>
    <ConceptNotice compact/>
    <ol className="phase-list">{phases.map((p) => <li key={p.key} className={`phase phase-${p.status}`} data-testid={`phase-${p.n}`}>
      <span className="phase-n">{p.n}</span>
      <div><span className="phase-status">{statusText[p.status]}</span><h2>{p.title}</h2><p>{p.summary}</p><ul>{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
        <Link href={previewHref[p.key]} className="text-link" data-testid={`link-phase-${p.key}`}>{p.status === 'now' ? 'جرّب الآن' : 'شاهد المعاينة'} <ArrowUpLeft size={15}/></Link></div>
    </li>)}</ol>
  </div></PageFrame>;
}

export function FuturePreviewPage() {
  const [, params] = useRoute('/vision/:slug');
  const slug = params?.slug;
  if (slug === 'investment') return <InvestmentPreview/>;
  const p = slug === 'hotels' ? futurePreviews.hotels : slug === 'services' ? futurePreviews.services : null;
  if (!p) return <PageFrame><div className="state-panel auth-prompt"><h2>المعاينة غير موجودة</h2><Link href="/vision" className="button button-primary">خارطة الطريق</Link></div></PageFrame>;
  return <PageFrame><div className="detail-page page-enter" dir="rtl">
    <Link href="/vision" className="back-link"><ArrowLeft size={16}/> خارطة الطريق</Link>
    <div className="future-banner"><Lock size={16}/> ميزة مستقبلية غير مفعّلة. لا يمكن الحجز أو الطلب.</div>
    <div className="detail-heading"><div><h1>{p.title}</h1><p>{p.place}</p></div></div>
    <img className="sale-hero is-muted" src={p.image} alt=""/>
    <div className="detail-columns"><div className="detail-main"><section className="detail-block"><span className="eyebrow">ما الذي يتطلبه التشغيل</span><h2>{slug === 'hotels' ? 'الإقامة القصيرة تختلف عن الإيجار' : 'خدمات من مزودين محليين'}</h2>
      {slug === 'hotels' && <p>الإيجار الشهري يعتمد على عقد واستفسار. الإقامة القصيرة تحتاج تقويم توفر لكل ليلة، نظام حجوزات وتأكيد، وسياسات إلغاء واسترداد مختلفة. لهذا هي في المرحلة الثالثة.</p>}
      <ul className="terms-list">{p.details.map((d) => <li key={d}>{d}</li>)}</ul></section></div>
      <aside className="inquiry-card">{slug === 'hotels' ? <CalendarDays size={22}/> : <Wrench size={22}/>}<div className="detail-price"><b className="small-b">{p.price}</b></div>
        <button className="button button-primary inquiry-submit" disabled data-testid="button-future-action"><Lock size={16}/>{slug === 'hotels' ? 'الحجز غير متاح' : 'الطلب غير متاح'}</button></aside></div>
  </div></PageFrame>;
}

function InvestmentPreview() {
  return <PageFrame><div className="detail-page page-enter" dir="rtl">
    <Link href="/vision" className="back-link"><ArrowLeft size={16}/> خارطة الطريق</Link>
    <div className="future-banner warn" data-testid="notice-investment"><ShieldAlert size={18}/> المرحلة الخامسة: تصوّر فقط. لا نستقبل أموالاً، وهذه ليست فرصة استثمارية قانونية أو عرضاً للبيع.</div>
    <div className="detail-heading"><div><span className="eyebrow">استثمار عقاري · مستقبلي</span><h1>{inv.title}</h1><p>{inv.asset.area}</p></div></div>
    <div className="detail-columns"><div className="detail-main">
      <section className="detail-block"><span className="eyebrow">المبلغ المطلوب</span><h2 data-testid="text-required-funding">{money(inv.requiredJod)} د.أ</h2><p>إجمالي التمويل الافتراضي لشراء وتجهيز العقار.</p></section>
      <section className="detail-block"><span className="eyebrow">معلومات العقار</span><h2><Building2 size={18}/> الأصل</h2><dl className="asset-dl">{Object.entries({ 'النوع': inv.asset.type, 'الوحدات': inv.asset.units, 'المساحة': inv.asset.size, 'القرب': inv.asset.distance, 'الحالة': inv.asset.status }).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
      <section className="detail-block"><span className="eyebrow">حصة وحقوق مقترحة افتراضياً</span><h2>{inv.share.unit}</h2><p>قيمة الحصة الافتراضية: {money(inv.share.perShare)} د.أ</p><ul className="terms-list">{inv.share.rights.map((r) => <li key={r}>{r}</li>)}</ul></section>
      <section className="detail-block"><span className="eyebrow">شرط التفعيل</span><h2><Scale size={18}/> مراجعة قانونية ومالية</h2><p>لا يُفعّل هذا القسم إلا بعد مراجعة قانونية ومالية مستقلة، والحصول على الترخيص المطلوب من الجهات الرقابية في الأردن، وهيكلة قانونية للملكية والحقوق.</p></section>
    </div><aside className="inquiry-card"><span className="eyebrow">إجراءات مالية</span>
      <button className="button button-primary inquiry-submit" disabled data-testid="button-invest"><Lock size={16}/> استثمر (معطّل)</button>
      <button className="button button-outline inquiry-submit gap-top" disabled data-testid="button-reserve-share"><Lock size={16}/> احجز حصة (معطّل)</button>
      <p className="muted-note">لا يوجد دفع أو تحويل أو التزام. كل الأرقام توضيحية.</p></aside></div>
  </div></PageFrame>;
}
