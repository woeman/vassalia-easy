import { createFileRoute } from "@tanstack/react-router";
import { VassaliaEasy } from "@/components/vassalia/app";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <VassaliaEasy />;
}
