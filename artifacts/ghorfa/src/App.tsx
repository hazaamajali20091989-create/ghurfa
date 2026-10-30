import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, Show, useAuth, useClerk, useUser } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Link, Route, Router as WouterRouter, Switch, useLocation, useRoute, useSearch } from 'wouter';
import { basePath, Brand, ConceptNotice, PageFrame, VerifyChip } from '@/components/layout';
import { ModeSwitch, SalesPage, SaleDetailPage } from '@/pages/sales';
import { RoommatesPage } from '@/pages/roommates';
import { FuturePreviewPage, VisionPage } from '@/pages/vision';
import {
  ArrowLeft, ArrowUpLeft, Bath, BedDouble, Bookmark, Check, ChevronDown, CircleHelp, DoorOpen,
  Heart, Home, House, KeyRound, MapPin, MessageCircle, Plus, Search, ShieldCheck, SlidersHorizontal, Sofa,
  Square, Star, Users, X
} from 'lucide-react';
import {
  getGetListingQueryKey, getGetMyFavoritesQueryKey, getGetMyInquiriesQueryKey, getGetMyListingsQueryKey, getGetOwnerDashboardQueryKey, getListListingsQueryKey,
  useCreateInquiry, useCreateListing, useDeleteListing, useGetListing, useGetMyFavorites, useGetMyListings,
  useGetMyInquiries, useGetOwnerDashboard, useListListings, useRemoveFavorite, useRequestUploadUrl, useSaveFavorite, useUpdateListing
} from '@workspace/api-client-react';
import type { Listing, ListingInput, ListListingsParams } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import './index.css';

const queryClient = new QueryClient();
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

function stripBase(path: string) {
  return basePath && path.startsWith(basePath) ? path.slice(basePath.length) || '/' : path;
}

const words: Record<string, string> = {
  room: 'غرفة', shared_room: 'غرفة مشتركة', apartment: 'شقة', shared_apartment: 'شقة مشتركة', student_housing: 'سكن طلابي',
};
const pricePeriod: Record<string, string> = { month: 'شهرياً', week: 'أسبوعياً', day: 'يومياً' };
const money = (amount: number) => new Intl.NumberFormat('ar-JO', { maximumFractionDigits: 0 }).format(amount);
const imageSrc = (path: string) => path.startsWith('/objects/') ? `/api/storage${path}` : path;

function SkeletonGrid() {
  return <div className="listing-grid" aria-label="جاري تحميل السكن" data-testid="loading-listings">{[0, 1, 2].map((i) => <div className="skeleton-card" key={i}><div className="skeleton-image"/><div className="skeleton-line wide"/><div className="skeleton-line"/></div>)}</div>;
}

function QueryState({ loading, error, retry, empty, children }: { loading: boolean; error: boolean; retry: () => void; empty?: boolean; children: ReactNode }) {
  if (loading) return <SkeletonGrid/>;
  if (error) return <div className="state-panel" data-testid="status-error"><span className="state-icon"><CircleHelp size={24}/></span><h3>صار في مشكلة بتحميل النتائج</h3><p>جرّب مرة ثانية، وإذا ضلّت المشكلة إحنا هون.</p><button onClick={retry} className="button button-outline" data-testid="button-retry">إعادة المحاولة</button></div>;
  if (empty) return <div className="state-panel" data-testid="status-empty"><span className="state-icon"><Home size={24}/></span><h3>لسّه ما لقينا مكان مناسب</h3><p>غيّر خيارات البحث، يمكن نلاقي مطرحك.</p></div>;
  return <>{children}</>;
}

function ListingCard({ listing, saved = false, onFavorite }: { listing: Listing; saved?: boolean; onFavorite?: (listing: Listing, saved: boolean) => void }) {
  const cover = listing.images?.[0];
  return <article className="listing-card" data-testid={`card-listing-${listing.id}`}>
    <Link href={`/listings/${listing.id}`} className="listing-photo" data-testid={`link-listing-${listing.id}`}>
      {cover ? <img src={imageSrc(cover)} alt={listing.title} data-testid={`img-listing-${listing.id}`}/> : <div className="photo-placeholder"><House size={34}/><span>صورة السكن</span></div>}
      <span className="type-pill">{words[listing.type] || listing.type}</span>
      {listing.isSample && <span className="sample-pill" data-testid={`badge-sample-${listing.id}`}>مثال توضيحي</span>}
    </Link>
    {onFavorite && <><Show when="signed-in"><button aria-label={saved ? 'إزالة من المحفوظات' : 'حفظ السكن'} className={`favorite-button ${saved ? 'saved' : ''}`} onClick={() => onFavorite(listing, saved)} data-testid={`button-favorite-${listing.id}`}><Heart size={18} fill={saved ? 'currentColor' : 'none'}/></button></Show><Show when="signed-out"><Link href="/sign-in" aria-label="سجّل دخولك لحفظ السكن" className="favorite-button" data-testid={`button-favorite-auth-${listing.id}`}><Heart size={18}/></Link></Show></>}
    <div className="listing-copy">
      <div className="listing-place"><MapPin size={14}/><span data-testid={`text-location-${listing.id}`}>{listing.area}، {listing.city}</span></div>
      <Link href={`/listings/${listing.id}`} className="listing-title" data-testid={`text-title-${listing.id}`}>{listing.title}</Link>
      <div className="listing-meta"><span><BedDouble size={15}/>{listing.bedrooms} غرف</span><span><Bath size={15}/>{listing.bathrooms} حمام</span>{listing.sizeSqm ? <span><Square size={14}/>{listing.sizeSqm} م²</span> : null}</div>
      <div className="listing-price"><b><span>{money(listing.priceJod)}</span> د.أ</b><small>إيجار {pricePeriod[listing.pricePeriod]}</small></div>
      <p className="card-term"><KeyRound size={13}/>للإيجار · {pricePeriod[listing.pricePeriod]} · {listing.furnished ? 'مفروش' : 'غير مفروش'} · حتى {listing.accommodates} أشخاص</p>
      <div className="verify-row"><VerifyChip ok={listing.verified} label="العقار"/><VerifyChip ok={null} label="المالك"/></div>
    </div>
  </article>;
}

