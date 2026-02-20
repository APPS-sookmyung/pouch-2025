// src/app/routes/Home.jsx
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getAll } from "../../lib/db.js";

const outcomeLabel = (v) => (v === 1 ? "좋음" : v === 0 ? "보통" : "나쁨");

export default function Home() {
  // 홈 전용 흰 배경
  useEffect(() => {
    const prevBg = document.body.style.background;
    document.body.style.background = "#ffffff";
    return () => {
      document.body.style.background = prevBg;
    };
  }, []);

  const [tab, setTab] = useState("makeup"); // makeup | skincare
  const [variants, setVariants] = useState([]);
  const [looks, setLooks] = useState([]);
  const [slogs, setSlogs] = useState([]);

  useEffect(() => {
    (async () => {
      const [vs, ls, ss] = await Promise.all([
        getAll("variants"),
        getAll("looks"),
        getAll("synergy_logs"),
      ]);
      vs.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      ls.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      ss.sort((a, b) => (b.date ?? b.createdAt ?? 0) - (a.date ?? a.createdAt ?? 0));

      setVariants(vs);
      setLooks(ls);
      setSlogs(ss);
    })();
  }, []);

  const vById = useMemo(() => {
    const m = new Map();
    variants.forEach((v) => m.set(v.id, v));
    return m;
  }, [variants]);

  // 메이크업 추천(최근 사용 + outcome 가중치)
  const makeupRecs = useMemo(() => {
    // 최근 60개만 사용(너무 크면 느려짐)
    const recent = looks.slice(0, 60);

    // 조합키(정렬된 variantIds)별 점수
    const map = new Map();

    for (const l of recent) {
      const ids = Array.isArray(l.variantIds) ? l.variantIds.filter(Boolean) : [];
      if (ids.length === 0) continue;

      const key = ids.slice().sort().join("|");
      const out = typeof l.outcome === "number" ? l.outcome : 1;

      // 가중치: 좋음 +3, 보통 +2, 나쁨 +1
      const w = out === 1 ? 3 : out === 0 ? 2 : 1;

      const prev = map.get(key) || { key, ids: key.split("|"), count: 0, score: 0, lastAt: 0 };
      prev.count += 1;
      prev.score += w;
      prev.lastAt = Math.max(prev.lastAt, l.createdAt ?? 0);
      map.set(key, prev);
    }

    const arr = [...map.values()]
      .sort((a, b) => (b.score - a.score) || (b.count - a.count) || (b.lastAt - a.lastAt))
      .slice(0, 3);

    // 보기 좋게 라벨 구성
    return arr.map((r) => {
      const items = r.ids.map((id) => vById.get(id)).filter(Boolean);
      const title =
        items.length > 0
          ? `${items[0].brand || ""} ${items[0].name || ""}${items.length > 1 ? ` 외 ${items.length - 1}개` : ""}`.trim()
          : "조합";

      return { ...r, title, items };
    });
  }, [looks, vById]);

  // 스킨케어 추천(제품/성분 + outcome 가중치)
  const skincareRecs = useMemo(() => {
    const recent = slogs.slice(0, 80);

    // 제품 추천: context.variantId 기반
    const pMap = new Map();
    // 성분 추천: ingredientIds 기반
    const iMap = new Map();

    for (const l of recent) {
      const out = typeof l.outcome === "number" ? l.outcome : 1;
      const w = out === 1 ? 3 : out === 0 ? 2 : 1;

      const vid = l?.context?.variantId;
      if (vid) {
        const prev = pMap.get(vid) || { id: vid, score: 0, count: 0, lastAt: 0 };
        prev.score += w;
        prev.count += 1;
        prev.lastAt = Math.max(prev.lastAt, l.date ?? l.createdAt ?? 0);
        pMap.set(vid, prev);
      }

      const ing = Array.isArray(l.ingredientIds) ? l.ingredientIds : [];
      for (const name of ing) {
        const k = String(name || "").trim();
        if (!k) continue;
        const prev = iMap.get(k) || { name: k, score: 0, count: 0, lastAt: 0 };
        prev.score += w;
        prev.count += 1;
        prev.lastAt = Math.max(prev.lastAt, l.date ?? l.createdAt ?? 0);
        iMap.set(k, prev);
      }
    }

    const topProducts = [...pMap.values()]
      .sort((a, b) => (b.score - a.score) || (b.count - a.count) || (b.lastAt - a.lastAt))
      .slice(0, 3)
      .map((x) => {
        const v = vById.get(x.id);
        return {
          ...x,
          label: v ? `${v.brand || ""} ${v.name || ""}`.trim() : `제품(${x.id})`,
        };
      });

    const topIngredients = [...iMap.values()]
      .sort((a, b) => (b.score - a.score) || (b.count - a.count) || (b.lastAt - a.lastAt))
      .slice(0, 6);

    return { topProducts, topIngredients };
  }, [slogs, vById]);

  return (
    <section className="home-hero">
      <div className="home-card">
        {/* 왼쪽 메인 */}
        <div className="home-main">
          <span className="home-chip">✨ My beauty Shelf</span>
          <h1 className="home-heading">
            내 화장품을 <span>한 번에 정리</span>하고,
            <br />
            오늘의 기록을 남겨요.
          </h1>
          <p className="home-sub">
            파우치 / 메이크업 / 스킨케어 로그를 한 곳에서 관리하고,
            <br />
            최근 기록 기반으로 자동 추천까지 받아보세요 💗
          </p>

          <nav className="home-actions">
            <Link className="home-btn home-btn--primary" to="/pouch">
              <span className="home-btn-icon">👜</span>
              <div className="home-btn-text">
                <strong>My Pouch</strong>
                <span>지금 쓰는 화장품을 한눈에 정리</span>
              </div>
            </Link>

            <Link className="home-btn" to="/makeup-log">
              <span className="home-btn-icon">💄</span>
              <div className="home-btn-text">
                <strong>Makeup Log</strong>
                <span>오늘의 룩·조합 & 결과 기록</span>
              </div>
            </Link>

            <Link className="home-btn" to="/skincare-log">
              <span className="home-btn-icon">🧴</span>
              <div className="home-btn-text">
                <strong>Skincare Log</strong>
                <span>성분/루틴별 피부 반응 기록</span>
              </div>
            </Link>
          </nav>
        </div>

        {/* 오른쪽: 오늘의 추천 */}
        <aside className="home-side">
          <div className="home-side-card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <p className="home-side-title" style={{ margin: 0 }}>오늘의 추천</p>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  onClick={() => setTab("makeup")}
                  className={`rec-tab ${tab === "makeup" ? "on" : ""}`}
                >
                  💄 Makeup
                </button>
                <button
                  type="button"
                  onClick={() => setTab("skincare")}
                  className={`rec-tab ${tab === "skincare" ? "on" : ""}`}
                >
                  🧴 Skincare
                </button>
              </div>
            </div>

            {tab === "makeup" ? (
              <div style={{ marginTop: 12, display: "grid", gap: 12 }}>
                {makeupRecs.length === 0 ? (
                  <div className="muted" style={{ fontSize: 13 }}>
                    아직 메이크업 로그가 부족해요.
                    <br />
                    1~2번만 기록하면 추천이 바로 생겨요!
                  </div>
                ) : (
                  makeupRecs.map((r) => (
                    <div key={r.key} className="rec-card">
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <strong style={{ fontSize: 13 }}>{r.title}</strong>
                        <span className="rec-badge">점수 {r.score}</span>
                      </div>

                      {/* 제품 칩 */}
                      <div className="rec-chips">
                        {r.items.slice(0, 6).map((it) => (
                          <span key={it.id} className="rec-chip">
                            <span className="rec-dot" style={{ background: it.colorHex || "#ddd" }} />
                            {(it.brand || "") + " " + (it.name || "")}
                          </span>
                        ))}
                      </div>

                      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                        <Link className="rec-link" to="/makeup-log">기록하러 가기</Link>
                        <Link className="rec-link" to="/pouch">파우치 보기</Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div style={{ marginTop: 12, display: "grid", gap: 12 }}>
                <div className="rec-card">
                  <strong style={{ fontSize: 13 }}>잘 맞았던 스킨케어 제품 TOP</strong>
                  {skincareRecs.topProducts.length === 0 ? (
                    <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>
                      아직 스킨케어 로그가 부족해요.
                    </div>
                  ) : (
                    <div className="rec-list">
                      {skincareRecs.topProducts.map((p) => (
                        <div key={p.id} className="rec-row">
                          <span>{p.label}</span>
                          <span className="rec-badge">점수 {p.score}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                    <Link className="rec-link" to="/skincare-log">기록하러 가기</Link>
                    <Link className="rec-link" to="/pouch">파우치 보기</Link>
                  </div>
                </div>

                <div className="rec-card">
                  <strong style={{ fontSize: 13 }}>잘 맞았던 성분 TOP</strong>
                  {skincareRecs.topIngredients.length === 0 ? (
                    <div className="muted" style={{ fontSize: 13, marginTop: 8 }}>성분 기록이 아직 없어요.</div>
                  ) : (
                    <div className="rec-chips">
                      {skincareRecs.topIngredients.map((x) => (
                        <span key={x.name} className="rec-chip">
                          {x.name}
                          <span className="rec-badge" style={{ marginLeft: 6 }}>+{x.score}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            <p className="home-side-foot" style={{ marginTop: 12 }}>
              최근 기록을 기반으로 자동 추천돼요. (좋음/보통/나쁨이 반영됨)
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}