import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpenCheck, Plus, Search, Shuffle, Printer, Trash2, Upload, Globe2 } from 'lucide-react';

type Question = { id: string; grade: string; subject: string; chapter: string; type: string; text: string; marks: number; year: string; source?: string };
const STORE_KEY = 'bs_question_bank_v1';
const readBank = (): Question[] => { try { return JSON.parse(localStorage.getItem(STORE_KEY) || '[]'); } catch { return []; } };

export const QuestionBank: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [items, setItems] = useState<Question[]>(readBank);
  const [grade, setGrade] = useState('3');
  const [subject, setSubject] = useState('সব বিষয়');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [count, setCount] = useState(10);
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [institute, setInstitute] = useState(localStorage.getItem('bs_question_bank_institute') || '');
  const [draft, setDraft] = useState({ chapter: '', type: 'সংক্ষিপ্ত', text: '', marks: 1, year: 'নিজস্ব' });
  const save = (next: Question[]) => { setItems(next); localStorage.setItem(STORE_KEY, JSON.stringify(next)); };
  const filtered = useMemo(() => items.filter(q => q.grade === grade && (subject === 'সব বিষয়' || q.subject === subject) && (!query || (q.text + q.chapter).toLowerCase().includes(query.toLowerCase()))), [items, grade, subject, query]);
  const add = () => {
    if (!draft.text.trim()) return;
    const q: Question = { ...draft, id: crypto.randomUUID(), grade, subject: subject === 'সব বিষয়' ? 'সাধারণ' : subject };
    save([...items, q]); setDraft({ chapter: '', type: 'সংক্ষিপ্ত', text: '', marks: 1, year: 'নিজস্ব' }); setFormOpen(false);
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const raw = await file.text();
      let rows: any[] = [];
      if (file.name.toLowerCase().endsWith('.json')) rows = JSON.parse(raw);
      else {
        const lines = raw.split(/\r?\n/).filter(Boolean);
        const headers = (lines.shift() || '').split(',').map(v => v.trim().replace(/^"|"$/g, ''));
        rows = lines.map(line => { const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, '')); return Object.fromEntries(headers.map((h,i) => [h, vals[i] || ''])); });
      }
      const incoming: Question[] = rows.filter(r => r.text || r.question).map(r => ({ id: crypto.randomUUID(), grade: String(r.grade || grade), subject: r.subject || (subject === 'সব বিষয়' ? 'সাধারণ' : subject), chapter: r.chapter || '', type: r.type || 'সংক্ষিপ্ত', text: String(r.text || r.question), marks: Math.max(1, Number(r.marks) || 1), year: String(r.year || 'যাচাই প্রয়োজন'), source: r.source || '' }));
      const seen = new Set(items.map(q => q.text.trim().toLocaleLowerCase()));
      const unique = incoming.filter(q => !seen.has(q.text.trim().toLocaleLowerCase()));
      save([...items, ...unique]); setNotice(unique.length + 'টি প্রশ্ন আমদানি হয়েছে; ' + (incoming.length - unique.length) + 'টি ডুপ্লিকেট বাদ।');
    } catch { setNotice('ফাইল পড়া যায়নি। JSON অথবা grade, subject, chapter, type, text, marks, year, source কলামসহ CSV দিন।'); }
  };
  const randomize = () => {
    const pool = [...filtered];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    setSelected(pool.slice(0, Math.max(0, Math.min(count, pool.length))).map(q => q.id));
  };
  const chosen = items.filter(q => selected.includes(q.id));
  return <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-50">
    <div className="max-w-7xl mx-auto px-4 py-6 sm:py-9">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-bold text-blue-700 mb-5"><ArrowLeft size={18}/> মূল ওয়েবসাইটে ফিরুন</button>
      <header className="rounded-3xl bg-gradient-to-r from-indigo-950 via-blue-900 to-cyan-800 text-white p-6 sm:p-8 mb-6">
        <div className="flex items-center gap-3"><BookOpenCheck size={34}/><div><h1 className="text-2xl sm:text-3xl font-extrabold">AI Question Bank & Smart Exam</h1><p className="text-blue-100 text-sm mt-1">শ্রেণি ১–১২ • প্রশ্ন বাছাই • র‍্যান্ডম প্রশ্নপত্র</p></div></div>
        <div className="mt-5 flex flex-wrap gap-2">
          <input value={institute} onChange={e=>{setInstitute(e.target.value);localStorage.setItem('bs_question_bank_institute',e.target.value)}} placeholder="প্রতিষ্ঠানের নাম" className="rounded-xl px-3 py-2 text-slate-900"/>
          <label className="rounded-xl bg-white/15 border border-white/30 px-3 py-2 text-sm cursor-pointer inline-flex items-center gap-2"><Upload size={16}/> CSV / JSON আমদানি<input type="file" accept=".csv,.json,.txt" className="hidden" onChange={e=>importFile(e.target.files?.[0])}/></label>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">{[['সংরক্ষিত প্রশ্ন',items.length],['নির্বাচিত',selected.length],['মোট নম্বর',chosen.reduce((n,q)=>n+q.marks,0)]].map(([label,value])=><div className="bg-white/10 rounded-xl p-3" key={String(label)}><div className="text-xs text-blue-100">{label}</div><div className="font-bold text-xl">{value}</div></div>)}</div>
      </header>
      <div className="grid lg:grid-cols-[1fr_300px] gap-5">
        <section className="bg-white border rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-4"><h2 className="font-extrabold text-lg">প্রশ্নের তালিকা</h2><button onClick={()=>setFormOpen(!formOpen)} className="rounded-xl bg-blue-700 text-white px-4 py-2 text-sm font-bold inline-flex gap-2 items-center"><Plus size={16}/> প্রশ্ন যোগ</button></div>
          {notice && <p role="status" className="bg-emerald-50 text-emerald-800 rounded-lg p-3 mb-3 text-sm">{notice}</p>}
          <div className="grid sm:grid-cols-3 gap-3 mb-4">
            <select value={grade} onChange={e=>{setGrade(e.target.value);setSelected([])}} className="border rounded-xl p-3 bg-white">{Array.from({length:12},(_,i)=><option key={i} value={String(i+1)}>শ্রেণি {i+1}</option>)}</select>
            <select value={subject} onChange={e=>setSubject(e.target.value)} className="border rounded-xl p-3 bg-white">{['সব বিষয়','বাংলা','ইংরেজি','গণিত','বিজ্ঞান','বাংলাদেশ ও বিশ্বপরিচয়','ধর্ম','আইসিটি'].map(s=><option key={s}>{s}</option>)}</select>
            <div className="relative"><Search size={17} className="absolute left-3 top-3.5 text-slate-400"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="প্রশ্ন খুঁজুন" className="border rounded-xl p-3 pl-10 w-full"/></div>
          </div>
          {formOpen && <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-4 space-y-2"><input value={draft.chapter} onChange={e=>setDraft({...draft,chapter:e.target.value})} placeholder="অধ্যায়" className="w-full border rounded-lg p-2"/><textarea value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})} placeholder="প্রশ্ন লিখুন" className="w-full border rounded-lg p-2" rows={3}/><div className="grid grid-cols-2 gap-2"><select value={draft.type} onChange={e=>setDraft({...draft,type:e.target.value})} className="border rounded-lg p-2">{['MCQ','সংক্ষিপ্ত','সৃজনশীল','শূন্যস্থান','সত্য/মিথ্যা','রচনামূলক','গাণিতিক সমস্যা'].map(x=><option key={x}>{x}</option>)}</select><input type="number" min="1" value={draft.marks} onChange={e=>setDraft({...draft,marks:Number(e.target.value)})} className="border rounded-lg p-2"/></div><button onClick={add} className="bg-blue-700 text-white rounded-lg px-4 py-2 font-bold">সংরক্ষণ</button></div>}
          {filtered.length ? <div className="space-y-2">{filtered.map((q,i)=><div key={q.id} className="flex gap-3 border rounded-xl p-3"><input type="checkbox" checked={selected.includes(q.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,q.id]:old.filter(id=>id!==q.id))}/><div className="flex-1 min-w-0"><p className="text-xs text-slate-500">{q.subject} • {q.chapter || 'অধ্যায় উল্লেখ নেই'} • {q.type} • {q.marks} নম্বর • {q.year}</p><p className="text-sm mt-1">{i+1}. {q.text}</p>{q.source && <a href={q.source} target="_blank" rel="noreferrer" className="text-xs text-blue-700 underline break-all">উৎস দেখুন</a>}</div><button onClick={()=>save(items.filter(x=>x.id!==q.id))} title="মুছুন" className="text-red-500"><Trash2 size={16}/></button></div>)}</div> : <div className="border border-dashed rounded-xl p-9 text-center text-slate-500"><BookOpenCheck size={34} className="mx-auto mb-2 text-slate-300"/><b>এই শ্রেণি ও বিষয়ে এখনো প্রশ্ন নেই</b><p className="text-sm mt-1">প্রশ্ন যোগ করুন অথবা CSV/JSON ফাইল আমদানি করুন।</p></div>}
        </section>
        <aside className="bg-white border rounded-2xl p-4 sm:p-5 h-fit"><h2 className="font-extrabold text-lg mb-3">স্মার্ট প্রশ্নপত্র</h2><label className="text-sm text-slate-600">র‍্যান্ডম প্রশ্নের সংখ্যা</label><input type="number" min="1" max="100" value={count} onChange={e=>setCount(Number(e.target.value))} className="w-full border rounded-xl p-3 mt-2 mb-3"/><button onClick={randomize} disabled={!filtered.length} className="w-full rounded-xl bg-indigo-700 text-white p-3 font-bold flex justify-center gap-2 disabled:opacity-40"><Shuffle size={17}/> র‍্যান্ডম নির্বাচন</button><div className="flex justify-between text-sm mt-4"><span>নির্বাচিত প্রশ্ন</span><b>{chosen.length}</b></div><div className="flex justify-between text-sm mt-1"><span>মোট নম্বর</span><b>{chosen.reduce((n,q)=>n+q.marks,0)}</b></div><button onClick={()=>window.print()} disabled={!chosen.length} className="w-full mt-4 rounded-xl border p-3 font-bold flex justify-center gap-2 disabled:opacity-40"><Printer size={17}/> প্রশ্নপত্র প্রিন্ট</button><button onClick={()=>setSelected([])} className="w-full mt-2 text-sm text-slate-500 p-2">নির্বাচন বাতিল</button>
          <div className="mt-5 rounded-xl bg-amber-50 border border-amber-100 p-3 text-xs text-amber-900"><Globe2 size={16} className="inline mr-1"/> অনলাইন উৎস থেকে স্বয়ংক্রিয় সংগ্রহের সার্ভার সংযোগ পরবর্তী ধাপ। এখানে পাওয়া প্রশ্নের উৎস-লিংক সংরক্ষণ করা যাবে; এখনো ওয়েবজুড়ে স্বয়ংক্রিয় ক্রলিং চালু নয়।</div>
        </aside>
      </div>
      <div className="hidden print:block mt-8"><h2 className="text-center font-bold text-xl">{institute}</h2><h3 className="text-center font-bold text-lg">প্রশ্নপত্র • শ্রেণি {grade} • {subject}</h3>{chosen.map((q,i)=><p className="my-4" key={q.id}>{i+1}. {q.text} ({q.marks})</p>)}</div>
    </div>
  </div>;
};
