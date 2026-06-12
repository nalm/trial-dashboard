import React, { useState } from 'react';

export default function ArticleInput({ onAnalyze, isLoading }) {
  const [url, setUrl] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!url) {
      alert("오마이뉴스 기사 URL을 입력하세요.");
      return;
    }
    onAnalyze({ url, manualText: "" });
  };

  return (
    <div className="dashboard-card" style={{ marginBottom: '1.5rem' }}>
      <form onSubmit={handleSubmit} className="url-input-wrapper" style={{ alignItems: 'flex-end', gap: '1rem' }}>
        <div className="input-group" style={{ flex: 1, margin: 0 }}>
          <label htmlFor="article-url" style={{ fontWeight: '600', color: 'var(--accent-gold-light)' }}>
            추가 보도 기사 링크 연동 (URL)
          </label>
          <input
            type="text"
            id="article-url"
            placeholder="예시: https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242714"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={isLoading}
            style={{ width: '100%' }}
          />
        </div>
        <button 
          type="submit" 
          className="btn" 
          disabled={isLoading || !url}
          style={{ height: '44px', minWidth: '130px' }}
        >
          {isLoading ? (
            <>
              <span style={{ display: 'inline-block', width: '12px', height: '12px', border: '2px solid white', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }}></span>
              &nbsp;분석 중...
            </>
          ) : "사실 업데이트"}
        </button>
      </form>
    </div>
  );
}
