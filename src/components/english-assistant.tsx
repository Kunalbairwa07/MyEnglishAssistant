import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Mic, MicOff, Send, Sparkles, Copy, Check, Trash2, Loader2, Lightbulb, Languages, Wand2, BookOpen, ArrowRightLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Toaster } from "@/components/ui/sonner";
import { correctSentence, type CorrectionResult } from "@/utils/correct.functions";
import { ThemeToggle } from "@/components/theme-toggle";

type HistoryItem = {
  id: string;
  input: string;
  result: CorrectionResult;
  ts: number;
  mode?: Mode;
};

type Mode = "correct" | "translate";

const STORAGE_KEY = "mea_history_v1";

// Minimal Web Speech API typings
type SR = {
  start: () => void;
  stop: () => void;
  abort: () => void;
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecognition(): (new () => SR) | null {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function normalizeTranscript(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function mergeTranscriptParts(parts: string[]) {
  let merged = "";

  for (const rawPart of parts) {
    const part = normalizeTranscript(rawPart);
    if (!part) continue;
    if (!merged) {
      merged = part;
      continue;
    }
    if (merged === part || merged.endsWith(part) || merged.includes(part)) {
      continue;
    }
    if (part.startsWith(merged)) {
      merged = part;
      continue;
    }

    let overlap = 0;
    const maxOverlap = Math.min(merged.length, part.length);
    for (let i = maxOverlap; i > 0; i--) {
      if (merged.slice(-i) === part.slice(0, i)) {
        overlap = i;
        break;
      }
    }

    merged = overlap > 0 ? `${merged}${part.slice(overlap)}` : `${merged} ${part}`;
  }

  return normalizeTranscript(merged);
}

export function EnglishAssistant() {
  const correct = useServerFn(correctSentence);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CorrectionResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [listening, setListening] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<Mode>("correct");
  const recognitionRef = useRef<SR | null>(null);
  const finalTextRef = useRef<string>("");
  const transcriptRef = useRef<string>("");

  // Load history
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setHistory(JSON.parse(raw));
    } catch {}
  }, []);

  // Persist history
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, 20)));
    } catch {}
  }, [history]);

  const handleSubmit = async (sentence?: string) => {
    const value = (sentence ?? text).trim();
    if (!value) {
      toast.error("Please type or speak a sentence first.");
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await correct({ data: { sentence: value, mode } });
      setResult(res);
      setHistory((prev) => [
        { id: crypto.randomUUID(), input: value, result: res, ts: Date.now(), mode },
        ...prev,
      ].slice(0, 20));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Something went wrong.";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const toggleMic = () => {
    const SRClass = getSpeechRecognition();
    if (!SRClass) {
      toast.error("Voice input is not supported in this browser. Try Chrome.");
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const rec = new SRClass();
    rec.lang = mode === "translate" ? "hi-IN" : "en-IN";
    rec.interimResults = true;
    rec.continuous = false;
    finalTextRef.current = "";
    transcriptRef.current = "";
    rec.onresult = (e: any) => {
      const finalParts: string[] = [];
      const interimParts: string[] = [];

      for (let i = 0; i < e.results.length; i++) {
        const transcript = e.results[i][0]?.transcript;
        if (!transcript) continue;
        if (e.results[i].isFinal) finalParts.push(transcript);
        else interimParts.push(transcript);
      }

      const finalText = mergeTranscriptParts(finalParts);
      const interim = mergeTranscriptParts(interimParts);
      const fullTranscript = mergeTranscriptParts([finalText, interim]);

      finalTextRef.current = finalText;
      transcriptRef.current = fullTranscript;
      setText(fullTranscript);
    };
    rec.onerror = (e: any) => {
      const code = e?.error || "unknown";
      if (code === "no-speech" || code === "aborted") {
        // benign — ignore
      } else if (code === "not-allowed" || code === "service-not-allowed") {
        toast.error("Microphone permission denied. Please allow mic access in your browser settings.");
      } else if (code === "network") {
        toast.error(
          "Voice recognition is blocked in this preview. Open the published app (or a new tab) to use the mic.",
          { duration: 6000 }
        );
      } else if (code === "audio-capture") {
        toast.error("No microphone found. Please connect a mic and try again.");
      } else {
        toast.error(`Mic error: ${code}`);
      }
      setListening(false);
    };
    rec.onend = () => {
      setListening(false);
      const final = (finalTextRef.current || transcriptRef.current).trim();
      if (final) {
        handleSubmit(final);
      }
    };
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const copyCorrected = async () => {
    if (!result?.corrected) return;
    await navigator.clipboard.writeText(result.corrected);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  const clearHistory = () => {
    setHistory([]);
    toast.success("History cleared");
  };

  return (
    <div className="min-h-screen" style={{ background: "var(--gradient-soft)" }}>
      <Toaster richColors position="top-center" />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <div className="mb-2 flex justify-end">
          <ThemeToggle />
        </div>
        {/* Hero */}
        <header className="mb-8 text-center">
          <div
            className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl text-primary-foreground shadow-lg"
            style={{ background: "var(--gradient-hero)", boxShadow: "var(--shadow-glow)" }}
          >
            <Sparkles className="h-7 w-7" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            My English Assistant
          </h1>
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            Correct grammar, improve fluency, and learn with simple Hinglish explanations.
          </p>
        </header>

        {/* Input card */}
        <Card
          className="border-border/60 p-4 sm:p-6"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          {/* Mode Toggle */}
          <div className="mb-3 flex items-center gap-1 rounded-full bg-muted/60 p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setMode("correct")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 transition ${
                mode === "correct"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-pressed={mode === "correct"}
            >
              <BookOpen className="h-3.5 w-3.5" />
              Correct English
            </button>
            <button
              type="button"
              onClick={() => setMode("translate")}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 transition ${
                mode === "translate"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-pressed={mode === "translate"}
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Hindi/Hinglish → English
            </button>
          </div>

          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              mode === "translate"
                ? "Type or speak in Hindi/Hinglish…  e.g. 'Mujhe kal market jana hai' or 'मुझे कल मार्केट जाना है'"
                : "Type or speak a sentence in English…  e.g. 'I am going to market for buy vegetables.'"
            }
            className="min-h-[110px] resize-none border-0 bg-transparent text-base shadow-none focus-visible:ring-0"
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) handleSubmit();
            }}
          />
          <div className="mt-3 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant={listening ? "destructive" : "secondary"}
              size="icon"
              onClick={toggleMic}
              aria-label={listening ? "Stop recording" : "Start voice input"}
              className="rounded-full"
            >
              {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
            </Button>
            <div className="flex items-center gap-2">
              <span className="hidden text-xs text-muted-foreground sm:inline">⌘/Ctrl + Enter</span>
              <Button
                onClick={() => handleSubmit()}
                disabled={loading || !text.trim()}
                className="rounded-full px-5 text-primary-foreground"
                style={{ background: "var(--gradient-hero)" }}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {mode === "translate" ? "Translating…" : "Correcting…"}
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    {mode === "translate" ? "Translate" : "Correct"}
                  </>
                )}
              </Button>
            </div>
          </div>
          {listening && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-primary">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary"></span>
              </span>
              Listening… tap mic again to stop & correct
            </div>
          )}
        </Card>

        {/* Result */}
        {result && (
          <div className="mt-6 space-y-4">
            {/* Corrected */}
            <Card className="border-success/30 bg-success/5 p-5" style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="mb-2 flex items-center justify-between">
                <Badge className="bg-success text-success-foreground hover:bg-success">
                  ✅ Corrected
                </Badge>
                <Button variant="ghost" size="sm" onClick={copyCorrected}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-lg font-medium text-foreground">{result.corrected}</p>
              {result.errors?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {result.errors.map((er, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-full bg-background px-3 py-1 text-xs text-muted-foreground ring-1 ring-border"
                    >
                      <span className="text-destructive line-through">{er.wrong}</span>
                      <span>→</span>
                      <span className="font-medium text-success">{er.right}</span>
                    </span>
                  ))}
                </div>
              )}
            </Card>

            {/* Alternatives */}
            <Card className="p-5" style={{ boxShadow: "var(--shadow-card)" }}>
              <div className="mb-3 flex items-center gap-2">
                <Wand2 className="h-4 w-4 text-primary" />
                <h3 className="font-semibold">Improved versions</h3>
              </div>
              <ul className="space-y-2">
                {result.alternatives.map((alt, i) => (
                  <li
                    key={i}
                    className="rounded-lg bg-muted/60 px-4 py-3 text-sm text-foreground"
                  >
                    {alt}
                  </li>
                ))}
              </ul>
            </Card>

            {/* Explanation + Hinglish */}
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="p-5" style={{ boxShadow: "var(--shadow-card)" }}>
                <div className="mb-2 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold">Explanation</h3>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {result.explanation}
                </p>
              </Card>
              <Card className="p-5" style={{ boxShadow: "var(--shadow-card)" }}>
                <div className="mb-2 flex items-center gap-2">
                  <Languages className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold">Hinglish</h3>
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {result.hinglish}
                </p>
              </Card>
            </div>

            {/* Tip */}
            {result.tip && (
              <Card
                className="flex items-start gap-3 border-accent/40 bg-accent/30 p-4"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <Lightbulb className="mt-0.5 h-5 w-5 flex-shrink-0 text-accent-foreground" />
                <p className="text-sm text-accent-foreground">
                  <span className="font-semibold">Tip: </span>
                  {result.tip}
                </p>
              </Card>
            )}
          </div>
        )}

        {/* History */}
        {history.length > 0 && (
          <section className="mt-10">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                Recent
              </h2>
              <Button variant="ghost" size="sm" onClick={clearHistory}>
                <Trash2 className="mr-1 h-4 w-4" />
                Clear
              </Button>
            </div>
            <ul className="space-y-2">
              {history.map((h) => (
                <li key={h.id}>
                  <button
                    onClick={() => {
                      setText(h.input);
                      setResult(h.result);
                      if (h.mode) setMode(h.mode);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="w-full rounded-lg border border-border/60 bg-card p-3 text-left text-sm transition hover:border-primary/40 hover:bg-muted/40"
                  >
                    <p className="truncate text-muted-foreground">{h.input}</p>
                    <p className="mt-1 truncate font-medium text-foreground">
                      → {h.result.corrected}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-12 text-center text-xs text-muted-foreground">
          Built for daily English practice • All Rights Reserved By Kunal Bairwa
        </footer>
      </div>
    </div>
  );
}