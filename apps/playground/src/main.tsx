import "@ui-sdk/core/web.css";
import "@fieldhouse/themes/styles.css";
import "@fieldhouse/fan/styles.css";
import "@fieldhouse/tokens/tokens.css";
import "./playground.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