function ListingResults({ params, title = 'أماكن ممكن تعجبك' }: { params?: ListListingsParams; title?: string }) {
  const queryParams = useMemo(() => params ?? {}, [params]);
  const result = useListListings(queryParams);
  const { isSignedIn } = useAuth();
  const savedQuery = useGetMyFavorites({ query: { enabled: !!isSignedIn, queryKey: getGetMyFavoritesQueryKey() } });
  const savedIds = useMemo(() => new Set((savedQuery.data ?? []).map((l) => l.id)), [savedQuery.data]);
  const save = useSaveFavorite();
  const remove = useRemoveFavorite();
  const qc = useQueryClient();
  const favorite = (listing: Listing, saved: boolean) => {
    const mutation = saved ? remove : save;
    mutation.mutate({ listingId: listing.id }, { onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: getGetMyFavoritesQueryKey() });
    }});
  };
  return <section className="content-section" dir="rtl">
    <div className="section-heading"><div><span className="eyebrow">مساحات بتشبهك</span><h2>{title}</h2></div><Link href="/listings" className="text-link" data-testid="link-all-listings">شوف كل الأماكن <ArrowUpLeft size={16}/></Link></div>
    <QueryState loading={result.isLoading} error={result.isError} retry={() => result.refetch()} empty={!result.isLoading && !result.isError && (!result.data || result.data.length === 0)}>
      <div className="listing-grid">{(result.data ?? []).map((listing) => <ListingCard key={listing.id} listing={listing} saved={savedIds.has(listing.id)} onFavorite={favorite}/>)}</div>
    </QueryState>
  </section>;
}

function SearchForm({ compact = false }: { compact?: boolean }) {
  const [, setLocation] = useLocation();
  const initial = new URLSearchParams(useSearch());
  const [q, setQ] = useState(initial.get('q') ?? '');
  const [city, setCity] = useState(initial.get('city') ?? '');
  const [type, setType] = useState(initial.get('type') ?? '');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const search = new URLSearchParams();
    if (q.trim()) search.set('q', q.trim());
    if (city) search.set('city', city);
    if (type) search.set('type', type);
    setLocation(`/listings${search.size ? `?${search.toString()}` : ''}`);
  };
  return <form className={`search-panel ${compact ? 'search-compact' : ''}`} onSubmit={submit} dir="rtl" data-testid="form-search">
    <label className="search-field"><span>كلمة أو منطقة</span><div><Search size={18}/><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="مثلاً: قريب من الجامعة" data-testid="input-search-query"/></div></label>
    <label className="search-field"><span>وين؟</span><div><MapPin size={18}/><select value={city} onChange={(e) => setCity(e.target.value)} data-testid="select-city"><option value="">كل المدن</option><option value="عمّان">عمّان</option><option value="إربد">إربد</option><option value="الزرقاء">الزرقاء</option><option value="السلط">السلط</option></select><ChevronDown size={15}/></div></label>
    <label className="search-field"><span>نوع السكن</span><div><House size={17}/><select value={type} onChange={(e) => setType(e.target.value)} data-testid="select-type"><option value="">كل الأنواع</option>{Object.entries(words).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select><ChevronDown size={15}/></div></label>
    <button className="button button-primary search-submit" type="submit" data-testid="button-search"><Search size={17}/> دورلي</button>
  </form>;
}

function HomePage() {
  const [mode, setMode] = useState<'rent' | 'sale'>('rent');
  const [, setLocation] = useLocation();
  return <PageFrame>
    <section className="hero hero-photo" dir="rtl" style={{ backgroundImage: `linear-gradient(180deg, rgba(15,45,82,.55), rgba(15,45,82,.92)), url(${basePath}/amman-dusk.jpg)` }}>
      <div className="hero-copy page-enter">
        <div className="hero-kicker"><span className="kicker-dot"/> سكن طلاب، عائلات، ورفقاء سكن في الأردن</div>
        <h1>مكانك<br/><em>يبدأ من هنا.</em></h1>
        <p>اختر البداية: تستأجر، تشتري، أو تلاقي رفيق سكن قريب من جامعتك.</p>
        <div className="start-choice" role="group" aria-label="ابدأ بالإيجار أو الشراء">
          <button className={mode === 'rent' ? 'is-on' : ''} onClick={() => setMode('rent')} data-testid="button-start-rent"><KeyRound size={18}/><b>بدي أستأجر</b><small>إيجار شهري أو أسبوعي</small></button>
          <button className={mode === 'sale' ? 'is-on' : ''} onClick={() => setMode('sale')} data-testid="button-start-sale"><House size={18}/><b>بدي أشتري</b><small>سعر إجمالي · معاينة</small></button>
        </div>
        {mode === 'sale' && <button className="button button-light hero-go" onClick={() => setLocation('/buy')} data-testid="button-go-sale">تصفح عقارات البيع <ArrowUpLeft size={16}/></button>}
      </div>
    </section>
    {mode === 'rent' && <div className="search-wrap"><SearchForm/></div>}
    <div className="concept-wrap"><ConceptNotice/></div>
    <section className="quick-tiles" dir="rtl">
      <Link href="/listings?type=student_housing" className="tile" data-testid="tile-student"><DoorOpen/><b>سكن الطلاب</b><span>قريب من الجامعة</span></Link>
      <Link href="/roommates" className="tile tile-accent" data-testid="tile-roommates"><Users/><b>رفيق سكن</b><span>موافقة متبادلة قبل المحادثة</span></Link>
      <Link href="/buy" className="tile" data-testid="tile-buy"><House/><b>للبيع</b><span>سعر إجمالي وشروط</span></Link>
      <Link href="/vision" className="tile" data-testid="tile-vision"><Star/><b>القادم</b><span>فنادق، خدمات، استثمار</span></Link>
    </section>
    <ListingResults title="أماكن للإيجار، جاهزة إلك" />
    <section className="local-note" dir="rtl"><div className="note-mark"><ShieldCheck size={25}/></div><div><span className="eyebrow">ثقة بدون تعقيد</span><h2>المالك شي، والعقار شي.</h2></div><p>نعرض حالة تحقق المالك وحالة العقار كل وحدة لحالها. ما بنطلب صورة هوية أو فيديو كشرط لاستخدام غرفة.</p><Link href="/roommates" className="button button-outline" data-testid="link-explore">جرّب مطابقة الرفقاء <ArrowUpLeft size={16}/></Link></section>
    <section className="how-section" dir="rtl"><div className="how-head"><span className="eyebrow">خارطة الطريق</span><h2>خمس مراحل، بدون استعجال.</h2></div><div className="how-steps five">
      {['سكن الطلاب والإيجار والرفقاء', 'البيع', 'الفنادق والإقامات القصيرة', 'خدمات السكن', 'الاستثمار بعد المراجعة القانونية'].map((t, i) => <Link href="/vision" className="how-step" key={t} data-testid={`home-phase-${i + 1}`}><span className="step-num">{i + 1}</span><h3>{t}</h3><p>{i === 0 ? 'متاح الآن' : i === 1 ? 'معاينة تجريبية' : 'غير مفعّل بعد'}</p></Link>)}
    </div></section>
    <section className="owner-callout" dir="rtl"><div className="owner-ornament"><House size={60}/></div><div><span className="eyebrow">عندك مكان فاضي؟</span><h2>خلّيه بيت حدا.</h2><p>اعرض سكنك للإيجار ووصل لطلاب وعائلات عم تدور على مكان.</p></div><Link href="/owner" className="button button-light" data-testid="link-owner-cta">اعرض سكنك <ArrowUpLeft size={16}/></Link></section>
  </PageFrame>;
}

