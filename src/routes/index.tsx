import { createFileRoute } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Sparkles,
  ArrowRight,
  Linkedin,
  Github,
  Mail,
  Heart,
  Loader2,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My English Assistant — AI Grammar, Fluency & Hinglish Helper" },
      {
        name: "description",
        content:
          "Speak or type in English or Hinglish. Get instant grammar correction, fluent rewrites, and easy Hinglish explanations. Built for Indian learners by Kunal Bairwa.",
      },
      { property: "og:title", content: "My English Assistant" },
      {
        property: "og:description",
        content: "AI-powered English tutor with voice input and Hinglish explanations.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <Landing />;
}

function Landing() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const handleStart = () => {
    setLoading(true);
    setTimeout(() => {
      navigate({ to: "/app" });
    }, 900);
  };

  if (loading) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center bg-background text-foreground">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 opacity-70"
          style={{ background: "var(--gradient-soft)" }}
        />
        <div
          className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl text-primary-foreground shadow-lg"
          style={{ background: "var(--gradient-hero)" }}
        >
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
        <p className="text-sm font-medium text-muted-foreground">
          Getting your assistant ready…
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* Decorative background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-70"
        style={{ background: "var(--gradient-soft)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 -right-32 -z-10 h-[28rem] w-[28rem] rounded-full blur-3xl opacity-40"
        style={{ background: "var(--gradient-hero)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 -left-32 -z-10 h-[28rem] w-[28rem] rounded-full blur-3xl opacity-30"
        style={{ background: "var(--gradient-hero)" }}
      />

      {/* Nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-2">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-primary-foreground shadow-md"
            style={{ background: "var(--gradient-hero)" }}
          >
            <Sparkles className="h-5 w-5" />
          </div>
          <span className="text-base font-semibold tracking-tight">My English Assistant</span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button size="sm" className="hidden sm:inline-flex" onClick={handleStart}>
            Open App <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto flex min-h-[calc(100vh-180px)] max-w-3xl flex-col items-center justify-center px-5 pb-16 pt-6 sm:pt-12">
        <section className="flex flex-col items-center text-center">
          <h1 className="max-w-3xl text-balance text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Speak better English,{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: "var(--gradient-hero)" }}
            >
              the Hinglish way
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-pretty text-base text-muted-foreground sm:text-lg">
            Type or speak. Get instant grammar fixes and fluent rewrites — explained in Hinglish.
          </p>

          <Button
            size="lg"
            onClick={handleStart}
            className="mt-8 h-12 px-7 text-base shadow-lg"
            style={{ background: "var(--gradient-hero)" }}
          >
            Get Started <ArrowRight className="ml-1 h-5 w-5" />
          </Button>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/60 bg-card/40 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-5 px-5 py-8 sm:flex-row">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            Made with <Heart className="h-4 w-4 fill-primary text-primary" /> by{" "}
            <span className="font-semibold text-foreground">Kunal Bairwa</span>
            <span className="hidden sm:inline">· All Rights Reserved</span>
          </p>

          <div className="flex items-center gap-2">
            <span className="mr-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Connect
            </span>
            <a
              href="https://www.linkedin.com/in/kunalbairwa07/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Linkedin className="h-4 w-4" />
            </a>
            <a
              href="https://github.com/Kunalbairwa07"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Github className="h-4 w-4" />
            </a>
            <a
              href="mailto:kunalbairwa.dev@gmail.com"
              aria-label="Email"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary"
            >
              <Mail className="h-4 w-4" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
