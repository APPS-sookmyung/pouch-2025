// src/app/routes/SkincareLog.jsx
import { useEffect, useMemo, useState } from "react";
import { getAll, put, del as dbDel } from "../../lib/db.js";
import { uid } from "../../lib/id.js";
import { createPortal } from "react-dom";

/** outcome:  1=좋음 0=보통 -1=나쁨 */
const outcomeLabel = (v) => (v === 1 ? "좋음" : v === 0 ? "보통" : "나쁨");

export default function SkincareLog() {
  const [variants, setVariants] = useState([]);

  // 스킨케어만
  const skincareList = useMemo(
    () => variants.filter((v) => (v.category || "base") === "skincare"),
    [variants]
  );

  // 여러개 선택: variantIds 배열로 관리
  const [pickedVids, setPickedVids] = useState([]);

  // 성분 직접 입력(쉼표)
  const [ingredients, setIngredients] = useState("");
  const [outcome, setOutcome] = useState(1);
  const [routine, setRoutine] = useState("");
  const [note, setNote] = useState("");

  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    (async () => {
      const vs = await getAll("variants");
      vs.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      setVariants(vs);
    })();
  }, []);

  const vById = useMemo(() => {
    const m = new Map();
    skincareList.forEach((v) => m.set(v.id, v));
    return m;
  }, [skincareList]);

  function toggleVid(id) {
    setPickedVids((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function clearPicked() {
    setPickedVids([]);
  }

  // 저장
  async function save() {
    const pickedItems = pickedVids.map((id) => vById.get(id)).filter(Boolean);

    const log = {
      id: uid(),
      userId: "local",
      date: Date.now(),
      ingredientIds: ingredients
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      outcome,
      note: note.trim(),
      context: {
        routine: routine.trim() || undefined,

        // 여러 개 제품 저장
        variantIds: pickedVids.length ? pickedVids : undefined,

        // UI 표시는 product string으로도 남겨두면 편함(옵션)
        product: pickedItems.length
          ? pickedItems
              .map((v) => `${(v.brand || "").trim()} ${(v.name || "").trim()}`.trim())
              .filter(Boolean)
              .join(" / ")
          : undefined,
      },
      createdAt: Date.now(),
    };

    await put("synergy_logs", log);

    // 입력 초기화
    setPickedVids([]);
    setIngredients("");
    setOutcome(1);
    setRoutine("");
    setNote("");
    setRefresh((x) => x + 1);
  }

  const pickedCount = pickedVids.length;

  return (
    <section className="sc-page">
      <header className="sc-head">
        <h2 className="sc-title">스킨케어 기록</h2>
        <p className="sc-sub">파우치 제품(여러 개 선택 가능) 또는 성분으로 기록해요.</p>
      </header>

      {/* 파우치 스킨케어 선택 (칩) */}
      <div className="sc-box">
        <div className="sc-box-top">
          <strong>내 파우치 스킨케어에서 선택</strong>
          <span className="sc-count">
            선택 {pickedCount}개
            {pickedCount > 0 && (
              <button type="button" className="sc-linkbtn" onClick={clearPicked}>
                비우기
              </button>
            )}
          </span>
        </div>

        {skincareList.length === 0 ? (
          <p className="sc-muted">파우치에 스킨케어가 아직 없어요. 인벤토리에서 먼저 등록해주세요.</p>
        ) : (
          <div className="sc-chipgrid">
            {skincareList.map((v) => {
              const on = pickedVids.includes(v.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  className={`sc-chip ${on ? "on" : ""}`}
                  onClick={() => toggleVid(v.id)}
                  aria-pressed={on}
                  title={`${v.brand || ""} ${v.name || ""}`.trim()}
                >
                  <span className="sc-chip-txt">{(v.brand || "") + " " + (v.name || "")}</span>
                  {on && <span className="sc-chip-check">✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 폼 */}
      <div className="sc-form">
        <label className="sc-label">
          성분들(쉼표로 구분) <span className="sc-muted">(제품 선택 없이 성분만으로 기록 가능합니다.)</span>
          <input
            className="sc-input"
            placeholder="예: 어성초, 마데카소사이드, 나이아신아마이드"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
          />
        </label>

        <div className="sc-row">
          <label className="sc-label" style={{ margin: 0 }}>
            결과
            <select
              className="sc-select"
              value={outcome}
              onChange={(e) => setOutcome(Number(e.target.value))}
            >
              <option value={1}>좋음</option>
              <option value={0}>보통</option>
              <option value={-1}>나쁨</option>
            </select>
          </label>

          <label className="sc-label" style={{ margin: 0 }}>
            루틴(선택)
            <input
              className="sc-input"
              placeholder="예: 아침 / 밤 / 나이트케어"
              value={routine}
              onChange={(e) => setRoutine(e.target.value)}
            />
          </label>

          <button type="button" className="sc-save" onClick={save}>
            저장
          </button>
        </div>

        <label className="sc-label">
          메모(선택)
          <textarea
            className="sc-textarea"
            rows={3}
            placeholder="예: 단독으로 바르니 따가움 / 진정 좋았음 / 다음날 붉은기 감소"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        {/* 선택 제품 요약 칩 */}
        {pickedVids.length > 0 && (
          <div className="sc-picked">
            {pickedVids
              .map((id) => vById.get(id))
              .filter(Boolean)
              .slice(0, 10)
              .map((it) => (
                <span key={it.id} className="sc-pill">
                  {(it.brand || "") + " " + (it.name || "")}
                </span>
              ))}
            {pickedVids.length > 10 && <span className="sc-pill">+{pickedVids.length - 10}</span>}
          </div>
        )}
      </div>

      {/* 최근 기록 */}
      <RecentSkincareLogs refreshKey={refresh} />
    </section>
  );
}

/* ---------------- 최근 기록 ---------------- */

function RecentSkincareLogs({ refreshKey = 0 }) {
  const [logs, setLogs] = useState([]);
  const [variants, setVariants] = useState([]);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    (async () => {
      const [rows, vs] = await Promise.all([getAll("synergy_logs"), getAll("variants")]);
      rows.sort((a, b) => (b.date ?? b.createdAt) - (a.date ?? a.createdAt));
      setLogs(rows);
      setVariants(vs);
    })();
  }, [refreshKey]);

  const vById = useMemo(() => {
    const m = new Map();
    variants.forEach((v) => m.set(v.id, v));
    return m;
  }, [variants]);

  const fmt = (t) => new Date(t ?? Date.now()).toLocaleString("ko-KR");

  async function removeLog(id) {
    if (!window.confirm("이 기록을 삭제할까요?")) return;
    await dbDel("synergy_logs", id);
    setLogs((prev) => prev.filter((x) => x.id !== id));
  }

  async function saveEdit(updated) {
    await put("synergy_logs", updated);
    setLogs((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
    setEditing(null);
  }

  return (
    <section className="sc-recent">
      <div className="sc-recent-head">
        <h3 className="sc-recent-title">최근 기록</h3>
        <span className="sc-recent-count">{logs.length}개</span>
      </div>

      <div className="sc-recent-grid">
        {logs.length === 0 ? (
          <p className="sc-muted">아직 스킨케어 기록이 없어요.</p>
        ) : (
          logs.map((l) => {
            const ids = l.context?.variantIds || (l.context?.variantId ? [l.context.variantId] : []);
            const items = ids.map((id) => vById.get(id)).filter(Boolean);

            return (
              <article key={l.id} className="sc-card">
                <div className="sc-card-top">
                  <strong className="sc-card-out">[{outcomeLabel(l.outcome)}]</strong>
                  <span className="sc-card-actions">
                    <button type="button" className="sc-icon" title="편집" onClick={() => setEditing(l)}>
                      📝
                    </button>
                    <button type="button" className="sc-icon" title="삭제" onClick={() => removeLog(l.id)}>
                      🗑️
                    </button>
                  </span>
                </div>

                {/* 제품칩 */}
                {items.length > 0 && (
                  <div className="sc-chiprow">
                    {items.slice(0, 6).map((it) => (
                      <span key={it.id} className="sc-pill">
                        {(it.brand || "") + " " + (it.name || "")}
                      </span>
                    ))}
                    {items.length > 6 && <span className="sc-pill">+{items.length - 6}</span>}
                  </div>
                )}

                {/* 성분 */}
                {Array.isArray(l.ingredientIds) && l.ingredientIds.length > 0 && (
                  <div className="sc-ing">
                    성분: {l.ingredientIds.join(", ")}
                  </div>
                )}

                {/* 루틴 */}
                {l.context?.routine && <div className="sc-ing">루틴: {l.context.routine}</div>}

                {/* 메모 */}
                {l.note && <p className="sc-note">{l.note}</p>}

                <div className="sc-date">{fmt(l.date)}</div>
              </article>
            );
          })
        )}
      </div>

      {editing && (
        <EditSkincareModal
          log={editing}
          onClose={() => setEditing(null)}
          onSave={saveEdit}
        />
      )}
    </section>
  );
}

/* ---------------- 편집 모달 ---------------- */

function EditSkincareModal({ log, onClose, onSave }) {
  const [outcome, setOutcome] = useState(log.outcome ?? 1);
  const [routine, setRoutine] = useState(log.context?.routine ?? "");
  const [note, setNote] = useState(log.note ?? "");

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleSave() {
    onSave({
      ...log,
      outcome,
      note: note.trim(),
      context: { ...(log.context || {}), routine: routine.trim() || undefined },
      updatedAt: Date.now(),
    });
  }

  function onBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return createPortal(
    <div className="sc-modal-backdrop" onClick={onBackdropClick}>
      <div className="sc-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="sc-modal-head">
          <strong>기록 편집</strong>
          <button type="button" className="sc-modal-x" onClick={onClose}>×</button>
        </div>

        <div className="sc-modal-body">
          <label className="sc-label">
            결과
            <select className="sc-select" value={outcome} onChange={(e) => setOutcome(Number(e.target.value))}>
              <option value={1}>좋음</option>
              <option value={0}>보통</option>
              <option value={-1}>나쁨</option>
            </select>
          </label>

          <label className="sc-label">
            루틴
            <input className="sc-input" value={routine} onChange={(e) => setRoutine(e.target.value)} />
          </label>

          <label className="sc-label">
            메모
            <textarea className="sc-textarea" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>

        <div className="sc-modal-foot">
          <button type="button" className="sc-btn" onClick={onClose}>취소</button>
          <button type="button" className="sc-btn sc-btn--primary" onClick={handleSave}>저장</button>
        </div>
      </div>
    </div>,
    document.body
  );
}