function ListingSearchPage() {
  const search = useSearch();
  const params = useMemo(() => {
    const sp = new URLSearchParams(search);
    return {
      q: sp.get('q') || undefined, city: sp.get('city') || undefined, type: (sp.get('type') || undefined) as ListListingsParams['type'],
      area: sp.get('area') || undefined, maxPrice: sp.get('maxPrice') ? Number(sp.get('maxPrice')) : undefined,
      furnished: sp.get('furnished') === 'true' ? true : sp.get('furnished') === 'false' ? false : undefined,
      sort: (sp.get('sort') || 'recommended') as ListListingsParams['sort'],
    };
  }, [search]);
  const [maxPrice, setMaxPrice] = useState(params.maxPrice ? String(params.maxPrice) : '');
  const [furnished, setFurnished] = useState(params.furnished === true ? 'yes' : params.furnished === false ? 'no' : '');
  const [, setLocation] = useLocation();
  const apply = (e: FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(search);
    maxPrice ? next.set('maxPrice', maxPrice) : next.delete('maxPrice');
    furnished ? next.set('furnished', furnished === 'yes' ? 'true' : 'false') : next.delete('furnished');
    setLocation(`/listings?${next.toString()}`);
  };
  const clear = () => { setMaxPrice(''); setFurnished(''); setLocation('/listings'); };
  return <PageFrame><div className="results-page page-enter" dir="rtl"><ModeSwitch mode="rent"/><div className="results-intro"><span className="eyebrow">للإيجار · بيانات حقيقية من المالكين</span><h1>خلّينا نلاقي مطرحك.</h1><p>أسعار إيجار دورية مع شروط واضحة لكل إعلان.</p></div>
    <SearchForm compact/>
    <div className="results-layout"><aside className="filter-panel"><div className="filter-title"><SlidersHorizontal size={17}/><b>فلتر النتائج</b></div><form onSubmit={apply} key={search}>
      <label className="form-label">أعلى إيجار <div className="input-affix"><input inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="مثلاً ٢٥٠" data-testid="input-max-price"/><span>د.أ</span></div></label>
      <label className="form-label">مفروش؟<select value={furnished} onChange={(e) => setFurnished(e.target.value)} data-testid="select-furnished"><option value="">الكل</option><option value="yes">مفروش</option><option value="no">غير مفروش</option></select></label>
      <label className="form-label">ترتيب حسب<select value={params.sort} onChange={(e) => { const s = new URLSearchParams(search); e.target.value ? s.set('sort', e.target.value) : s.delete('sort'); setLocation(`/listings?${s.toString()}`); }} data-testid="select-sort"><option value="recommended">الأقرب لطلبك</option><option value="price_asc">السعر: الأقل أولاً</option><option value="price_desc">السعر: الأعلى أولاً</option></select></label>
      <button type="submit" className="button button-primary filter-apply" data-testid="button-apply-filters">طبّق الفلاتر</button><button type="button" onClick={clear} className="filter-clear" data-testid="button-clear-filters">مسح الفلاتر</button>
    </form></aside><div className="results-content"><ListingResults params={params} title="نتائج البحث"/></div></div>
  </div></PageFrame>;
}

function FavoriteButton({ listingId }: { listingId: string }) {
  const { isSignedIn } = useAuth();
  const favorites = useGetMyFavorites({ query: { enabled: !!isSignedIn, queryKey: getGetMyFavoritesQueryKey() } });
  const save = useSaveFavorite();
  const remove = useRemoveFavorite();
  const qc = useQueryClient();
  const saved = (favorites.data ?? []).some((l) => l.id === listingId);
  const busy = save.isPending || remove.isPending;
  const toggle = () => (saved ? remove.mutate({ listingId }, { onSuccess: () => qc.invalidateQueries({ queryKey: getGetMyFavoritesQueryKey() }) }) : save.mutate({ listingId }, { onSuccess: () => qc.invalidateQueries({ queryKey: getGetMyFavoritesQueryKey() }) }));
  return <>{isSignedIn ? <button className={`button button-outline detail-save ${saved ? 'is-saved' : ''}`} onClick={toggle} disabled={busy} data-testid="button-save-listing"><Heart size={17} fill={saved ? 'currentColor' : 'none'}/>{saved ? 'محفوظ عندك' : 'احفظ المكان'}</button> : <Link href="/sign-in" className="button button-outline detail-save" data-testid="button-save-listing"><Heart size={17}/>احفظ المكان</Link>}</>;
}

