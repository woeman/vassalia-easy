import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { VassaliaEasy } from "@/components/vassalia/app";
import "@/styles.css";

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <VassaliaEasy />
    </StrictMode>,
  );
}
