import React, { useMemo, useState } from 'react';
import { ArrowLeft, BookOpenCheck, Plus, Search, Shuffle, Printer, Trash2, CheckSquare } from 'lucide-react';

type BankQuestion = { id: string; grade: string; subject: string; chapter: string; type: string; difficulty: string; text: string; marks: number; year: string };

const readQuestions = (): BankQuestion[] => {
  try { return JSON.parse(localStorage.getItem('bs_question_bank_v1') || '[]'); } catch { return []; }
};

export const QuestionBank: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [questions, setQuestions] = useState<BankQuestion[]>(readQuestions);
  const [grade, setGrade] = useState('3');
  const [subject, setSubject] = useState('সব বিষয়');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [randomCount, setRandomCount] = useState(10);
  const [showForm, setShowForm] = useState(false);
  const [institution, setInstitution] = useState(() => localStorage.getItem('bs_question_bank_institute') || 'প্রতিষ্ঠানের নাম');
  const [importMessage, setImportMessage] = useState('');
  const importQuestions = async (file?: File) => {
    if (!file) return;
    try {
      const raw = await file.text();
      let rows: any[] = [];
      if (file.name.toLowerCase().endsWith('.json')) rows = JSON.parse(raw);
      else {
        const lines = raw.split(/\r?\n/).filter(Boolean);
        const headers = lines.shift()?.split(',').map(x => x.trim().replace(/^"|"$/g, '')) || [];
        rows = lines.map(line => { const values = line.split(',').map(x => x.trim().replace(/^"|"$/g, '')); return Object.fromEntries(headers.map((h,i) => [h, values[i] || ''])); });
      }
      const incoming = rows.filter(row => row.text || row.question).map((row:any) => ({ id: crypto.randomUUID(), grade: String(row.grade || grade), subject: row.subject || (subject === 'সব বিষয়' ? 'সাধারণ' : subject), chapter: row.chapter || 'অনির্দিষ্ট', type: row.type || 'সংক্ষিপ্ত', difficulty: row.difficulty || 'মাঝারি', text: String(row.text || row.question), marks: Math.max(1, Number(row.marks) || 1), year: String(row.year || 'উৎস যাচাই প্রয়োজন') }));
      const existing = new Set(questions.map(q => q.text.trim().toLowerCase()));
      const unique = incoming.filter(q => !existing.has(q.text.trim().toLowerCase()));
      persist([...questions, ...unique]);
      setImportMessage(unique.length + 'টি প্রশ্ন যোগ হয়েছে; ' + (incoming.length - unique.length) + 'টি ডুপ্লিকেট বাদ গেছে।');
    } catch { setImportMessage('ফাইল পড়া যায়নি। JSON অথবা text, subject, chapter, type, difficulty, marks, year, grade কলামসহ CSV দিন।'); }
  };

  const [draft, setDraft] = useState({ chapter: '', type: 'সৃজনশীল', difficulty: 'মাঝারি', text: '', marks: 5, year: 'নিজস্ব' });

  const filtered = useMemo(() => questions.filter(q => q.grade === grade && (subject === 'সব বিষয়' || q.subject === subject) && (!query || (q.text + q.chapter + q.subject).toLowerCase().includes(query.toLowerCase()))), [questions, grade, subject, query]);
  const selectedQuestions = questions.filter(q => selected.includes(q.id));
  const persist = (items: BankQuestion[]) => { setQuestions(items); localStorage.setItem('bs_question_bank_v1', JSON.stringify(items)); };
  const addQuestion = () => {
    if (!draft.text.trim() || !draft.chapter.trim()) return;
    persist([...questions, { ...draft, id: crypto.randomUUID(), grade, subject: subject === 'সব বিষয়' ? 'সাধারণ' : subject }]);
    setDraft({ chapter: '', type: 'সৃজনশীল', difficulty: 'মাঝারি', text: '', marks: 5, year: 'নিজস্ব' });
    setShowForm(false);
  };
  const randomize = () => {
    const pool = [...filtered];
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    setSelected(pool.slice(0, Math.max(1, Math.min(randomCount, pool.length))).map(q => q.id));
  };

  return <div className="min-h-[70vh] bg-slate-50 py-6 sm:py-10"><div className="max-w-7xl mx-auto px-4">
    <button onClick={onBack} className="inline-flex items-center gap-2 text-sm font-bold text-blue-700 mb-5"><ArrowLeft size={18}/> মূল ওয়েবসাইটে ফিরুন</button>
    <div className="rounded-3xl bg-gradient-to-r from-indigo-950 via-blue-900 to-cyan-800 text-white p-6 sm:p-8 mb-6">
      <div className="flex items-center gap-3"><BookOpenCheck size={34}/><div><h1 className="text-2xl sm:text-3xl font-extrabold">AI Question Bank & Smart Exam</h1><p className="text-blue-100 text-sm mt-1">প্রথম শ্রেণি থেকে দ্বাদশ শ্রেণি • প্রশ্ন নির্বাচন • র‍্যান্ডম প্রশ্নপত্র</p></div></div>
      <div className="mt-5 flex flex-col sm:flex-row gap-2"><input aria-label="প্রতিষ্ঠানের নাম" value={institution} onChange={e=>{setInstitution(e.target.value);localStorage.setItem('bs_question_bank_institute',e.target.value)}} className="rounded-xl px-3 py-2 text-slate-900 w-full sm:max-w-sm" placeholder="প্রতিষ্ঠানের নাম লিখুন"/><label className="rounded-xl bg-white/15 border border-white/30 px-3 py-2 text-sm cursor-pointer">CSV / JSON ফাইল থেকে প্রশ্ন অটো যোগ <input type="file" accept=".csv,.json,.txt" className="hidden" onChange={e=>importQuestions(e.target.files?.[0])}/></label></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">{[['শ্রেণি','১–১২'],['প্রশ্ন সংরক্ষিত',String(questions.length)],['নির্বাচিত',String(selected.length)],['প্রশ্নের ধরন','বহু ধরনের']].map(([a,b])=><div className="bg-white/10 rounded-xl p-3" key={a}><div className="text-xs text-blue-100">{a}</div><div className="font-bold text-xl">{b}</div></div>)}</div>
    </div>
    <div className="grid lg:grid-cols-[1fr_320px] gap-5">
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4"><h2 className="font-extrabold text-lg">প্রশ্ন ব্যাংক</h2><button onClick={()=>setShowForm(!showForm)} className="rounded-xl bg-blue-700 text-white px-4 py-2 text-sm font-bold inline-flex items-center gap-2"><Plus size={16}/> প্রশ্ন যোগ করুন</button></div>
        {importMessage && <p role="status" className="mb-3 rounded-lg bg-emerald-50 text-emerald-800 p-3 text-sm">{importMessage}</p>}<div className="grid sm:grid-cols-3 gap-3 mb-4">
          <select aria-label="শ্রেণি" value={grade} onChange={e=>{setGrade(e.target.value);setSelected([])}} className="border rounded-xl p-3 bg-white">{Array.from({length:12},(_,i)=><option value={String(i+1)} key={i}>শ্রেণি {i+1}</option>)}</select>
          <select aria-label="বিষয়" value={subject} onChange={e=>setSubject(e.target.value)} className="border rounded-xl p-3 bg-white">{['সব বিষয়','বাংলা','ইংরেজি','গণিত','বিজ্ঞান','বাংলাদেশ ও বিশ্বপরিচয়','ধর্ম','আইসিটি'].map(x=><option key={x}>{x}</option>)}</select>
          <div className="relative"><Search className="absolute left-3 top-3.5 text-slate-400" size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="প্রশ্ন বা অধ্যায় খুঁজুন" className="border rounded-xl p-3 pl-10 w-full"/></div>
        </div>
        {showForm && <div className="border border-blue-200 bg-blue-50 rounded-2xl p-4 mb-4 space-y-3"><h3 className="font-bold">নতুন প্রশ্ন সংরক্ষণ</h3><input value={draft.chapter} onChange={e=>setDraft({...draft,chapter:e.target.value})} placeholder="অধ্যায় / বিষয়বস্তু" className="w-full border rounded-lg p-2.5 bg-white"/><textarea value={draft.text} onChange={e=>setDraft({...draft,text:e.target.value})} placeholder="সম্পূর্ণ প্রশ্ন লিখুন" rows={3} className="w-full border rounded-lg p-2.5 bg-white"/><div className="grid grid-cols-2 sm:grid-cols-3 gap-2"><select className="border rounded-lg p-2 bg-white" value={draft.type} onChange={e=>setDraft({...draft,type:e.target.value})}>{['MCQ','সংক্ষিপ্ত','সৃজনশীল','শূন্যস্থান','সত্য/মিথ্যা','রচনামূলক','গাণিতিক সমস্যা'].map(x=><option>{x}</option>)}</select><select className="border rounded-lg p-2 bg-white" value={draft.difficulty} onChange={e=>setDraft({...draft,difficulty:e.target.value})}>{['সহজ','মাঝারি','কঠিন'].map(x=><option>{x}</option>)}</select><input type="number" min="1" value={draft.marks} onChange={e=>setDraft({...draft,marks:Number(e.target.value)})} className="border rounded-lg p-2 bg-white" aria-label="নম্বর"/></div><div className="flex gap-2"><button onClick={addQuestion} className="bg-blue-700 text-white rounded-lg px-4 py-2 font-bold">সংরক্ষণ</button><button onClick={()=>setShowForm(false)} className="border rounded-lg px-4 py-2">বাতিল</button></div></div>}
        {filtered.length===0 ? <div className="text-center border border-dashed rounded-2xl p-10 text-slate-500"><BookOpenCheck className="mx-auto mb-3 text-slate-300" size={36}/><p className="font-bold">এই শ্রেণি ও বিষয়ে এখনো কোনো প্রশ্ন সংরক্ষিত নেই।</p><p className="text-sm mt-1">প্রশ্ন যোগ করুন অথবা পরবর্তী ধাপে অনুমোদিত প্রশ্নপত্র/PDF থেকে প্রশ্ন আমদানির ব্যবস্থা যুক্ত হবে।</p></div> : <div className="space-y-3">{filtered.map((q,i)=><label key={q.id} className="flex gap-3 border rounded-xl p-3 hover:border-blue-300 cursor-pointer"><input type="checkbox" checked={selected.includes(q.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,q.id]:old.filter(id=>id!==q.id))} className="mt-1"/><span className="min-w-0 flex-1"><span className="text-xs text-slate-500">{q.chapter} • {q.type} • {q.difficulty} • {q.marks} নম্বর</span><span className="block text-sm font-medium mt-1">{i+1}. {q.text}</span></span><button type="button" title="মুছুন" onClick={e=>{e.preventDefault();persist(questions.filter(x=>x.id!==q.id));setSelected(old=>old.filter(id=>id!==q.id))}} className="text-red-500"><Trash2 size={16}/></button></label>)}</div>}
      </section>
      <aside className="bg-white border rounded-2xl p-4 sm:p-5 h-fit"><h2 className="font-extrabold text-lg mb-4">স্মার্ট প্রশ্নপত্র</h2><label className="text-sm text-slate-600">র‍্যান্ডমভাবে কতটি প্রশ্ন নেবেন?</label><input type="number" min="1" max="100" value={randomCount} onChange={e=>setRandomCount(Number(e.target.value))} className="w-full border rounded-xl p-3 mt-2 mb-3"/><button onClick={randomize} disabled={!filtered.length} className="w-full rounded-xl bg-indigo-700 disabled:bg-slate-300 text-white p-3 font-bold flex justify-center items-center gap-2"><Shuffle size={17}/> র‍্যান্ডম প্রশ্ন নির্বাচন</button><div className="mt-4 p-3 rounded-xl bg-slate-50"><div className="flex justify-between text-sm"><span>নির্বাচিত প্রশ্ন</span><b>{selected.length}টি</b></div><div className="flex justify-between text-sm mt-1"><span>মোট নম্বর</span><b>{selectedQuestions.reduce((n,q)=>n+q.marks,0)}</b></div></div><button onClick={()=>window.print()} disabled={!selected.length} className="w-full mt-3 rounded-xl border border-slate-300 p-3 font-bold disabled:opacity-40 flex justify-center items-center gap-2"><Printer size={17}/> প্রশ্নপত্র প্রিন্ট</button><button onClick={()=>setSelected([])} disabled={!selected.length} className="w-full mt-2 rounded-xl text-sm text-slate-500 p-2 disabled:opacity-40">নির্বাচন বাতিল</button><p className="text-xs text-slate-500 mt-4 leading-relaxed">CSV/JSON ফাইল থেকে প্রশ্ন স্বয়ংক্রিয়ভাবে যোগ এবং ডুপ্লিকেট বাদ দেওয়ার ব্যবস্থা যুক্ত হয়েছে। PDF/ছবি OCR ও অনলাইন উৎস যাচাইয়ের জন্য সার্ভারভিত্তিক আমদানি ব্যবস্থা পরবর্তী ধাপে যুক্ত হবে।</p></aside>
    </div>
    <div className="hidden print:block mt-8"><h2 className="text-center font-bold text-xl">{institution}</h2><h3 className="text-center font-bold text-lg">নির্বাচিত প্রশ্নপত্র • শ্রেণি {grade} • {subject}</h3>{selectedQuestions.map((q,i)=><p className="my-4" key={q.id}>{i+1}. {q.text} <span>({q.marks})</span></p>)}</div>
  </div></div>;
};