function ListingDetailPage() {
  const [, params] = useRoute('/listings/:listingId');
  const id = params?.listingId || '';
  const listingQuery = useGetListing(id);
  const listing = listingQuery.data;
  const { user } = useUser();
  const [message, setMessage] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [sent, setSent] = useState(false);
  const emailEdited = useRef(false);
  const inquiry = useCreateInquiry();
  const primaryEmail = user?.primaryEmailAddress?.emailAddress ?? '';
  useEffect(() => {
    if (primaryEmail && !emailEdited.current) setContactEmail(primaryEmail);
  }, [primaryEmail]);
  const submit = (e: FormEvent) => { e.preventDefault(); if (!listing || listing.isSample) return; inquiry.mutate({ listingId: listing.id, data: { message, contactEmail } }, { onSuccess: () => { setSent(true); setMessage(''); } }); };
  if (listingQuery.isLoading) return <PageFrame><div className="detail-loading"><div className="skeleton-image"/><div className="skeleton-line wide"/></div></PageFrame>;
  if (listingQuery.isError || !listing) return <PageFrame><div className="state-panel" data-testid="status-listing-error"><h2>ما قدرنا نفتح تفاصيل المكان</h2><p>يمكن الإعلان ما عاد متاح. ارجع للبحث وجرب مكان ثاني.</p><Link className="button button-primary" href="/listings" data-testid="link-back-search">رجوع للبحث</Link></div></PageFrame>;
  return <PageFrame><div className="detail-page page-enter" dir="rtl">
    <Link href="/listings" className="back-link" data-testid="link-back-listings"><ArrowLeft size={16}/> كل الأماكن</Link>
    <div className="detail-heading"><div><div className="detail-badges"><span className="type-pill static-pill">{words[listing.type] || listing.type}</span>{listing.isSample && <span className="sample-pill sample-pill-static" data-testid={`badge-sample-detail-${listing.id}`}>مثال توضيحي</span>}</div><h1 data-testid="text-listing-title">{listing.title}</h1><p><MapPin size={16}/>{listing.area}، {listing.city}{listing.address ? ` · ${listing.address}` : ''}</p></div><FavoriteButton listingId={listing.id}/></div>
    <div className="detail-gallery">{listing.images?.length ? listing.images.slice(0, 4).map((img, i) => <img key={`${img}-${i}`} className={`gallery-img gallery-${i}`} src={imageSrc(img)} alt={`${listing.title} — صورة ${i + 1}`} data-testid={`img-detail-${i}`}/>) : <div className="photo-placeholder detail-placeholder"><House size={46}/><span>صور المكان بتظهر هون</span></div>}</div>
    <div className="detail-columns"><div className="detail-main">
      <div className="detail-facts">{[
        { icon: <BedDouble size={19}/>, text: `${listing.bedrooms} غرف نوم` },
        { icon: <Bath size={19}/>, text: `${listing.bathrooms} حمام` },
        { icon: <Users size={19}/>, text: `يتسع لـ ${listing.accommodates}` },
        { icon: <Sofa size={19}/>, text: listing.furnished ? 'مفروش' : 'غير مفروش' },
      ].map((fact, i) => <div className="fact" key={i}>{fact.icon}<span>{fact.text}</span></div>)}</div>
      <section className="detail-block"><span className="eyebrow">عن المكان</span><h2>مساحة تقدر تسميها بيت</h2><p data-testid="text-description">{listing.description}</p></section>
      {listing.amenities?.length > 0 && <section className="detail-block"><span className="eyebrow">تفاصيل بتفرق</span><h2>المرافق</h2><div className="amenity-list">{listing.amenities.map((item, i) => <span key={item} data-testid={`text-amenity-${i}`}><Check size={15}/>{item}</span>)}</div></section>}
      <section className="detail-block owner-card"><div className="owner-avatar">{listing.ownerName?.slice(0, 1) || 'غ'}</div><div><span className="eyebrow">مضيفك</span><h3>{listing.ownerName}</h3><div className="rating"><Star size={14} fill="currentColor"/>{listing.rating?.toFixed(1)} <span>({listing.reviewCount} تقييم)</span></div></div></section>
      <section className="detail-block"><span className="eyebrow">شروط الإيجار</span><h2>قبل ما تتفق</h2><ul className="terms-list" data-testid="list-rent-terms"><li>الإيجار {money(listing.priceJod)} د.أ {pricePeriod[listing.pricePeriod]}</li><li>{listing.furnished ? 'مفروش' : 'غير مفروش'}، يتسع حتى {listing.accommodates} أشخاص</li><li>{listing.available ? 'متاح حالياً' : 'غير متاح حالياً'}</li><li>مدة العقد والتأمين يُتفق عليهما مباشرة مع المالك</li><li>لا يتم دفع أو تحصيل الإيجار عبر غرفة</li></ul></section>
      <section className="detail-block"><span className="eyebrow">حالة التحقق</span><h2>المالك والعقار منفصلان</h2><div className="verify-row"><VerifyChip ok={listing.verified} label="العقار"/><VerifyChip ok={null} label="هوية المالك"/></div><p className="muted-note">توثيق العقار لا يعني توثيق هوية المالك. حالة المالك غير متوفرة في البيانات الحالية، ولا نطلب صور هوية أو فيديو بشكل افتراضي.</p></section>
    </div><aside className="inquiry-card"><span className="eyebrow">مناسب إلك؟</span><div className="detail-price"><b>{money(listing.priceJod)} <small>د.أ</small></b><span>إيجار {pricePeriod[listing.pricePeriod]}</span></div><div className="inquiry-rule"/>
      {listing.isSample ? <div className="sample-inquiry-note" data-testid={`status-sample-inquiry-${listing.id}`}><span className="state-icon"><CircleHelp size={20}/></span><b>هذا مثال توضيحي، مش عرض حقيقي.</b><p>ما بتقدر تبعث استفسار عن هالإعلان.</p></div>
        : sent ? <div className="sent-note" data-testid="status-inquiry-sent"><span><Check size={18}/></span><b>وصلت رسالتك!</b><p>المالك رح يتواصل معك قريب.</p></div>
        : <><Show when="signed-in"><form onSubmit={submit}>
          <label className="form-label">بريدك الإلكتروني<input type="email" value={contactEmail} onChange={(e) => { emailEdited.current = true; setContactEmail(e.target.value); }} required placeholder="name@example.com" data-testid="input-inquiry-email"/></label>
          <p className="email-sharing-note" data-testid="text-inquiry-email-sharing">رح نشارك بريدك الإلكتروني مع مالك السكن عشان يقدر يرد عليك.</p>
          <label className="form-label">ابعث للمالك رسالة<textarea value={message} onChange={(e) => setMessage(e.target.value)} minLength={10} maxLength={2000} required placeholder="مرحبا، حاب أسأل عن المكان..." data-testid="input-inquiry-message"/></label>
          {inquiry.isError && <p className="inline-error" data-testid="status-inquiry-error">ما زبط إرسال الرسالة. جرّب مرة ثانية.</p>}
          <button className="button button-primary inquiry-submit" disabled={inquiry.isPending} data-testid="button-send-inquiry"><MessageCircle size={17}/>{inquiry.isPending ? 'بنرسل...' : 'ابعث استفسارك'}</button><small className="privacy-note"><ShieldCheck size={13}/> تواصلك مباشر وآمن</small>
        </form></Show><Show when="signed-out"><div className="inquiry-signin"><p>سجّل دخولك عشان تبعث استفسارك للمالك.</p><Link href="/sign-in" className="button button-primary inquiry-submit" data-testid="link-inquiry-sign-in">تسجيل الدخول</Link></div></Show></>}
    </aside></div>
  </div></PageFrame>;
}

function FavoritesPage() {
  const { isSignedIn } = useAuth();
  const query = useGetMyFavorites({ query: { enabled: !!isSignedIn, queryKey: getGetMyFavoritesQueryKey() } });
  const remove = useRemoveFavorite();
  const qc = useQueryClient();
  const removeOne = (l: Listing) => remove.mutate({ listingId: l.id }, { onSuccess: () => qc.invalidateQueries({ queryKey: getGetMyFavoritesQueryKey() }) });
  return <PageFrame><div className="section-page page-enter" dir="rtl"><div className="results-intro"><span className="eyebrow">أشياء عجبتك</span><h1>محفوظاتك.</h1><p>خلي الأماكن اللي بتفكر فيها قريبة منك.</p></div>
    <Show when="signed-out"><div className="state-panel auth-prompt"><span className="state-icon"><Bookmark size={24}/></span><h3>سجّل دخولك عشان تشوف محفوظاتك</h3><p>الأماكن اللي بتحفظها بتضل معك وين ما كنت.</p><Link href="/sign-in" className="button button-primary" data-testid="link-favorites-sign-in">تسجيل الدخول</Link></div></Show>
    <Show when="signed-in"><QueryState loading={query.isLoading} error={query.isError} retry={() => query.refetch()} empty={!query.isLoading && !query.isError && !(query.data?.length)}><div className="listing-grid">{(query.data ?? []).map((l) => <ListingCard key={l.id} listing={l} saved onFavorite={() => removeOne(l)}/>)}</div></QueryState></Show>
  </div></PageFrame>;
}

