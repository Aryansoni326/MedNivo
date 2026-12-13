import React, { useState } from 'react';
import { Sparkles, Send, ChevronDown, ChevronUp } from 'lucide-react';
import { mednivoApi } from '../../api-client/mednivoApi';

interface PharmaAiAssistantWidgetProps {
  pharmacyId?: string;
}

const QUICK_PROMPTS = [
  'Which products are close to expiry?',
  'Which products are below reorder threshold?',
  'What is my current inventory value?',
  'Which medicines sold the most this month?',
];

export const PharmaAiAssistantWidget: React.FC<PharmaAiAssistantWidgetProps> = ({
  pharmacyId = 'branch_01',
}) => {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  if (!mednivoApi.getAccessToken()) return null;

  const ask = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setOpen(true);
    try {
      const resp = await mednivoApi.askPharmacyAssistant(pharmacyId, trimmed);
      setResult(resp);
    } catch (err: any) {
      setError(err?.message || 'Assistant query failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border border-purple-200/80 bg-[#FAF8FF] p-3 space-y-2">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between text-xs font-black text-purple-900 cursor-pointer"
      >
        <span className="inline-flex items-center space-x-1.5">
          <Sparkles className="w-4 h-4 text-purple-600" />
          <span>PharmaOS AI Assistant (Tenant-Isolated DB Grounded • {pharmacyId})</span>
        </span>
        {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {open && (
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map(q => (
              <button
                key={q}
                type="button"
                onClick={() => {
                  setQuestion(q);
                  void ask(q);
                }}
                className="px-2.5 py-1 rounded-full bg-white border border-purple-200 hover:bg-purple-50 text-[11px] font-semibold text-purple-800 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={e => {
              e.preventDefault();
              void ask(question);
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="Ask about expiry, low stock, inventory value, or sales..."
              className="flex-1 px-3 py-2 rounded-xl bg-white border border-purple-200 text-xs text-slate-900 focus:outline-none focus:border-purple-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center space-x-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loading ? '...' : 'Ask'}</span>
            </button>
          </form>

          {error && (
            <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2">
              {error}
            </p>
          )}

          {result && (
            <div className="rounded-xl bg-white border border-purple-100 p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-extrabold text-purple-700 uppercase">
                <span>Tool: {result.toolUsed}</span>
                <span>{result.mode}</span>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-slate-800">{result.answer}</pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
