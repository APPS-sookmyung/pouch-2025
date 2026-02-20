// src/app/routes/Pouch.jsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAll, del as dbDel } from "../../lib/db.js";

const CATS = [
  { key: "all", label: "All" },
  { key: "base", label: "Base" },
  { key: "eye", label: "Eyes" },
  { key: "cheek", label: "Blush" },
  { key: "lip", label: "Lips" },
  { key: "skincare", label: "Skincare" },
];

const PALETTE = [
  { key: "any", label: "ANY", hex: null },
  { key: "red", label: "Red", hex: "#e74c3c" },
  { key: "orange", label: "Org", hex: "#e67e22" },
  { key: "yellow", label: "Yel", hex: "#f1c40f" },
  { key: "green", label: "Grn", hex: "#2ecc71" },
  { key: "teal", label: "Teal", hex: "#1abc9c" },
  { key: "blue", label: "Blue", hex: "#3498db" },
  { key: "purple", label: "Purp", hex: "#9b59b6" },
  { key: "pink", label: "Pink", hex: "#ff6fa9" },
  { key: "brown", label: "Brwn", hex: "#8e5a3c" },
  { key: "neutral", label: "Ntrl", hex: "#bdbdbd" },
];

export default function Pouch() {
  const navigate = useNavigate();

  const [active, setActive] = useState("all");
  const [variants, setVars] = useState([]);
  const [q, setQ] = useState("");
  const [colorKey, setColorKey] = useState("any");
  const [tol, setTol] = useState(25);

  // 뒤로가기
  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  // 탭 배열
  const TABS = CATS.some((c) => c.key === "skincare")
    ? CATS
    : [...CATS, { key: "skincare", label: "Skincare" }];

  useEffect(() => {
    (async () => {
      const rows = await getAll("variants");
      rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      setVars(rows);
    })();
  }, []);

  async function handleDelete(id) {
    if (!confirm("이 아이템을 삭제할까요?")) return;
    await dbDel("variants", id);
    setVars((prev) => prev.filter((v) => v.id !== id));
  }

  // 목록 필터링
  const list = useMemo(() => {
    const norm = (s = "") => s.toString().toLowerCase().trim();
    const nq = norm(q);

    return variants.filter((v) => {
      const inCat = active === "all" ? true : (v.category || "base") === active;
      if (!inCat) return false;

      if (nq) {
        const hay = `${v.brand || ""} ${v.name || ""} ${v.shade || ""} ${v.ingredients || ""}`.toLowerCase();
        if (!hay.includes(nq)) return false;
      }

      // 스킨케어 탭은 색상 필터 제외
      if (active === "skincare") return true;

      if (colorKey !== "any") {
        const hex = (v.colorHex || "").toString();
        if (!/^#?[0-9a-f]{6}$/i.test(hex.replace("#", ""))) return false;
        const hsl = hexToHsl(hex);
        const target = bucketCenter(colorKey);
        const d = hslDistance(hsl, target);
        return d <= tol;
      }

      return true;
    });
  }, [variants, active, q, colorKey, tol]);

  // 색상 프리뷰(스킨케어 탭이면 비활성)
  const dataHueKeys = useMemo(() => {
    if (active === "skincare") return [];
    const set = new Set();
    variants.forEach((v) => {
      const hex = v.colorHex;
      if (!hex) return;
      try {
        const { h } = hexToHsl(hex);
        set.add(hueToKey(h));
      } catch {}
    });
    return PALETTE.filter((p) => p.key !== "any" && set.has(p.key)).map((p) => p.key);
  }, [variants, active]);

  return (
    <section className="page pouch-page">
      {/* 상단 헤더 */}
      <div className="section-head">
        <div>
          <h2 className="section-title">My Pouch</h2>
          <div className="muted">탭/검색{active !== "skincare" && "/색상칩"}으로 빠르게 찾기</div>
        </div>
      </div>

      {/*  Sticky Toolbar */}
      <div className="pouch-toolbar">
        {/* 탭 + 검색 */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr minmax(240px, 320px)",
            gap: 12,
            alignItems: "center",
          }}
        >
          <div className="pouch-tabs">
            {TABS.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setActive(c.key)}
                className={`pill${active === c.key ? " active" : ""}`}
                style={{ cursor: "pointer", border: "none" }}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="pouch-search">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={
                active === "skincare"
                  ? "브랜드/제품명/성분 검색…"
                  : "브랜드/제품명/쉐이드 검색…"
              }
            />
            {q && (
              <button className="clear" onClick={() => setQ("")} aria-label="검색어 지우기">
                ✕
              </button>
            )}
          </div>
        </div>

        {/* 색상칩/유사도 — 스킨케어 탭이면 숨김 */}
        {active !== "skincare" && (
          <div className="pouch-filters">
            <button
              className={`swatch-btn ${colorKey === "any" ? "on" : ""}`}
              onClick={() => setColorKey("any")}
              title="모든 색상"
              type="button"
            >
              <span className="ring">ALL</span>
            </button>

            {dataHueKeys.map((k) => {
              const hex = PALETTE.find((p) => p.key === k)?.hex;
              return (
                <button
                  key={k}
                  className={`swatch-btn ${colorKey === k ? "on" : ""}`}
                  onClick={() => setColorKey(k)}
                  title={k}
                  type="button"
                >
                  <span className="dot" style={{ background: hex }} />
                </button>
              );
            })}

            <details>
              <summary className="muted" style={{ cursor: "pointer" }}>
                전체 팔레트
              </summary>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                {PALETTE.filter((p) => p.key !== "any").map((p) => (
                  <button
                    key={p.key}
                    className={`swatch-btn ${colorKey === p.key ? "on" : ""}`}
                    onClick={() => setColorKey(p.key)}
                    title={p.label}
                    type="button"
                  >
                    <span className="dot" style={{ background: p.hex }} />
                  </button>
                ))}
              </div>
            </details>

            <div className="tolerance">
              <input
                type="range"
                min="5"
                max="50"
                step="1"
                value={tol}
                onChange={(e) => setTol(parseInt(e.target.value || "25", 10))}
              />
              <small className="muted">유사도 {tol}</small>
            </div>
          </div>
        )}
      </div>

      {/* 결과 */}
      {list.length === 0 ? (
        <div className="muted" style={{ padding: "18px 8px" }}>
          검색/필터에 맞는 제품이 없어요.
        </div>
      ) : (
        <div className="pouch-grid">
          {list.map((v) => (
            <article key={v.id} className="card" style={{ position: "relative" }}>
              <button
                className="card-del"
                type="button"
                onClick={() => handleDelete(v.id)}
                aria-label="삭제"
                title="삭제"
              >
                🗑️
              </button>

              {v.category === "skincare" ? (
                <>
                  {v.thumb && (
                    <img src={v.thumb} alt="" style={{ width: "100%", borderRadius: 12 }} />
                  )}
                  <div style={{ fontWeight: 900, fontSize: 14 }}>
                    {v.brand} · {v.name}
                  </div>
                  <div style={{ color: "#666", fontSize: 12 }}>
                    {v.ingredients
                      ? v.ingredients
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 3)
                          .join(", ")
                      : "성분 없음"}{" "}
                    · Skincare
                  </div>
                </>
              ) : (
                <>
                  <div className="swatch" style={{ background: v.colorHex || "#ccc" }} />
                  <div style={{ fontWeight: 900, fontSize: 14 }}>
                    {v.brand} · {v.name}
                  </div>
                  <div style={{ color: "#666", fontSize: 12 }}>
                    {v.shade || "-"} · {toLabel(v.category || "base")}
                  </div>
                </>
              )}
            </article>
          ))}
        </div>
      )}

      {/* 하단바(중앙) */}
      <div className="pouch-dock">
        <button className="pouch-back" type="button" onClick={goBack}>
          ← 뒤로가기
        </button>
        <Link className="pouch-add" to="/inventory" title="인벤토리 등록" aria-label="인벤토리 등록">
          추가하기
        </Link>
      </div>
    </section>
  );
}

