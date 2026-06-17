'use client';
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Sparkles, Languages, Copy, Check } from 'lucide-react';

const CONTENT_TYPES = [
  { value: 'product_description', label: 'Mô tả sản phẩm / game' },
  { value: 'seo_meta', label: 'SEO meta description' },
  { value: 'promotion', label: 'Nội dung khuyến mãi' },
  { value: 'support_reply', label: 'Trả lời hỗ trợ' },
];

const LANG_OPTIONS = [
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'en', label: 'English' },
  { value: 'zh', label: '中文' },
  { value: 'th', label: 'ภาษาไทย' },
];

export default function AiPage() {
  const [tab, setTab] = useState<'generate' | 'translate'>('generate');
  const [prompt, setPrompt] = useState('');
  const [contentType, setContentType] = useState('product_description');
  const [srcText, setSrcText] = useState('');
  const [targetLang, setTargetLang] = useState('vi');
  const [result, setResult] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = useMutation({
    mutationFn: () => api.post<{ content: string }>('/api/v1/ai/generate', { prompt, type: contentType }),
    onSuccess: (data: { content: string }) => setResult(data.content),
  });

  const translate = useMutation({
    mutationFn: () => api.post<{ translated: string }>('/api/v1/ai/translate', { text: srcText, target_language: targetLang }),
    onSuccess: (data: { translated: string }) => setResult(data.translated),
  });

  const copy = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900">AI Tools</h1>

      <div className="flex gap-1 border-b border-slate-200">
        {(['generate', 'translate'] as const).map((t) => (
          <button key={t} onClick={() => { setTab(t); setResult(''); }} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>
            {t === 'generate' ? <><Sparkles size={14} className="inline mr-1.5" />Tạo nội dung</> : <><Languages size={14} className="inline mr-1.5" />Dịch thuật</>}
          </button>
        ))}
      </div>

      <Card className="space-y-4">
        {tab === 'generate' ? (
          <>
            <Select label="Loại nội dung" options={CONTENT_TYPES} value={contentType} onChange={(e) => setContentType(e.target.value)} />
            <Textarea
              label="Mô tả yêu cầu"
              placeholder="Viết mô tả cho game Mobile Legends với tone vui tươi, nhắm vào game thủ trẻ 15-25 tuổi..."
              rows={4}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
            <Button onClick={() => generate.mutate()} loading={generate.isPending} disabled={!prompt}>
              <Sparkles size={15} /> Tạo nội dung
            </Button>
          </>
        ) : (
          <>
            <Textarea
              label="Văn bản cần dịch"
              placeholder="Nhập văn bản tiếng Anh, Việt..."
              rows={5}
              value={srcText}
              onChange={(e) => setSrcText(e.target.value)}
            />
            <Select label="Ngôn ngữ đích" options={LANG_OPTIONS} value={targetLang} onChange={(e) => setTargetLang(e.target.value)} />
            <Button onClick={() => translate.mutate()} loading={translate.isPending} disabled={!srcText}>
              <Languages size={15} /> Dịch ngay
            </Button>
          </>
        )}

        {(generate.error || translate.error) && (
          <p className="text-sm text-red-600">{((generate.error || translate.error) as Error).message}</p>
        )}
      </Card>

      {result && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-slate-800">Kết quả</h2>
            <button onClick={copy} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700">
              {copied ? <><Check size={13} className="text-green-500" /> Đã copy</> : <><Copy size={13} /> Copy</>}
            </button>
          </div>
          <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{result}</p>
        </Card>
      )}
    </div>
  );
}
