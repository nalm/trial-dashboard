import React, { useState, useEffect } from 'react';
import DashboardTable from './components/DashboardTable';
import ArticleInput from './components/ArticleInput';

export default function App() {
  const [tableData, setTableData] = useState([]);
  const [articles, setArticles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [highlightedTestimonies, setHighlightedTestimonies] = useState([]);

  // 초기 데이터 로딩
  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/data');
      if (!res.ok) throw new Error("서버에서 데이터를 로드할 수 없습니다.");
      const data = await res.json();
      setTableData(data.table || []);
      setArticles(data.articles || []);
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  // 기사 분석 API 호출
  const handleAnalyzeArticle = async ({ url }) => {
    setIsLoading(true);
    try {
      // localStorage 또는 env에서 API Key 로드
      const apiKey = localStorage.getItem("gemini_api_key") || "";

      const res = await fetch('/api/analyze-article', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, manualText: "", apiKey })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "분석 과정에서 에러가 발생했습니다.");

      // 로컬 데이터 갱신
      setTableData(data.updatedDatabase.table);
      setArticles(data.updatedDatabase.articles);

      if (data.addedSummaries && data.addedSummaries.length > 0) {
        setHighlightedTestimonies(prev => [...prev, ...data.addedSummaries]);
        showToast(`새로운 사실 ${data.addedCount}건이 테이블에 업데이트되었습니다!`);
      } else {
        showToast("기사는 정상 등록되었으나, 테이블에 추가할 새로운 증언/반박 사실은 발견되지 않았습니다.");
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  // 셀 내용 수정 API 호출 (주요 증언/반박만)
  const handleEditCell = async (rowId, field, value) => {
    try {
      const res = await fetch('/api/edit-cell', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rowId, field, value })
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "수정에 실패했습니다.");

      setTableData(prev => prev.map(row => {
        if (row.id === rowId) {
          return { ...row, testimony: Array.isArray(value) ? value : value.split('\n').filter(Boolean) };
        }
        return row;
      }));

      showToast("증언 목록이 정상 수정 및 보관되었습니다.");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // 데이터베이스 원본 리셋
  const handleResetDatabase = async () => {
    if (!window.confirm("정말로 수동 수정한 증언과 등록된 신규 기사를 지우고, 17개 보도 기사 분석 완료 초기 상태로 리셋하시겠습니까?")) {
      return;
    }
    try {
      const res = await fetch('/api/reset', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "초기화에 실패했습니다.");
      
      setTableData(data.data.table);
      setArticles(data.data.articles);
      setHighlightedTestimonies([]);
      showToast("대시보드가 17개 연재 기사 기본 상태로 초기화되었습니다.");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // CSV 내보내기 (UTF-8 BOM으로 한글 깨짐 방지)
  const handleExportCSV = () => {
    if (tableData.length === 0) return;
    
    let csvContent = "\uFEFF"; // UTF-8 BOM
    csvContent += "행위,공소사실 (혐의),검찰측 주장,변호인측 주장,재판 과정에서 밝혀진 주요 증언 및 반박\n";
    
    tableData.forEach(row => {
      const behavior = `"${(row.behavior || '').replace(/"/g, '""')}"`;
      const charge = `"${(row.charge || '').replace(/"/g, '""')}"`;
      const prosecution = `"${(row.prosecutionClaim || '').replace(/"/g, '""')}"`;
      const defense = `"${(row.defenseClaim || '').replace(/"/g, '""')}"`;
      const testimonies = `"${(row.testimony || []).join('\n\n').replace(/"/g, '""')}"`;
      
      csvContent += `${behavior},${charge},${prosecution},${defense},${testimonies}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `이화영_재판_시각화_기록_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("CSV 다운로드가 시작되었습니다.");
  };

  // 검색어 필터링 계산
  const filteredData = tableData.filter(row => {
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      const matchBehavior = (row.behavior || '').toLowerCase().includes(query);
      const matchCharge = (row.charge || '').toLowerCase().includes(query);
      const matchProsecution = (row.prosecutionClaim || '').toLowerCase().includes(query);
      const matchDefense = (row.defenseClaim || '').toLowerCase().includes(query);
      const matchTestimony = (row.testimony || []).some(t => t.toLowerCase().includes(query));
      
      return matchBehavior || matchCharge || matchProsecution || matchDefense || matchTestimony;
    }
    return true;
  });

  return (
    <div className="app-container" style={{ maxWidth: '1200px' }}>
      {/* Toast Notification */}
      {toast && (
        <div className={`toast ${toast.type === 'error' ? 'error' : 'success'}`}>
          <span>{toast.type === 'error' ? '⚠️' : '✅'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Area */}
      <header className="hero-header" style={{ paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
        <div className="hero-title-area">
          <h1>이화영 재판 혐의별 현황 및 주요 사실</h1>
          <p style={{ fontSize: '0.95rem', marginTop: '0.25rem' }}>
            오마이뉴스 연속보도 <strong>17개 기사의 분석 사실이 기본 반영</strong>되어 있습니다. 새 기사 링크를 추가하면 주요 증언 및 반박란에 실시간 연동됩니다.
          </p>
        </div>
      </header>

      {/* Article Input - Moved to the Top */}
      <ArticleInput 
        onAnalyze={handleAnalyzeArticle} 
        isLoading={isLoading} 
      />

      {/* Search Panel */}
      <div className="dashboard-card" style={{ padding: '1rem', marginBottom: '1.5rem' }}>
        <div className="search-input-wrapper" style={{ margin: 0 }}>
          <input
            type="text"
            placeholder="혐의, 주장, 증언 내용 키워드로 실시간 검색..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ fontSize: '0.9rem' }}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")} 
              style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
            >
              ✖
            </button>
          )}
        </div>
      </div>

      {/* Core Table */}
      <div className="main-column" style={{ width: '100%' }}>
        <DashboardTable 
          data={filteredData} 
          onEditCell={handleEditCell} 
          highlightedTestimonies={highlightedTestimonies} 
        />
      </div>
    </div>
  );
}
