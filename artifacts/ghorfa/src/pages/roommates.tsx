import { useMemo, useState, type FormEvent } from 'react';
import { Ban, Check, Clock, Flag, GraduationCap, MapPin, MessageCircle, Send, Users, Wallet, X } from 'lucide-react';
import { ConceptNotice, PageFrame } from '@/components/layout';
import { areas, durations, roommates, universities, type Roommate } from '@/lib/demo-data';

type Status = 'none' | 'pending' | 'matched' | 'blocked' | 'reported';
type Msg = { from: 'me' | 'them'; text: string };

function MatchPanel({ r, status, onStatus, onClose }: { r: Roommate; status: Status; onStatus: (s: Status) => void; onClose: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([{ from: 'them', text: `أهلاً، أنا ${r.name.split(' ')[0]}. وافقت على طلبك، خلينا نتعرف.` }]);
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState<'block' | 'report' | null>(null);
  const send = (e: FormEvent) => { e.preventDefault(); if (!text.trim()) return; setMsgs((m) => [...m, { from: 'me', text: text.trim() }]); setText(''); };
  return <div className="match-panel" role="dialog" aria-label={`التواصل مع ${r.name}`} data-testid="panel-match">
    <div className="match-head"><div className="rm-avatar">{r.name.slice(0, 1)}</div><div><b>{r.name}</b><small>{r.university}</small></div><button className="icon-btn" onClick={onClose} aria-label="إغلاق" data-testid="button-close-match"><X size={18}/></button></div>
    <ol className="consent-steps">
      <li className={status !== 'none' ? 'done' : 'active'}>إرسال طلب</li>
      <li className={status === 'pending' ? 'active' : status === 'matched' ? 'done' : ''}>بانتظار الموافقة</li>
      <li className={status === 'matched' ? 'done' : ''}>محادثة</li>
    </ol>
    {status === 'none' && <div className="match-body"><p>المحادثة تفتح فقط بعد موافقة الطرفين. لن يرى {r.name} بياناتك قبل الموافقة.</p><button className="button button-primary" onClick={() => onStatus('pending')} data-testid="button-send-request"><Send size={16}/> أرسل طلب تعارف</button></div>}
    {status === 'pending' && <div className="match-body"><p><Clock size={15}/> الطلب معلّق بانتظار موافقة الطرف الآخر.</p><button className="button button-outline" onClick={() => onStatus('matched')} data-testid="button-simulate-consent">محاكاة موافقة الطرف الآخر</button><small className="sim-label">زر تجريبي: لا يوجد مستخدم حقيقي ولا يُرسل أي طلب.</small><button className="filter-clear" onClick={() => onStatus('none')} data-testid="button-cancel-request">إلغاء الطلب</button></div>}
    {status === 'matched' && <div className="chat"><span className="sim-label">محادثة محاكاة محلياً. لا تُرسل الرسائل لأي شخص.</span>
      <div className="chat-log">{msgs.map((m, i) => <p key={i} className={`bubble ${m.from}`}>{m.text}</p>)}</div>
      <form onSubmit={send} className="chat-form"><input value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رسالة..." data-testid="input-chat"/><button className="button button-primary button-small" data-testid="button-chat-send"><Send size={15}/></button></form></div>}
    {(status === 'blocked' || status === 'reported') && <div className="match-body confirm-ok" data-testid="status-safety"><Check size={20}/><b>{status === 'blocked' ? `تم حظر ${r.name} في هذه التجربة.` : `تم تسجيل البلاغ عن ${r.name} في هذه التجربة.`}</b><p>تأكيد تجريبي فقط: لم يُرسل أي بلاغ أو إشعار حقيقي.</p></div>}
    {status !== 'blocked' && status !== 'reported' && <div className="safety-row">
      {confirm ? <div className="confirm-box"><span>{confirm === 'block' ? 'تأكيد الحظر؟ لن يظهر لك هذا الشخص.' : 'تأكيد الإبلاغ عن سلوك غير مناسب؟'}</span><button className="button button-small button-danger" onClick={() => { onStatus(confirm === 'block' ? 'blocked' : 'reported'); setConfirm(null); }} data-testid="button-confirm-safety">تأكيد</button><button className="filter-clear" onClick={() => setConfirm(null)}>تراجع</button></div>
        : <><button className="safety-btn" onClick={() => setConfirm('block')} data-testid="button-block"><Ban size={14}/> حظر</button><button className="safety-btn" onClick={() => setConfirm('report')} data-testid="button-report"><Flag size={14}/> إبلاغ</button></>}
    </div>}
  </div>;
}

export function RoommatesPage() {
  const [uni, setUni] = useState('');
  const [area, setArea] = useState('');
  const [budget, setBudget] = useState('');
  const [people, setPeople] = useState('');
  const [duration, setDuration] = useState('');
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => roommates.filter((r) => (!uni || r.university === uni) && (!area || r.area === area) && (!budget || r.budget <= Number(budget)) && (!people || r.people === Number(people)) && (!duration || r.duration === duration) && statuses[r.id] !== 'blocked'), [uni, area, budget, people, duration, statuses]);
  const current = roommates.find((r) => r.id === open);
  const reset = () => { setUni(''); setArea(''); setBudget(''); setPeople(''); setDuration(''); };
  const label: Record<Status, string> = { none: 'تعرّف', pending: 'معلّق', matched: 'محادثة', blocked: 'محظور', reported: 'تم الإبلاغ' };
  return <PageFrame><div className="results-page page-enter" dir="rtl">
    <div className="results-intro"><span className="eyebrow">سكن الطلاب · مطابقة الرفقاء</span><h1>رفيق سكن يشبهك.</h1><p>فلتر حسب جامعتك ومنطقتك وميزانيتك. لا محادثة قبل موافقة الطرفين.</p></div>
    <ConceptNotice compact/>
    <div className="results-layout"><aside className="filter-panel" data-testid="panel-roommate-filters">
      <label className="form-label">الجامعة<select value={uni} onChange={(e) => setUni(e.target.value)} data-testid="select-university"><option value="">كل الجامعات</option>{universities.map((u) => <option key={u}>{u}</option>)}</select></label>
      <label className="form-label">المنطقة<select value={area} onChange={(e) => setArea(e.target.value)} data-testid="select-area"><option value="">كل المناطق</option>{areas.map((u) => <option key={u}>{u}</option>)}</select></label>
      <label className="form-label">أعلى ميزانية للشخص شهرياً<div className="input-affix"><input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ''))} placeholder="مثلاً 120" data-testid="input-budget"/><span>د.أ</span></div></label>
      <label className="form-label">عدد الأشخاص<select value={people} onChange={(e) => setPeople(e.target.value)} data-testid="select-people"><option value="">أي عدد</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select></label>
      <label className="form-label">مدة السكن<select value={duration} onChange={(e) => setDuration(e.target.value)} data-testid="select-duration"><option value="">أي مدة</option>{durations.map((u) => <option key={u}>{u}</option>)}</select></label>
      <button className="filter-clear" onClick={reset} data-testid="button-reset-roommates">مسح الفلاتر</button>
    </aside><div>
      <p className="result-count">{list.length} ملف مطابق · ملفات تجريبية</p>
      {list.length ? <div className="rm-grid">{list.map((r) => { const st = statuses[r.id] ?? 'none'; return <article className="rm-card" key={r.id} data-testid={`card-roommate-${r.id}`}>
        <div className="rm-top"><div className="rm-avatar">{r.name.slice(0, 1)}</div><div><b>{r.name}</b><small>{r.major}</small></div><span className={`rm-status s-${st}`}>{label[st]}</span></div>
        <p>{r.bio}</p>
        <div className="rm-facts"><span><GraduationCap size={14}/>{r.university}</span><span><MapPin size={14}/>{r.area}</span><span><Wallet size={14}/>{r.budget} د.أ</span><span><Users size={14}/>{r.people} أشخاص</span><span><Clock size={14}/>{r.duration}</span></div>
        <div className="rm-tags">{r.habits.map((h) => <i key={h}>{h}</i>)}</div>
        <button className="button button-outline" onClick={() => setOpen(r.id)} data-testid={`button-open-${r.id}`}><MessageCircle size={15}/>{st === 'matched' ? 'افتح المحادثة' : st === 'pending' ? 'عرض الطلب' : st === 'reported' ? 'عرض الحالة' : 'طلب تعارف'}</button>
      </article>; })}</div>
        : <div className="state-panel"><span className="state-icon"><Users size={24}/></span><h3>لا يوجد رفقاء بهذه الفلاتر</h3><p>جرّب منطقة أو ميزانية مختلفة.</p><button className="button button-outline" onClick={reset}>مسح الفلاتر</button></div>}
    </div></div>
    {current && <div className="overlay" onClick={() => setOpen(null)}><div onClick={(e) => e.stopPropagation()}><MatchPanel key={current.id} r={current} status={statuses[current.id] ?? 'none'} onStatus={(s) => setStatuses((p) => ({ ...p, [current.id]: s }))} onClose={() => setOpen(null)}/></div></div>}
  </div></PageFrame>;
}
