// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter } from "react-router-dom"; // ✅ use HashRouter instead of BrowserRouter
import App from "./App.jsx";
import "./index.css"; // ✅ ensure your CSS is bundled

ReactDOM.createRoot(document.getElementById("root")).render(
  <HashRouter>
    <App />
  </HashRouter>
);
