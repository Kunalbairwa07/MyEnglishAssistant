import { createFileRoute } from "@tanstack/react-router";
import { EnglishAssistant } from "@/components/english-assistant";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "My English Assistant — AI Grammar & Fluency Helper" },
      {
        name: "description",
        content:
          "Improve your English with AI: grammar correction, fluent rewrites, and Hinglish explanations. Built for Indian learners.",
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
  return <EnglishAssistant />;
}