function SignInGate() {
  return <div className="state-panel auth-prompt" data-testid="status-auth-required"><span className="state-icon"><KeyRound size={24}/></span><h2>خلّينا نعرفك على غرفة</h2><p>سجّل دخولك عشان تدير سكنك ورسائلك.</p><Link href="/sign-in" className="button button-primary" data-testid="link-auth-sign-in">تسجيل الدخول</Link><Link href="/sign-up" className="text-link" data-testid="link-auth-sign-up">لسّه جديد؟ اعمل حساب</Link></div>;
}

function OwnerDashboardPage() {
  const { isSignedIn } = useAuth();
  const dash = useGetOwnerDashboard();
  const listings = useGetMyListings();
  const inquiries = useGetMyInquiries({ query: { enabled: !!isSignedIn, queryKey: getGetMyInquiriesQueryKey() } });
  const remove = useDeleteListing();
  const update = useUpdateListing();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const statItems = [
    { label: 'إعلانات نشطة', value: dash.data?.activeListings, icon: <House size={20}/> },
    { label: 'مشاهدات', value: dash.data?.totalViews, icon: <Search size={20}/> },
    { label: 'استفسارات', value: dash.data?.inquiries, icon: <MessageCircle size={20}/> },
  ];
  const refresh = async (listingId?: string) => { await Promise.all([
    qc.invalidateQueries({ queryKey: getGetMyListingsQueryKey() }),
    qc.invalidateQueries({ queryKey: getGetOwnerDashboardQueryKey() }),
    qc.invalidateQueries({ queryKey: getListListingsQueryKey() }),
    ...(listingId ? [qc.invalidateQueries({ queryKey: getGetListingQueryKey(listingId) })] : []),
  ]); };
  const beginEdit = (l: Listing) => { setEditing(l.id); setEditTitle(l.title); setEditDesc(l.description); setEditPrice(String(l.priceJod)); };
  const saveEdit = (e: FormEvent) => { e.preventDefault(); if (!editing) return; update.mutate({ listingId: editing, data: { title: editTitle, description: editDesc, priceJod: Number(editPrice) } }, { onSuccess: async () => { setEditing(null); await refresh(editing); } }); };
  const toggleAvailability = (l: Listing) => update.mutate({ listingId: l.id, data: { available: !l.available } }, { onSuccess: () => refresh(l.id) });
  const deleteOne = (l: Listing) => { if (window.confirm(`متأكد بدك تحذف «${l.title}»؟`)) remove.mutate({ listingId: l.id }, { onSuccess: () => refresh(l.id) }); };
  return <PageFrame><Show when="signed-out"><SignInGate/></Show><Show when="signed-in"><div className="owner-page page-enter" dir="rtl">
    <div className="owner-welcome"><div><span className="eyebrow">مساحتك في غرفة</span><h1>أهلاً في مطرحك.</h1><p>من هون بتتابع الأماكن اللي بتعرضها.</p></div><Link href="/owner/listings/new" className="button button-primary" data-testid="link-create-listing"><Plus size={18}/> أضف سكن</Link></div>
    <div className="stats-row">{statItems.map((item, i) => <div className="stat-card" key={i} data-testid={`stat-owner-${i}`}><span className="stat-icon">{item.icon}</span><span>{item.label}</span>{dash.isLoading ? <div className="skeleton-line"/> : dash.isError ? <b>—</b> : <strong>{money(Number(item.value ?? 0))}</strong>}</div>)}</div>
    {dash.isError && <p className="inline-error" data-testid="status-dashboard-error">ما قدرنا نحمّل ملخص الحساب. حاول تحديث الصفحة.</p>}
    {(remove.isError || update.isError) && <p className="inline-error" data-testid="status-owner-action-error">ما قدرنا نحفظ التغيير. تأكد من الاتصال وجرب مرة ثانية.</p>}
    <section className="owner-listings"><div className="section-heading"><div><span className="eyebrow">إعلاناتك</span><h2>أماكنك المعروضة</h2></div></div>
      {listings.isLoading ? <SkeletonGrid/> : listings.isError ? <div className="state-panel" data-testid="status-owner-listings-error"><h3>ما قدرنا نحمّل إعلاناتك</h3><button className="button button-outline" onClick={() => listings.refetch()} data-testid="button-retry-owner">إعادة المحاولة</button></div> : !listings.data?.length ? <div className="state-panel" data-testid="status-owner-empty"><span className="state-icon"><House size={22}/></span><h3>لسّه ما عرضت أي مكان</h3><p>أضف أول سكن وخلي الناس تلاقي مطرحها.</p><Link href="/owner/listings/new" className="button button-primary" data-testid="link-first-listing">أضف أول إعلان</Link></div> :
        <div className="owner-table">{listings.data.map((l) => <div className="owner-row" key={l.id} data-testid={`row-owner-listing-${l.id}`}><div className="owner-row-main"><div className="owner-thumb">{l.images?.[0] ? <img src={imageSrc(l.images[0])} alt=""/> : <House size={20}/>}</div><div><Link href={`/listings/${l.id}`} data-testid={`link-owner-listing-${l.id}`}>{l.title}</Link><span>{l.area}، {l.city}</span></div></div><div className="owner-row-price">{money(l.priceJod)} د.أ <small>{pricePeriod[l.pricePeriod]}</small></div><div className="owner-row-status">{l.isSample && <span className="sample-pill sample-pill-static" data-testid={`badge-sample-owner-${l.id}`}>مثال</span>}<span className={`status-chip ${l.available ? 'available' : ''}`} data-testid={`status-listing-${l.id}`}>{l.available ? 'متاح' : 'غير متاح'}</span></div><div className="row-actions"><button onClick={() => beginEdit(l)} data-testid={`button-edit-${l.id}`}>تعديل</button><button onClick={() => toggleAvailability(l)} data-testid={`button-availability-${l.id}`}>{l.available ? 'إيقاف' : 'تفعيل'}</button><button className="delete-action" onClick={() => deleteOne(l)} data-testid={`button-delete-${l.id}`}>حذف</button></div>
          {editing === l.id && <form className="edit-inline" onSubmit={saveEdit}><label>العنوان<input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} minLength={5} required data-testid="input-edit-title"/></label><label>الوصف<textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} minLength={20} required data-testid="input-edit-description"/></label><label>السعر بالدينار<input type="number" min="1" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} required data-testid="input-edit-price"/></label><button className="button button-primary" disabled={update.isPending} data-testid="button-save-edit">حفظ التعديلات</button><button type="button" className="filter-clear" onClick={() => setEditing(null)} data-testid="button-cancel-edit">إلغاء</button></form>}
        </div>)}</div>}
    </section>
    <section className="owner-inquiries">
      <div className="section-heading"><div><span className="eyebrow">رسائل من الباحثين</span><h2>الاستفسارات الواردة</h2></div></div>
      {inquiries.isLoading ? <div className="inquiry-skeleton-list" data-testid="loading-owner-inquiries"><div/><div/></div>
        : inquiries.isError ? <div className="state-panel" data-testid="status-owner-inquiries-error"><span className="state-icon"><CircleHelp size={22}/></span><h3>ما قدرنا نحمّل الاستفسارات</h3><p>حاول مرة ثانية بعد شوي.</p><button className="button button-outline" onClick={() => inquiries.refetch()} data-testid="button-retry-inquiries">إعادة المحاولة</button></div>
        : !inquiries.data?.length ? <div className="state-panel" data-testid="status-owner-inquiries-empty"><span className="state-icon"><MessageCircle size={22}/></span><h3>ما وصلك استفسار لحد الآن</h3><p>لما حدا يسأل عن سكنك، رسالته بتظهر هون.</p></div>
        : <div className="inquiry-list" data-testid="list-owner-inquiries">{inquiries.data.map((inquiry) => {
          const listing = listings.data?.find((item) => item.id === inquiry.listingId);
          return <article className="inquiry-item" key={inquiry.id} data-testid={`card-inquiry-${inquiry.id}`}>
            <div className="inquiry-item-heading">
              <Link href={`/listings/${inquiry.listingId}`} data-testid={`link-inquiry-listing-${inquiry.id}`}>{listing?.title || `إعلان رقم ${inquiry.listingId}`}</Link>
              <time dateTime={inquiry.createdAt} data-testid={`text-inquiry-date-${inquiry.id}`}>{new Intl.DateTimeFormat('ar-JO', { dateStyle: 'medium' }).format(new Date(inquiry.createdAt))}</time>
            </div>
            <a className="inquiry-email-link" href={`mailto:${inquiry.contactEmail}`} data-testid={`link-inquiry-email-${inquiry.id}`}>{inquiry.contactEmail}</a>
            <p data-testid={`text-inquiry-message-${inquiry.id}`}>{inquiry.message}</p>
          </article>;
        })}</div>}
    </section>
  </div></Show></PageFrame>;
}

