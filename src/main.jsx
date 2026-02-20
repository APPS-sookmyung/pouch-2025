import React from "react";
import ReactDOM from "react-dom/client";  
import { BrowserRouter, Routes, Route } from "react-router-dom";

import App from "./App.jsx";
import Home from "./app/routes/Home.jsx"; // 또는 Home.jsx (네 파일명으로)
import Pouch from "./app/routes/Pouch.jsx";
import Inventory from "./app/routes/Inventory.jsx";
import MakeupLog from "./app/routes/MakeupLog.jsx";
import SkincareLog from "./app/routes/SkincareLog.jsx";

import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<App />}>
        <Route index element={<Home />} />
        <Route path="pouch" element={<Pouch />} />
        <Route path="inventory/:cat?" element={<Inventory />} />
        <Route path="makeup-log" element={<MakeupLog />} />
        <Route path="skincare-log" element={<SkincareLog />} />
      </Route>
    </Routes>
  </BrowserRouter>
);