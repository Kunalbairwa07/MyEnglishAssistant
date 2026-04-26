import { createFileRoute } from "@tanstack/react-router";
import { EnglishAssistant } from "@/components/english-assistant";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: "My English Assistant — App" },
      {
        name: "description",
        content:
          "AI grammar correction, fluent rewrites, and Hindi/Hinglish to English translation with voice input.",
      },
    ],
  }),
  component: AppPage,
});

function AppPage() {
  return <EnglishAssistant />;
}