import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./components/App.jsx";
import { ErrorBoundary } from "./components/ErrorBoundary.jsx";
import "./styles/app.css";

createRoot(document.getElementById("root")).render(
  React.createElement(ErrorBoundary, null, React.createElement(App)),
);
