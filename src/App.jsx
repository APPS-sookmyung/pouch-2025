import { Link, Outlet, useLocation } from "react-router-dom";

export default function App() {
  const location = useLocation();
  const isHome = location.pathname === "/";

  return (
    <div className={isHome ? "home-layout" : "default-layout"}>
      
      {/* 홈에서는 헤더를 숨김 */}
      {!isHome && (
        <header className="header">
          <div className="container">
            <Link to="/" className="title">My beauty Shelf</Link>
          </div>
        </header>
      )}

      {/* 홈은 흰 배경 / 일반 페이지는 핑크 배경 */}
      <main
        className="container"
        style={{
          paddingBottom: 80,
        }}
      >
        <Outlet />
      </main>
    </div>
  );
}