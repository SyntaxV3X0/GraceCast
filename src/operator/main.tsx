import { createRoot } from "react-dom/client";
import { App } from "./App";
import { SanctuaryProvider } from "./store";
import "../styles/tokens.css";
import "../styles/operator.css";
import "../styles/slide.css";

createRoot(document.getElementById("root")!).render(
  <SanctuaryProvider>
    <App />
  </SanctuaryProvider>,
);