const blankListing: ListingInput = {
  title: '', description: '', type: 'room', priceJod: 100, pricePeriod: 'month', city: 'عمّان', area: '', address: '',
  latitude: null, longitude: null, bedrooms: 1, bathrooms: 1, sizeSqm: null, accommodates: 1, furnished: false, amenities: [], images: [],
};

type ListingPhoto = {
  key: string;
  file: File;
  previewUrl: string;
  objectPath?: string;
  status: 'uploading' | 'uploaded' | 'error';
  error?: string;
};

const MAX_PHOTO_COUNT = 6;
const MAX_PHOTO_SIZE = 8 * 1024 * 1024;
const ALLOWED_PHOTO_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
type SupportedPhotoType = 'image/jpeg' | 'image/png' | 'image/webp';
const isSupportedPhotoType = (value: string): value is SupportedPhotoType =>
  ALLOWED_PHOTO_TYPES.has(value);

function NewListingPage() {
  const [form, setForm] = useState<ListingInput>(blankListing);
  const [amenitiesText, setAmenitiesText] = useState('');
  const [photos, setPhotos] = useState<ListingPhoto[]>([]);
  const [photoError, setPhotoError] = useState('');
  const [uploadBusy, setUploadBusy] = useState(false);
  const uploadKeyRef = useRef(0);
  const photosRef = useRef(photos);
  photosRef.current = photos;
  useEffect(() => () => photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl)), []);
  const uploadUrl = useRequestUploadUrl();
  const create = useCreateListing();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const field = <K extends keyof ListingInput>(key: K, value: ListingInput[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const uploadPhoto = async (photo: ListingPhoto) => {
    setPhotos((current) => current.map((item) => item.key === photo.key ? { ...item, status: 'uploading', error: undefined } : item));
    try {
      if (!isSupportedPhotoType(photo.file.type)) throw new Error('unsupported-image-type');
      const contentType = photo.file.type;
      const { uploadURL, objectPath } = await uploadUrl.mutateAsync({
        data: { name: photo.file.name, size: photo.file.size, contentType },
      });
      const response = await fetch(uploadURL, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: photo.file,
      });
      if (!response.ok) throw new Error('upload-failed');
      setPhotos((current) => current.map((item) => item.key === photo.key ? { ...item, status: 'uploaded', objectPath, error: undefined } : item));
      setForm((current) => ({ ...current, images: [...current.images, objectPath] }));
      setPhotoError('');
      return true;
    } catch {
      const message = 'ما قدرنا نرفع الصورة. جرّب مرة ثانية.';
      setPhotos((current) => current.map((item) => item.key === photo.key ? { ...item, status: 'error', error: message } : item));
      setPhotoError('في صورة ما اكتمل رفعها. جرّب إعادة رفعها أو احذفها قبل النشر.');
      return false;
    }
  };

  const addPhotos = async (files: FileList | null) => {
    const selected = Array.from(files ?? []);
    if (!selected.length) return;
    setPhotoError('');
    const valid: File[] = [];
    const rejected: string[] = [];
    selected.forEach((file) => {
      if (!isSupportedPhotoType(file.type)) rejected.push(`${file.name}: الصيغة غير مدعومة`);
      else if (file.size > MAX_PHOTO_SIZE) rejected.push(`${file.name}: حجم الصورة أكبر من ٨ م.ب`);
      else valid.push(file);
    });
    if (photos.length + valid.length > MAX_PHOTO_COUNT) {
      setPhotoError(`تقدر ترفع لحد ${MAX_PHOTO_COUNT} صور فقط. احذف صورة قبل ما تضيف غيرها.`);
      return;
    }
    if (rejected.length) setPhotoError(rejected.join('، '));
    if (!valid.length) return;
    const queued = valid.map((file) => {
      uploadKeyRef.current += 1;
      return {
        key: `photo-${uploadKeyRef.current}`,
        file,
        previewUrl: URL.createObjectURL(file),
        status: 'uploading' as const,
      };
    });
    setPhotos((current) => [...current, ...queued]);
    setUploadBusy(true);
    for (const photo of queued) await uploadPhoto(photo);
    setUploadBusy(false);
  };

  const retryPhoto = async (photo: ListingPhoto) => {
    setUploadBusy(true);
    await uploadPhoto(photo);
    setUploadBusy(false);
  };

  const removePhoto = (photo: ListingPhoto) => {
    setPhotos((current) => current.filter((item) => item.key !== photo.key));
    if (photo.objectPath) setForm((current) => ({ ...current, images: current.images.filter((path) => path !== photo.objectPath) }));
    URL.revokeObjectURL(photo.previewUrl);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (uploadBusy || photos.some((photo) => photo.status === 'uploading')) return;
    const input = { ...form, amenities: amenitiesText.split(',').map((x) => x.trim()).filter(Boolean) };
    create.mutate({ data: input }, { onSuccess: async (listing) => { await Promise.all([
      qc.invalidateQueries({ queryKey: getGetMyListingsQueryKey() }),
      qc.invalidateQueries({ queryKey: getGetOwnerDashboardQueryKey() }),
      qc.invalidateQueries({ queryKey: getListListingsQueryKey() }),
      qc.invalidateQueries({ queryKey: getGetListingQueryKey(listing.id) }),
    ]); setLocation(`/listings/${listing.id}`); } });
  };
  return <PageFrame><Show when="signed-out"><SignInGate/></Show><Show when="signed-in"><div className="new-listing-page page-enter" dir="rtl">
    <Link href="/owner" className="back-link" data-testid="link-owner-back"><ArrowLeft size={16}/> لوحة المالك</Link>
    <div className="form-page-heading"><span className="eyebrow">كل بيت إله حكاية</span><h1>احكي لنا عن سكنك.</h1><p>تفاصيل واضحة بتساعد الشخص الصح يلاقي مكانه.</p></div>
    {create.isError && <p className="inline-error" data-testid="status-create-error">ما قدرنا ننشر الإعلان. راجع البيانات وجرب مرة ثانية.</p>}
    <form className="listing-form" onSubmit={submit} data-testid="form-create-listing">
      <section className="form-section"><span className="form-step">١</span><div className="form-section-title"><h2>المكان نفسه</h2><p>احكي عن سكنك ببساطة.</p></div>
        <label className="form-label">عنوان الإعلان<input value={form.title} onChange={(e) => field('title', e.target.value)} minLength={5} maxLength={120} required placeholder="مثلاً: غرفة واسعة قريبة من الجامعة الأردنية" data-testid="input-listing-title"/></label>
        <label className="form-label">وصف المكان<textarea value={form.description} onChange={(e) => field('description', e.target.value)} minLength={20} maxLength={5000} required placeholder="شو بيميز المكان؟ كيف الحي؟ شو القريب منه؟" data-testid="input-listing-description"/></label>
        <div className="form-grid"><label className="form-label">نوع السكن<select value={form.type} onChange={(e) => field('type', e.target.value as ListingInput['type'])} data-testid="input-listing-type">{Object.entries(words).map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label><label className="form-label">المدينة<select value={form.city} onChange={(e) => field('city', e.target.value)} data-testid="input-listing-city"><option>عمّان</option><option>إربد</option><option>الزرقاء</option><option>السلط</option><option>العقبة</option><option>مادبا</option></select></label><label className="form-label">المنطقة<input value={form.area} onChange={(e) => field('area', e.target.value)} minLength={2} required placeholder="مثلاً: الجبيهة" data-testid="input-listing-area"/></label><label className="form-label">العنوان<input value={form.address} onChange={(e) => field('address', e.target.value)} minLength={2} required placeholder="شارع أو وصف قريب" data-testid="input-listing-address"/></label></div>
      </section>
      <section className="form-section"><span className="form-step">٢</span><div className="form-section-title"><h2>تفاصيل بتفرق</h2><p>ساعد الناس تتخيل يومها بالمكان.</p></div>
        <div className="form-grid"><label className="form-label">عدد غرف النوم<input type="number" min="0" value={form.bedrooms} onChange={(e) => field('bedrooms', Number(e.target.value))} data-testid="input-listing-bedrooms"/></label><label className="form-label">عدد الحمامات<input type="number" min="0" value={form.bathrooms} onChange={(e) => field('bathrooms', Number(e.target.value))} data-testid="input-listing-bathrooms"/></label><label className="form-label">المساحة (م²)<input type="number" min="0" value={form.sizeSqm ?? ''} onChange={(e) => field('sizeSqm', e.target.value ? Number(e.target.value) : null)} data-testid="input-listing-size"/></label><label className="form-label">كم شخص بتسع؟<input type="number" min="1" value={form.accommodates} onChange={(e) => field('accommodates', Number(e.target.value))} data-testid="input-listing-accommodates"/></label></div>
        <label className="check-row"><input type="checkbox" checked={form.furnished} onChange={(e) => field('furnished', e.target.checked)} data-testid="input-listing-furnished"/> السكن مفروش</label>
        <label className="form-label">المرافق، افصل بينها بفاصلة<input value={amenitiesText} onChange={(e) => setAmenitiesText(e.target.value)} placeholder="إنترنت، تدفئة، موقف سيارة" data-testid="input-listing-amenities"/></label>
        <div className="form-label photo-upload-field">
          <span>صور السكن <small>حتى {MAX_PHOTO_COUNT} صور — JPEG أو PNG أو WebP، بحد أقصى ٨ م.ب للصورة</small></span>
          <label className={`photo-upload-picker ${uploadBusy ? 'is-disabled' : ''}`} htmlFor="listing-photo-input">
            <Plus size={18}/><span>{uploadBusy ? 'عم نرفع الصور...' : 'اختار صور من جهازك'}</span>
            <input id="listing-photo-input" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploadBusy || photos.length >= MAX_PHOTO_COUNT} onChange={(event) => { void addPhotos(event.currentTarget.files); event.currentTarget.value = ''; }} data-testid="input-listing-photos"/>
          </label>
          {photoError && <p className="photo-upload-error" role="alert" data-testid="status-photo-upload-error">{photoError}</p>}
          {photos.length > 0 && <div className="photo-preview-grid" data-testid="list-photo-previews">{photos.map((photo, index) => <article className="photo-preview" key={photo.key} data-testid={`card-photo-${index}`}>
            <img src={photo.previewUrl} alt={`معاينة الصورة: ${photo.file.name}`} data-testid={`img-photo-preview-${index}`}/>
            <div className="photo-preview-status">
              {photo.status === 'uploading' ? <><span className="upload-status-dot is-uploading"/><span>عم نرفع الصورة</span></> : photo.status === 'uploaded' ? <><Check size={14}/><span>تم الرفع</span></> : <><CircleHelp size={14}/><span>ما اكتمل الرفع</span></>}
            </div>
            {photo.status === 'uploading' && <div className="upload-progress" role="progressbar" aria-label="جاري رفع الصورة"><span/></div>}
            {photo.status === 'error' && <div className="photo-preview-error"><span data-testid={`status-photo-error-${index}`}>{photo.error}</span><button type="button" onClick={() => void retryPhoto(photo)} disabled={uploadBusy} data-testid={`button-retry-photo-${index}`}>إعادة الرفع</button></div>}
            <button type="button" className="photo-remove" aria-label={`حذف صورة ${photo.file.name}`} onClick={() => removePhoto(photo)} disabled={photo.status === 'uploading'} data-testid={`button-remove-photo-${index}`}><X size={15}/></button>
          </article>)}</div>}
          <span className="photo-count" data-testid="text-photo-count">{photos.length} من {MAX_PHOTO_COUNT} صور</span>
        </div>
      </section>
      <section className="form-section"><span className="form-step">٣</span><div className="form-section-title"><h2>السعر</h2><p>خليها واضحة من البداية.</p></div><div className="form-grid"><label className="form-label">السعر بالدينار الأردني<input type="number" min="1" value={form.priceJod} onChange={(e) => field('priceJod', Number(e.target.value))} required data-testid="input-listing-price"/></label><label className="form-label">طريقة الدفع<select value={form.pricePeriod} onChange={(e) => field('pricePeriod', e.target.value as ListingInput['pricePeriod'])} data-testid="input-listing-period"><option value="month">شهري</option><option value="week">أسبوعي</option><option value="day">يومي</option></select></label></div></section>
      <div className="form-submit-row"><p><ShieldCheck size={16}/> بنراجع التفاصيل عشان تضل غرفة مكان موثوق.</p><button className="button button-primary" disabled={create.isPending || uploadBusy || photos.some((photo) => photo.status === 'uploading')} data-testid="button-publish-listing">{uploadBusy ? 'بنرفع الصور...' : create.isPending ? 'بننشر إعلانك...' : 'انشر السكن'} <ArrowUpLeft size={17}/></button></div>
    </form>
  </div></Show></PageFrame>;
}

