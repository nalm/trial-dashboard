import React, { useState } from 'react';

export default function DashboardTable({ data, onEditCell, highlightedTestimonies }) {
  const [editingCell, setEditingCell] = useState(null); // { rowId, field }
  const [editValue, setEditValue] = useState("");

  const handleStartEdit = (rowId, field, currentValue) => {
    setEditingCell({ rowId, field });
    setEditValue(Array.isArray(currentValue) ? currentValue.join('\n') : currentValue);
  };

  const handleSaveEdit = async (rowId, field) => {
    await onEditCell(rowId, field, editValue);
    setEditingCell(null);
  };

  const handleCancelEdit = () => {
    setEditingCell(null);
  };

  return (
    <div className="dashboard-card" style={{ flex: 1 }}>
      <div className="card-title">
        <span>혐의별 재판 현황 및 주요 사실 (국민참여재판 결과 종합)</span>
        <span style={{ fontSize: '0.8rem', fontWeight: 'normal', color: 'var(--text-secondary)' }}>
          * '주요 증언 및 반박' 열은 우측 돋보기 모양(✏️) 버튼을 클릭해 직접 추가/편집이 가능합니다.
        </span>
      </div>
      
      <div className="table-wrapper">
        <table className="trial-table">
          <thead>
            <tr>
              <th style={{ width: '12%' }}>행위 (Behavior)</th>
              <th style={{ width: '8%' }}>공소사실 (혐의)</th>
              <th style={{ width: '18%' }}>검찰측 주장</th>
              <th style={{ width: '18%' }}>변호인측 주장</th>
              <th style={{ width: '44%' }}>재판 과정에서 밝혀진 주요 증언 및 반박</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.id}>
                {/* 행위 - 읽기 전용 */}
                <td className="cell-behavior" style={{ fontSize: '0.9rem', lineHeight: '1.45' }}>
                  <span>{row.behavior}</span>
                </td>

                {/* 공소사실 - 읽기 전용 */}
                <td className="cell-charge">
                  <span className="article-badge" style={{ margin: 0, padding: '4px 8px', fontSize: '0.75rem', fontWeight: '600', width: 'fit-content' }}>
                    {row.charge}
                  </span>
                </td>

                {/* 검찰 주장 - 읽기 전용 */}
                <td className="cell-claim">
                  <div className="prosecution-text" style={{ fontSize: '0.85rem' }}>
                    {row.prosecutionClaim}
                  </div>
                </td>

                {/* 변호인 주장 - 읽기 전용 */}
                <td className="cell-claim">
                  <div className="defense-text" style={{ fontSize: '0.85rem' }}>
                    {row.defenseClaim}
                  </div>
                </td>

                {/* 주요 증언 및 반박 - 편집 가능 */}
                <td>
                  {editingCell?.rowId === row.id && editingCell?.field === 'testimony' ? (
                    <div>
                      <textarea
                        className="editable-cell-textarea"
                        value={editValue}
                        placeholder="증언 내용을 엔터(줄바꿈) 단위로 입력하세요."
                        onChange={(e) => setEditValue(e.target.value)}
                        style={{ fontSize: '0.85rem', width: '100%', minHeight: '150px' }}
                      />
                      <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.25rem' }}>
                        <button className="btn" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={() => handleSaveEdit(row.id, 'testimony')}>저장</button>
                        <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick={handleCancelEdit}>취소</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ position: 'relative' }}>
                      <div style={{ position: 'absolute', right: 0, top: -24, zIndex: 10 }}>
                        <button className="inline-edit-btn" style={{ fontSize: '0.75rem', padding: '2px 6px', border: '1px solid var(--border-color)', borderRadius: '4px' }} onClick={() => handleStartEdit(row.id, 'testimony', row.testimony)}>
                          ✏️ 편집
                        </button>
                      </div>
                      <ul className="testimony-list" style={{ marginTop: '0.5rem' }}>
                        {row.testimony && row.testimony.length > 0 ? (
                          row.testimony.map((t, idx) => {
                            const isNew = highlightedTestimonies.includes(t) || t.startsWith("[신규 기사]");
                            return (
                              <li key={idx} className={`testimony-item ${isNew ? 'new-badge' : ''}`} style={{ fontSize: '0.82rem', padding: '0.6rem' }}>
                                {t}
                              </li>
                            );
                          })
                        ) : (
                          <li className="testimony-item" style={{ color: 'var(--text-muted)', borderStyle: 'dotted', textAlign: 'center', fontSize: '0.8rem' }}>
                            아직 입력된 증언이 없습니다. 우측에서 신규 기사 분석을 수행해 보세요.
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
