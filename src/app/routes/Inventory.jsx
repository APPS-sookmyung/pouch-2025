// src/app/routes/Inventory.jsx
import { useEffect, useMemo, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { getAll, put, del as dbDel } from "../../lib/db.js";
import { uid } from "../../lib/id.js";
import { extractDominantColor } from "../../lib/color.js";

const CATS = ["base", "lip", "eye", "cheek", "skincare", "etc"];

export default function Inventory() {
  const navigate = useNavigate();
  const { cat } = useParams();
  const current = CATS.includes(cat) ? cat : "base";

  const [variants, setVariants] = useState([]);
  const [open, setOpen] = useState(false);

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  async function handleDelete(id) {
    if (!confirm("삭제할까요?")) return;
    await dbDel("variants", id);
    setVariants((prev) => prev.filter((v) => v.id !== id));
  }

  useEffect(() => {
    (async () => {
      const rows = await getAll("variants");
      rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      setVariants(rows);
    })();
  }, []);

  const filtered = useMemo(
    () => variants.filter((v) => (v.category || "base") === current),
    [variants, current]
  );

  return (
    <section className="inv-page">
      <div className="inv-head">
        <h2 className="inv-title">화장품 기록</h2>
        <p className="inv-sub">카테고리별로 내 파우치를 등록하고 관리해요 💗</p>
      </div>

      {/* 카테고리 탭 */}
      <div className="inv-tabs">
        {CATS.map((c) => (
          <Link
            key={c}
            to={`/inventory/${c}`}
            className={`inv-tab ${c === current ? "is-active" : ""}`}
          >
            {label(c)}
          </Link>
        ))}
      </div>

      <div className="inv-row">
        <strong className="inv-section">{label(current)} 목록</strong>
        <button className="inv-add" onClick={() => setOpen(true)}>
          추가하기
        </button>
      </div>

      {/* 목록 */}
      {filtered.length === 0 ? (
        <div className="inv-empty">
          아직 등록된 항목이 없어요.
        </div>
      ) : (
        <div className="inv-grid">
          {filtered.map((v) => (
            <article key={v.id} className="inv-card">
              <button
                className="inv-del"
                onClick={() => handleDelete(v.id)}
                aria-label="삭제"
                title="삭제"
                type="button"
              >
                🗑️
              </button>

              {v.thumb ? (
                <img className="inv-thumb" src={v.thumb} alt="" />
              ) : (
                <div className="inv-thumb inv-thumb--placeholder" />
              )}

              {v.category === "skincare" ? (
                <>
                  <div className="inv-name">
                    <b>{v.brand}</b> {v.name}
                  </div>
                  <div className="inv-meta">
                    {v.ingredients
                      ? v.ingredients
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 3)
                          .join(", ")
                      : "성분 없음"}
                    <span className="inv-dot">·</span> Skincare
                  </div>
                </>
              ) : (
                <>
                  <div className="inv-name">
                    <span
                      className="inv-swatch"
                      style={{ background: v.colorHex || "#ccc" }}
                      aria-hidden
                    />
                    <span>
                      <b>{v.brand}</b> {v.name}
                    </span>
                  </div>
                  <div className="inv-meta">{v.shade || "No shade"}</div>
                </>
              )}
            </article>
          ))}
        </div>
      )}

      {/* 하단 고정 액션 */}
      <div className="inv-bottom">
        <button className="inv-back" onClick={goBack} type="button">
          ← 뒤로가기
        </button>
      </div>
      {open && (
        <AddModal
          defaultCat={current}
          onClose={() => setOpen(false)}
          onSave={async (v) => {
            await put("variants", v);
            setVariants((prev) => [v, ...prev]);
            setOpen(false);
          }}
        />
      )}
    </section>
  );
}

function label(c) {
  return (
    {
      base: "베이스",
      lip: "립",
      eye: "아이",
      cheek: "치크",
      skincare: "스킨케어",
      etc: "기타",
    }[c] || c
  );
}

/* ---------------- AddModal (러블리 버전) ---------------- */
function AddModal({ defaultCat = "base", onClose, onSave }) {
  const [brand, setBrand] = useState("");
  const [name, setName] = useState("");
  const [shade, setShade] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [cat, setCat] = useState(defaultCat);
  const [thumb, setThumb] = useState(null);
  const [hex, setHex] = useState("#cccccc");

  const isSkincare = cat === "skincare";

  async function onFile(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    const url = URL.createObjectURL(f);
    setThumb(url);
    if (!isSkincare) {
      const h = await extractDominantColor(f);
      setHex(h);
    }
  }

  function save() {
    if (!brand.trim() || !name.trim()) {
      alert("브랜드/제품명은 필수");
      return;
    }

    const payload = {
      id: uid(),
      brand: brand.trim(),
      name: name.trim(),
      category: cat,
      createdAt: Date.now(),
    };

    if (isSkincare) {
      payload.ingredients = ingredients.trim();
    } else {
      payload.shade = shade.trim();
      payload.colorHex = hex;
      payload.thumb = thumb;
    }

    onSave(payload);
  }

  // 배경 클릭 닫기
  function onBackdrop(e) {
    if (e.target === e.currentTarget) onClose();
  }

  return (
    <div className="inv-modal-backdrop" onClick={onBackdrop}>
      <div className="inv-modal" role="dialog" aria-modal="true">
        <div className="inv-modal-head">
          <div>
            <strong className="inv-modal-title">항목 등록</strong>
            <div className="inv-modal-sub">내 파우치를 채워봐요 ✨</div>
          </div>
          <button className="inv-modal-x" onClick={onClose} type="button" aria-label="닫기">
            ×
          </button>
        </div>

        <div className="inv-modal-body">
          <label className="inv-field">
            <span>카테고리</span>
            <select value={cat} onChange={(e) => setCat(e.target.value)}>
              {CATS.map((c) => (
                <option key={c} value={c}>
                  {label(c)}
                </option>
              ))}
            </select>
          </label>

          <div className="inv-field-row">
            <label className="inv-field">
              <span>브랜드 *</span>
              <input
                placeholder="예: 에스쁘아"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </label>
            <label className="inv-field">
              <span>제품명 *</span>
              <input
                placeholder="예: 쿠션"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          </div>

          {isSkincare ? (
            <label className="inv-field">
              <span>성분(쉼표로 구분)</span>
              <textarea
                placeholder="예: 어성초, 마데카소사이드, 나이아신아마이드"
                rows={3}
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
              />
            </label>
          ) : (
            <>
              <label className="inv-field">
                <span>쉐이드(선택)</span>
                <input
                  placeholder="예: 21호 / 로지핑크"
                  value={shade}
                  onChange={(e) => setShade(e.target.value)}
                />
              </label>

              <label className="inv-field">
                <span>이미지(선택)</span>
                <input type="file" accept="image/*" onChange={onFile} />
              </label>

              <div className="inv-preview">
                <div className="inv-preview-left">
                  <div className="inv-color">
                    <span className="inv-color-dot" style={{ background: hex }} />
                    <code>{hex}</code>
                  </div>
                  <div className="inv-preview-help">사진을 올리면 자동으로 대표 색을 뽑아와요.</div>
                </div>

                {thumb ? (
                  <img className="inv-preview-img" src={thumb} alt="" />
                ) : (
                  <div className="inv-preview-img inv-preview-img--empty">미리보기</div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="inv-modal-foot">
          <button className="inv-btn inv-btn--ghost" onClick={onClose} type="button">
            취소
          </button>
          <button className="inv-btn inv-btn--primary" onClick={save} type="button">
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

