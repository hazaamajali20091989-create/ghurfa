// Demo data only. Not connected to any backend. Used to visualize planned features.
export type SaleListing = {
  id: string; title: string; city: string; area: string; propertyType: string; totalPriceJod: number;
  bedrooms: number; bathrooms: number; sizeSqm: number; floor: string; image: string; year: number;
  terms: string[]; ownerVerified: boolean; propertyVerified: boolean; description: string;
};

export const saleListings: SaleListing[] = [
  { id: 's-abdoun-3br', title: 'شقة طابق ثاني بإطلالة غربية', city: 'عمّان', area: 'عبدون', propertyType: 'شقة', totalPriceJod: 148500, bedrooms: 3, bathrooms: 3, sizeSqm: 182, floor: 'الطابق الثاني', image: '/listings/shared-apartment.jpg', year: 2016,
    terms: ['السعر إجمالي للبيع، قابل للتفاوض', 'سند تسجيل جاهز (حسب إفادة المالك)', 'رسوم التسجيل والضرائب يتحملها المشتري', 'لا يوجد تقسيط مباشر من المالك'], ownerVerified: true, propertyVerified: false,
    description: 'شقة هادئة قريبة من الخدمات، مطبخ راكب، وتدفئة مركزية. البيانات توضيحية لعرض شكل إعلانات البيع.' },
  { id: 's-irbid-student', title: 'استوديو قرب جامعة اليرموك', city: 'إربد', area: 'الحي الجنوبي', propertyType: 'استوديو', totalPriceJod: 31750, bedrooms: 1, bathrooms: 1, sizeSqm: 54, floor: 'الطابق الأول', image: '/listings/student-bedroom.jpg', year: 2019,
    terms: ['السعر إجمالي', 'دفعة أولى 30% عند توقيع العقد (اتفاق مقترح)', 'الباقي عند نقل الملكية', 'مؤجر حالياً حتى نهاية الفصل'], ownerVerified: false, propertyVerified: false,
    description: 'استوديو صغير مناسب للاستثمار في سكن الطلاب، على بعد 9 دقائق مشياً من الجامعة.' },
  { id: 's-khalda-villa', title: 'تاون هاوس بحديقة صغيرة', city: 'عمّان', area: 'خلدا', propertyType: 'تاون هاوس', totalPriceJod: 236000, bedrooms: 4, bathrooms: 4, sizeSqm: 265, floor: 'أرضي وأول', image: '/listings/private-room.jpg', year: 2012,
    terms: ['السعر إجمالي', 'يشمل موقفين وغرفة خادمة', 'تقييم عقاري مستقل مقترح قبل الاتفاق', 'المعاملة تتم خارج المنصة'], ownerVerified: true, propertyVerified: true,
    description: 'بيت عائلي بحديقة وموقع هادئ قرب المدارس. مثال لعرض حالة تحقق المالك والعقار بشكل منفصل.' },
  { id: 's-zarqa-flat', title: 'شقة عائلية قرب الخدمات', city: 'الزرقاء', area: 'الزرقاء الجديدة', propertyType: 'شقة', totalPriceJod: 57200, bedrooms: 3, bathrooms: 2, sizeSqm: 140, floor: 'الطابق الثالث', image: '/listings/shared-apartment.jpg', year: 2014,
    terms: ['السعر إجمالي', 'قابل للتفاوض البسيط', 'مصعد ومخزن', 'الأوراق تراجع لدى دائرة الأراضي'], ownerVerified: false, propertyVerified: true,
    description: 'شقة بمساحة مريحة بحي حيوي. البيانات تجريبية.' },
];

export type Roommate = {
  id: string; name: string; university: string; area: string; budget: number; people: number; duration: string;
  major: string; habits: string[]; bio: string;
};

export const universities = ['الجامعة الأردنية', 'جامعة اليرموك', 'جامعة العلوم والتكنولوجيا', 'الجامعة الهاشمية', 'جامعة البلقاء التطبيقية'];
export const areas = ['الجبيهة', 'صويلح', 'الحي الجنوبي', 'الرمثا', 'الزرقاء الجديدة', 'السلط'];
export const durations = ['فصل واحد', 'سنة دراسية', 'أكثر من سنة'];