/* ===== helper ===== */
function toLabel(key) {
  return (
    { base: "Base", lip: "Lips", eye: "Eyes", cheek: "Blush", skincare: "Skincare", etc: "Etc" }[key] ||
    key
  );
}

function hexToHsl(hex) {
  const s = hex.replace("#", "").toLowerCase();
  const r = parseInt(s.slice(0, 2), 16) / 255;
  const g = parseInt(s.slice(2, 4), 16) / 255;
  const b = parseInt(s.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h,
    l = (max + min) / 2;
  const d = max - min;
  let sL = 0;

  if (d !== 0) {
    sL = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = 60 * (((g - b) / d) % 6);
        break;
      case g:
        h = 60 * ((b - r) / d + 2);
        break;
      case b:
        h = 60 * ((r - g) / d + 4);
        break;
    }
  } else {
    h = 0;
  }

  if (h < 0) h += 360;
  return { h, s: sL * 100, l: l * 100 };
}

function bucketCenter(key) {
  const map = {
    red: 0,
    orange: 25,
    yellow: 55,
    green: 130,
    teal: 165,
    blue: 210,
    purple: 275,
    pink: 330,
    brown: 30,
    neutral: null,
  };
  const h = map[key];
  if (key === "neutral") return { h: 0, s: 5, l: 65 };
  return { h, s: 65, l: 55 };
}

function hueToKey(h) {
  const hue = ((h % 360) + 360) % 360;
  if (hue >= 345 || hue < 10) return "red";
  if (hue < 40) return "orange";
  if (hue < 70) return "yellow";
  if (hue < 150) return "green";
  if (hue < 185) return "teal";
  if (hue < 235) return "blue";
  if (hue < 305) return "purple";
  if (hue < 345) return "pink";
  return "red";
}

function hslDistance(a, b) {
  if (b == null) return 0;
  const dh = Math.min(Math.abs(a.h - b.h), 360 - Math.abs(a.h - b.h));
  const ds = Math.abs(a.s - b.s);
  const dl = Math.abs(a.l - b.l);
  return Math.sqrt((dh * 0.9) ** 2 + (ds * 0.5) ** 2 + (dl * 0.5) ** 2);
}