function AuthPage({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const common = { routing: 'path' as const, path: `${basePath}/${mode}`, signInUrl: `${basePath}/sign-in`, signUpUrl: `${basePath}/sign-up` };
  return <div className="auth-screen" dir="rtl"><div className="auth-aside"><Brand/><div><span className="eyebrow">غرفة — بيتك و مطرحك</span><h1>{mode === 'sign-in' ? 'رجعت لمطرحك.' : 'كل بداية إلها باب.'}</h1><p>{mode === 'sign-in' ? 'دخولك بيفتحلك على سكنك ومحفوظاتك.' : 'اعمل حسابك وخلي طريقك لمكانك أقرب.'}</p></div><span className="auth-bottom">مكانك بين الناس اللي بتحبهم.</span></div><div className="auth-form-wrap"><Link href="/" className="auth-back" data-testid="link-auth-home"><ArrowLeft size={16}/> للصفحة الرئيسية</Link><div className="auth-intro"><Brand/><h2>{mode === 'sign-in' ? 'أهلاً برجعتك' : 'أهلاً في غرفة'}</h2><p>{mode === 'sign-in' ? 'كمّل من وين ما وقفت.' : 'خلّينا نلاقي مطرحك سوا.'}</p></div>{mode === 'sign-in' ? <SignIn routing={common.routing} path={common.path} signUpUrl={common.signUpUrl}/> : <SignUp routing={common.routing} path={common.path} signInUrl={common.signInUrl}/>}</div></div>;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const cache = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) cache.clear();
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, cache]);
  return null;
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: { logoPlacement: 'inside' as const, logoLinkUrl: basePath || '/', logoImageUrl: `${window.location.origin}${basePath}/logo.svg` },
  variables: {
    colorPrimary: '#233955', colorForeground: '#26384d', colorMutedForeground: '#687889', colorDanger: '#a34e47',
    colorBackground: '#fbf8f0', colorInput: '#fffdf8', colorInputForeground: '#26384d', colorNeutral: '#d9d3c8',
    fontFamily: "'IBM Plex Sans Arabic', sans-serif", borderRadius: '1rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#fbf8f0] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#ded8ce] shadow-none',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none', footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'text-[#26384d] font-bold', headerSubtitle: 'text-[#687889]', socialButtonsBlockButtonText: 'text-[#26384d] font-medium',
    formFieldLabel: 'text-[#26384d]', footerActionLink: 'text-[#345572] font-semibold', footerActionText: 'text-[#687889]',
    dividerText: 'text-[#687889]', identityPreviewEditButton: 'text-[#345572]', formFieldSuccessText: 'text-[#4f7966]',
    alertText: 'text-[#8e413c]', logoBox: 'rounded-xl', logoImage: 'rounded-lg', socialButtonsBlockButton: 'border-[#d9d3c8] bg-[#fffdf8] rounded-xl',
    formButtonPrimary: 'bg-[#233955] hover:bg-[#304e70] rounded-xl shadow-none', formFieldInput: 'border-[#d9d3c8] bg-[#fffdf8] text-[#26384d] rounded-xl',
    footerAction: 'text-[#687889]', dividerLine: 'bg-[#ded8ce]', alert: 'bg-[#f6e8e4] border-[#e8c7c1] rounded-xl',
    otpCodeFieldInput: 'border-[#d9d3c8] bg-[#fffdf8] text-[#26384d] rounded-lg', formFieldRow: 'gap-2', main: 'gap-4',
  },
};