export const roommates: Roommate[] = [
  { id: 'r1', name: 'لين ع.', university: 'الجامعة الأردنية', area: 'الجبيهة', budget: 140, people: 2, duration: 'سنة دراسية', major: 'صيدلة، سنة ثالثة', habits: ['هادئة', 'تنام بكير', 'لا تدخين'], bio: 'بدور على رفيقة سكن مرتبة، بنقسم المطبخ والمصاريف بالتساوي.' },
  { id: 'r2', name: 'يزن ق.', university: 'جامعة اليرموك', area: 'الحي الجنوبي', budget: 95, people: 3, duration: 'فصل واحد', major: 'هندسة حاسوب', habits: ['يدرس بالليل', 'لا تدخين'], bio: 'معي شخص ثاني وبدنا ثالث لشقة قريبة من البوابة الشمالية.' },
  { id: 'r3', name: 'رهف م.', university: 'جامعة العلوم والتكنولوجيا', area: 'الرمثا', budget: 110, people: 2, duration: 'سنة دراسية', major: 'طب أسنان', habits: ['تطبخ', 'هادئة'], bio: 'بفضّل سكن قريب من المواصلات وبيئة مريحة للدراسة.' },
  { id: 'r4', name: 'عمر ح.', university: 'الجامعة الهاشمية', area: 'الزرقاء الجديدة', budget: 120, people: 2, duration: 'أكثر من سنة', major: 'إدارة أعمال', habits: ['رياضي', 'لا تدخين', 'مرتب'], bio: 'بدي سكن ثابت لآخر سنتين، وبحب الاتفاق الواضح من البداية.' },
  { id: 'r5', name: 'سارة ك.', university: 'الجامعة الأردنية', area: 'صويلح', budget: 175, people: 2, duration: 'أكثر من سنة', major: 'ماجستير لغويات', habits: ['تعمل جزئياً', 'هادئة'], bio: 'بدور على شقة مشتركة نظيفة مع رفيقة جادة.' },
  { id: 'r6', name: 'مالك س.', university: 'جامعة البلقاء التطبيقية', area: 'السلط', budget: 80, people: 4, duration: 'فصل واحد', major: 'هندسة مدنية', habits: ['اجتماعي', 'يطبخ'], bio: 'مجموعة ثلاثة، ناقصنا رابع لبيت قريب من الكلية.' },
];

export type Phase = { n: number; key: string; title: string; status: 'now' | 'next' | 'later' | 'review'; summary: string; points: string[] };

export const phases: Phase[] = [
  { n: 1, key: 'students', title: 'سكن الطلاب والإيجار ومطابقة الرفقاء', status: 'now', summary: 'الأساس: بحث الإيجار، الحفظ، إدارة إعلانات المالكين، والاستفسارات. مطابقة الرفقاء معروضة كتجربة.', points: ['بحث وفلترة الإيجار', 'استفسار مباشر للمالك', 'مطابقة رفقاء بموافقة متبادلة (تجريبي)'] },
  { n: 2, key: 'sale', title: 'البيع', status: 'next', summary: 'إعلانات بيع بسعر إجمالي وشروط واضحة. التواصل والمعاملة خارج المنصة.', points: ['سعر إجمالي، ليس شهرياً', 'شروط البيع والأوراق', 'تحقق منفصل للمالك والعقار'] },
  { n: 3, key: 'hotels', title: 'الفنادق والإقامات القصيرة', status: 'later', summary: 'تحتاج تقويم توفر، نظام حجوزات، وسياسات إلغاء مختلفة عن الإيجار الشهري، لذلك ليست مفعلة.', points: ['تقويم توفر لكل ليلة', 'حجوزات وتأكيدات', 'سياسات إلغاء واسترداد'] },
  { n: 4, key: 'services', title: 'الخدمات المرتبطة بالسكن', status: 'later', summary: 'نقل الأثاث، التنظيف، الصيانة، والإنترنت من مزودين محليين.', points: ['نقل وتغليف', 'تنظيف قبل الاستلام', 'صيانة وإنترنت'] },
  { n: 5, key: 'investment', title: 'الاستثمار العقاري', status: 'review', summary: 'آخر مرحلة، ولا تُفعّل إلا بعد مراجعة قانونية ومالية كاملة وترخيص مناسب.', points: ['عرض المبلغ المطلوب والعقار', 'حصص أو حقوق مقترحة افتراضياً', 'لا استقبال أموال حالياً'] },
];

export const futurePreviews = {
  hotels: { title: 'إقامة قصيرة: شقة فندقية في اللويبدة', place: 'عمّان، اللويبدة', price: 'سعر الليلة يحدد لاحقاً', image: '/listings/private-room.jpg', details: ['تقويم توفر يومي', 'سياسة إلغاء مرنة أو صارمة حسب المضيف', 'تأكيد حجز فوري أو بموافقة'] },
  services: { title: 'خدمات السكن', place: 'عمّان وإربد والزرقاء', price: 'أسعار المزودين تعرض لاحقاً', image: '/listings/shared-apartment.jpg', details: ['نقل أثاث الطلاب بين الفصول', 'تنظيف قبل الاستلام وبعد التسليم', 'صيانة سباكة وكهرباء', 'اشتراك إنترنت منزلي'] },
};

export const investmentOpportunity = {
  title: 'عمارة سكن طلابي مقترحة، الجبيهة',
  requiredJod: 412000,
  asset: { type: 'عمارة سكنية من 4 طوابق', units: '16 وحدة استوديو', area: 'الجبيهة، عمّان', size: '1,140 م² بناء', distance: '7 دقائق من الجامعة الأردنية', status: 'تصوّر، غير مملوك أو مسجل عبر غرفة' },
  share: { unit: 'حصة افتراضية: 1 من 200', perShare: 2060, rights: ['نصيب افتراضي من صافي دخل الإيجار', 'حق الاطلاع على تقارير ربعية', 'لا حق إداري أو تصويتي في هذا التصور'] },
};
