// src/app/routes/MakeupLog.jsx
import { useEffect, useMemo, useState } from "react";
import { getAll, put, del } from "../../lib/db.js";
import { uid } from "../../lib/id.js";
import { createPortal } from "react-dom";

/** outcome:  1=좋음 0=보통 -1=나쁨 */
const outcomeLabel = (v) => (v === 1 ? "좋음" : v === 0 ? "보통" : "나쁨");

export default function MakeupLog() {
  const [variants, setVariants] = useState([]);
  const [picked, setPicked] = useState([]);
  const [note, setNote] = useState("");
  const [outcome, setOutcome] = useState(1);
  const [logs, setLogs] = useState([]);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    (async () => {
      const [vs, ls] = await Promise.all([getAll("variants"), getAll("looks")]);
      vs.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      ls.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      setVariants(vs);
      setLogs(ls);
    })();
  }, []);

  const vById = useMemo(() => {
    const m = new Map();
    variants.forEach((v) => m.set(v.id, v));
    return m;
  }, [variants]);

  function toggle(id) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function save() {
    const look = {
      id: uid(),
      userId: "local",
      name: new Date().toLocaleString(),
      variantIds: picked,
      photos: [],
      note: note.trim(),
      outcome,
      createdAt: Date.now(),
    };
    await put("looks", look);
    setLogs((prev) => [look, ...prev]);
    setPicked([]);
    setNote("");
    setOutcome(1);
  }

  async function removeLog(id) {
    if (!window.confirm("이 기록을 삭제할까요?")) return;
    await del("looks", id);
    setLogs((prev) => prev.filter((l) => l.id !== id));
  }

  function openEdit(log) {
    setEditing({ ...log, outcome: typeof log.outcome === "number" ? log.outcome : 1 });
  }

  async function saveEdit(updated) {
    await put("looks", updated);
    setLogs((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
    setEditing(null);
  }

  const selectedCount = picked.length;

  return (
    <section className="mk-page">
      {/* 헤더 */}
      <header className="mk-head">
        <h2 className="mk-title">메이크업 기록</h2>
        <p className="mk-sub">
          인벤토리에서 사용한 제품을 선택하고, 결과(좋/보/나)까지 남겨요.
        </p>
      </header>

      {/* 선택 영역 */}
      <div className="mk-pick-wrap">
        <div className="mk-pick-top">
          <strong className="mk-pick-label">오늘 사용한 제품 선택</strong>
          <span className="mk-picked-count">선택 {selectedCount}개</span>
        </div>

        <div className="mk-pick-grid">
          {variants.map((v) => {
            const active = picked.includes(v.id);
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => toggle(v.id)}
                className={`mk-pick-card ${active ? "is-selected" : ""}`}
                aria-pressed={active}
              >
                <div className="mk-pick-card-inner">
                  {/* 상단 작은 컬러칩 */}
                  <span
                    className="mk-swatch"
                    style={{ background: v.colorHex || "#ddd" }}
                    aria-hidden="true"
                  />
                  <div className="mk-pick-name">
                    <strong>{(v.brand || "").trim()} {(v.name || "").trim()}</strong>
                    <span className="mk-pick-shade">{v.shade || "-"}</span>
                  </div>
                </div>

                {/* 선택 배지 */}
                {active && <span className="mk-selected-badge">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* 폼 영역 */}
      <div className="mk-form">
        <div className="mk-form-row">
          <label className="mk-label">
            결과
            <select
              className="mk-select"
              value={outcome}
              onChange={(e) => setOutcome(Number(e.target.value))}
            >
              <option value={1}>좋음</option>
              <option value={0}>보통</option>
              <option value={-1}>나쁨</option>
            </select>
          </label>

          <div className="mk-hint">
            메이크업도 만족도를 남기면 추천 정확도가 올라가요 💗
          </div>

          <button type="button" className="mk-save" onClick={save}>
            저장 ({selectedCount})
          </button>
        </div>

        <label className="mk-label">
          메모(선택)
          <textarea
            className="mk-textarea"
            placeholder="예: 피부가 편했음 / 지속력 좋았음 / 각질부각 있었음"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
          />
        </label>

        {/* 선택 제품 요약 칩 */}
        {picked.length > 0 && (
          <div className="mk-picked-chips">
            {picked
              .map((id) => vById.get(id))
              .filter(Boolean)
              .slice(0, 8)
              .map((it) => (
                <span key={it.id} className="mk-chip">
                  <span className="mk-chip-dot" style={{ background: it.colorHex || "#ddd" }} />
                  {(it.brand || "") + " " + (it.name || "")}
                </span>
              ))}
            {picked.length > 8 && <span className="mk-chip-more">+{picked.length - 8}</span>}
          </div>
        )}
      </div>

      {/* 최근 기록 */}
      <section className="mk-recent">
        <div className="mk-recent-head">
          <h3 className="mk-recent-title">최근 기록</h3>
          <span className="mk-recent-count">{logs.length}개</span>
        </div>

        <div className="mk-recent-grid">
          {logs.length === 0 ? (
            <p className="mk-muted">아직 기록이 없어요.</p>
          ) : (
            logs.map((l) => {
              const items = (l.variantIds || [])
                .map((id) => vById.get(id))
                .filter(Boolean);

              const out = typeof l.outcome === "number" ? l.outcome : 1;

              const title = items.length
                ? `${items[0].brand || ""} ${items[0].name || ""}${
                    items[0].shade ? ` (${items[0].shade})` : ""
                  }${items.length > 1 ? ` 외 ${items.length - 1}개` : ""}`
                : "메모만 기록";

              return (
                <article key={l.id} className="mk-recent-card">
                  <div className="mk-recent-top">
                    <strong className="mk-recent-tt">{title.trim()}</strong>
                    <span className={`mk-pill mk-pill--${out === 1 ? "good" : out === 0 ? "mid" : "bad"}`}>
                      {outcomeLabel(out)}
                    </span>
                  </div>

                  {items.length > 0 && (
                    <div className="mk-recent-chips">
                      {items.slice(0, 6).map((it) => (
                        <span key={it.id} className="mk-chip">
                          <span className="mk-chip-dot" style={{ background: it.colorHex || "#ddd" }} />
                          {(it.brand || "") + " " + (it.name || "")}
                        </span>
                      ))}
                      {items.length > 6 && <span className="mk-chip-more">+{items.length - 6}</span>}
                    </div>
                  )}

                  {l.note && <p className="mk-recent-note">{l.note}</p>}

                  <div className="mk-recent-foot">
                    <span className="mk-date">{new Date(l.createdAt).toLocaleString("ko-KR")}</span>
                    <span className="mk-actions">
                      <button type="button" className="mk-icon-btn" onClick={() => openEdit(l)} title="편집">
                        📝
                      </button>
                      <button type="button" className="mk-icon-btn" onClick={() => removeLog(l.id)} title="삭제">
                        🗑️
                      </button>
                    </span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {editing && <EditMakeupModal log={editing} onClose={() => setEditing(null)} onSave={saveEdit} />}
    </section>
  );
}

/* ===== 편집 모달 (outcome 포함) ===== */
function EditMakeupModal({ log, onClose, onSave }) {
  const [outcome, setOutcome] = useState(typeof log.outcome === "number" ? log.outcome : 1);
  const [note, setNote] = useState(log.note || "");

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function handleSave() {
    onSave({ ...log, outcome, note: note.trim(), updatedAt: Date.now() });
  }

  function onBackdropClick(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return createPortal(
    <div className="mk-modal-backdrop" onClick={onBackdropClick}>
      <div className="mk-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="mk-modal-head">
          <strong>메이크업 기록 편집</strong>
          <button type="button" className="mk-modal-x" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="mk-modal-body">
          <label className="mk-label">
            결과
            <div className="mk-seg">
              <button
                type="button"
                className={`mk-seg-btn ${outcome === 1 ? "on good" : ""}`}
                onClick={() => setOutcome(1)}
              >
                좋음
              </button>
              <button
                type="button"
                className={`mk-seg-btn ${outcome === 0 ? "on mid" : ""}`}
                onClick={() => setOutcome(0)}
              >
                보통
              </button>
              <button
                type="button"
                className={`mk-seg-btn ${outcome === -1 ? "on bad" : ""}`}
                onClick={() => setOutcome(-1)}
              >
                나쁨
              </button>
            </div>
          </label>

          <label className="mk-label">
            메모
            <textarea
              className="mk-textarea"
              rows={5}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="메모를 입력하세요"
            />
          </label>
        </div>

        <div className="mk-modal-foot">
          <button type="button" className="mk-btn" onClick={onClose}>
            취소
          </button>
          <button type="button" className="mk-btn mk-btn--primary" onClick={handleSave}>
            저장
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}