function ClerkRoutes() {
  const [, setLocation] = useLocation();
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={clerkAppearance} signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`}
    localization={{ signIn: { start: { title: 'أهلاً برجعتك', subtitle: 'سجّل دخولك عشان تكمل طريقك لمطرحك' } }, signUp: { start: { title: 'اعمل حسابك في غرفة', subtitle: 'مطرحك الجديد ببلّش من هون' } } }}
    routerPush={(to) => setLocation(stripBase(to))} routerReplace={(to) => setLocation(stripBase(to), { replace: true })}>
    <QueryClientProvider client={queryClient}><ClerkQueryClientCacheInvalidator/>
      <Switch>
        <Route path="/" component={HomePage}/>
        <Route path="/listings" component={ListingSearchPage}/>
        <Route path="/listings/:listingId" component={ListingDetailPage}/>
        <Route path="/buy" component={SalesPage}/>
        <Route path="/buy/:saleId" component={SaleDetailPage}/>
        <Route path="/roommates" component={RoommatesPage}/>
        <Route path="/vision" component={VisionPage}/>
        <Route path="/vision/:slug" component={FuturePreviewPage}/>
        <Route path="/favorites" component={FavoritesPage}/>
        <Route path="/owner" component={OwnerDashboardPage}/>
        <Route path="/owner/listings/new" component={NewListingPage}/>
        <Route path="/sign-in/*?" component={() => <AuthPage mode="sign-in"/>}/>
        <Route path="/sign-up/*?" component={() => <AuthPage mode="sign-up"/>}/>
        <Route component={() => <PageFrame><div className="not-found" dir="rtl"><span className="eyebrow">ما لقينا هالصفحة</span><h1>يمكن الطريق لفّ من هون.</h1><Link href="/" className="button button-primary" data-testid="link-not-found-home">ارجع للرئيسية</Link></div></PageFrame>}/>
      </Switch>
    </QueryClientProvider>
  </ClerkProvider>;
}

function App() {
  if (!clerkPubKey) throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
  return <TooltipProvider><WouterRouter base={basePath}><ErrorBoundary><ClerkRoutes/></ErrorBoundary></WouterRouter><Toaster/></TooltipProvider>;
}

export default App;
