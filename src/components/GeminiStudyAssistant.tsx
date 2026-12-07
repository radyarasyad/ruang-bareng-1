import React, { useState } from 'react';

interface GeminiStudyAssistantProps {
  courseKode: string;
  courseNama: string;
  onApplyGeneratedPoll: (pollData: {
    pollQuestion: string;
    pollCodeSnippet?: string;
    pollOptions: string[];
    correctIndex: number;
  }) => void;
}

export function GeminiStudyAssistant({
  courseKode,
  courseNama,
  onApplyGeneratedPoll,
}: GeminiStudyAssistantProps) {
  const [activeTab, setActiveTab] = useState<'doc' | 'image' | 'tutor'>('tutor');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tab 1: Deep CS Tutor (gemini-4-carbon with ThinkingLevel.HIGH)
  const [tutorQuestion, setTutorQuestion] = useState('');
  const [tutorAnswer, setTutorAnswer] = useState<string | null>(null);

  // Tab 2: Document Analysis & Poll Generator (gemini-4-hydrogen)
  const [docSummary, setDocSummary] = useState<string[] | null>(null);
  const [generatedPoll, setGeneratedPoll] = useState<{
    pollQuestion: string;
    pollCodeSnippet?: string;
    pollOptions: string[];
    correctIndex: number;
  } | null>(null);
  const [docFileName, setDocFileName] = useState<string>('');

  // Tab 3: Whiteboard / Lecture Notes Photo Analysis (gemini-4-neon)
  const [imageExplanation, setImageExplanation] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>('');

  const fileToBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleAskDeepTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorQuestion.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/deep-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: tutorQuestion,
          courseNama: `${courseKode} ${courseNama}`,
          topic: 'Feynman Teach-Back & Kompleksitas Algoritma',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memproses pertanyaan');
      setTutorAnswer(data.answer);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan');
    } finally {
      setLoading(false);
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocFileName(file.name);
    setLoading(true);
    setErrorMsg(null);
    try {
      const base64Data = await fileToBase64(file);
      const res = await fetch('/api/ai/analyze-doc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data,
          mimeType: file.type || 'application/pdf',
          fileName: file.name,
          courseNama: `${courseKode} ${courseNama}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menganalisis dokumen');
      setDocSummary(data.analysis?.ringkasan || []);
      if (data.analysis?.pollQuestion && Array.isArray(data.analysis?.pollOptions)) {
        setGeneratedPoll({
          pollQuestion: data.analysis.pollQuestion,
          pollCodeSnippet: data.analysis.pollCodeSnippet || '',
          pollOptions: data.analysis.pollOptions,
          correctIndex: Number(data.analysis.correctIndex || 0),
        });
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menganalisis dokumen');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFileName(file.name);
    setLoading(true);
    setErrorMsg(null);
    try {
      const base64Data = await fileToBase64(file);
      const res = await fetch('/api/ai/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          base64Data,
          mimeType: file.type || 'image/png',
          promptText: `Analisis foto papan tulis / catatan kuliah ${courseNama} (${courseKode}) Fasilkom UI ini dan jelaskan langkah utamanya dalam Bahasa Indonesia.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menganalisis gambar');
      setImageExplanation(data.explanation);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menganalisis gambar');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <span className="font-label text-label-md text-navy block">
            Asisten Belajar Kolaboratif
          </span>
          <h3 className="font-headline font-bold text-base text-navy">
            Bedah Materi, Catatan Papan Tulis &amp; Generator Concept Poll
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1 bg-ivory p-1 rounded-lg border border-light-outline-variant">
          <button
            type="button"
            onClick={() => setActiveTab('tutor')}
            className={`px-2.5 py-1.5 rounded-md font-label text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'tutor'
                ? 'bg-navy text-ivory'
                : 'text-light-on-surface-variant hover:text-navy'
            }`}
          >
            Deep CS Tutor
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('doc')}
            className={`px-2.5 py-1.5 rounded-md font-label text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'doc'
                ? 'bg-navy text-ivory'
                : 'text-light-on-surface-variant hover:text-navy'
            }`}
          >
            Slide/PDF ke Poll
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('image')}
            className={`px-2.5 py-1.5 rounded-md font-label text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'image'
                ? 'bg-navy text-ivory'
                : 'text-light-on-surface-variant hover:text-navy'
            }`}
          >
            Foto Papan Tulis
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-3 p-3 rounded-lg bg-light-error-container text-light-on-error-container text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {activeTab === 'tutor' && (
        <div>
          <form onSubmit={handleAskDeepTutor} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={tutorQuestion}
              onChange={(e) => setTutorQuestion(e.target.value)}
              placeholder="Tanyakan pembuktian algoritma, struktur data, atau konsep kuliah..."
              className="flex-1 min-h-[42px] px-3 py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-xs font-body text-light-on-surface focus:outline-hidden focus:border-navy"
            />
            <button
              type="submit"
              disabled={loading || !tutorQuestion.trim()}
              className="px-4 py-2 min-h-[42px] rounded-md bg-navy text-ivory font-label text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50 shrink-0"
            >
              {loading ? 'Menganalisis...' : 'Bedah Konsep'}
            </button>
          </form>
          {tutorAnswer && (
            <div className="mt-3 p-3.5 rounded-lg bg-light-surface border border-light-surface-high text-xs text-light-on-surface whitespace-pre-wrap leading-relaxed">
              {tutorAnswer}
            </div>
          )}
        </div>
      )}

      {activeTab === 'doc' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-light-surface border border-dashed border-light-outline-variant">
            <div>
              <p className="text-xs font-semibold text-light-on-surface">
                Unggah Slide Kuliah / Modul Praktikum (.pdf, .docx, .pptx, .xlsx)
              </p>
              <p className="text-[11px] text-light-on-surface-variant mt-0.5">
                Otomatis merangkum 3 poin inti & membuat soal Concept Poll untuk ruang belajar ini.
              </p>
              {docFileName && (
                <p className="font-mono text-[11px] text-light-primary mt-1">
                  File: {docFileName}
                </p>
              )}
            </div>
            <label className="px-3.5 py-2 rounded-md bg-navy text-ivory font-label text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer">
              {loading ? 'Memproses...' : 'Pilih Dokumen'}
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,application/pdf"
                onChange={handleDocUpload}
                className="hidden"
              />
            </label>
          </div>

          {docSummary && docSummary.length > 0 && (
            <div className="mt-3 p-3.5 rounded-lg bg-light-surface border border-light-surface-high">
              <p className="font-bold text-xs text-light-on-surface mb-1.5">
                Ringkasan Materi:
              </p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-light-on-surface-variant">
                {docSummary.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
              {generatedPoll && (
                <div className="mt-3 pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-light-primary">
                    Soal Poll Terbuat: &ldquo;{generatedPoll.pollQuestion}&rdquo;
                  </span>
                  <button
                    type="button"
                    onClick={() => onApplyGeneratedPoll(generatedPoll)}
                    className="px-3 py-1.5 rounded-lg bg-semantic-success text-white text-xs font-semibold cursor-pointer shrink-0"
                  >
                    Terapkan ke Concept Poll Live
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'image' && (
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-lg bg-light-surface border border-dashed border-light-outline-variant">
            <div>
              <p className="text-xs font-semibold text-light-on-surface">
                Unggah Foto Papan Tulis Gedbarbar / Catatan Tangan (.png, .jpg, .webp)
              </p>
              <p className="text-[11px] text-light-on-surface-variant mt-0.5">
                Mengekstrak coretan algoritma atau rumus dari papan tulis diskusi kelompok.
              </p>
              {imageFileName && (
                <p className="font-mono text-[11px] text-light-primary mt-1">
                  Foto: {imageFileName}
                </p>
              )}
            </div>
            <label className="px-3.5 py-2 rounded-md bg-navy text-ivory font-label text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer">
              {loading ? 'Memproses...' : 'Pilih Foto Catatan'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>
          {imageExplanation && (
            <div className="mt-3 p-3.5 rounded-lg bg-light-surface border border-light-surface-high text-xs text-light-on-surface whitespace-pre-wrap leading-relaxed">
              {imageExplanation}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
