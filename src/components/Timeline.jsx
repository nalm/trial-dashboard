import React from 'react';

const TIMELINE_DATA = [
  { date: "6월 8일 (월)", label: "1일차: 재판 개정", desc: "배심원 선정 및 검찰/변호인 모두진술", category: "all" },
  { date: "6월 9일 (화)", label: "2일차: 김성태 신문", desc: "이화영 지시 하에 쪼개기 후원했는지 여부 공방", category: "후원금 모금" },
  { date: "6월 10일 (수)", label: "3일차: 후원회 사무장", desc: "이강일 의원 증언: 쪼개기 불필요한 상황 정황 설명", category: "후원금 모금" },
  { date: "6월 11일 (목)", label: "4일차: 산림청/통일부", desc: "묘목 지원 사업의 합법성 및 묘목 가격 감정 증언", category: "묘목 지원" },
  { date: "6월 12일 (금)", label: "5일차: 경기도 평화협력", desc: "김현철 증언: 금송 묘목 사치품 여부 및 반출 절차 반박", category: "묘목 지원" },
  { date: "6월 15일 (월)", label: "6일차: 밀가루 지원", desc: "아태협 밀가루 지원 중단/재개 경위 실무 공무원 신문", category: "밀가루 지원" },
  { date: "6월 16일 (화)", label: "7일차: 연어 술파티 위증", desc: "수원지검 1313호 회유 의혹 및 안부수 증서 증거 배제", category: "연어 술파티" },
  { date: "6월 17일 (수)", label: "8일차: 피고인 신문", desc: "이화영 전 부지사 직접 신문 및 주요 의혹 종합 공방", category: "all" },
  { date: "6월 18일 (목)", label: "9일차: 최종 변론/구형", desc: "배심원단 최후 심리 및 검찰 구형 의견, 변호인 변론", category: "all" },
  { date: "6월 19일 (금)", label: "10일차: 선고 공판", desc: "국민참여재판 배심원단 평의 후 최종 판결 선고 예정", category: "all" }
];

export default function Timeline({ activeFilter, onSelectFilter }) {
  return (
    <div className="dashboard-card" style={{ marginBottom: '2rem' }}>
      <div className="card-title">재판 진행 타임라인 (6.8 ~ 6.19)</div>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: '1rem' }}>
        * 날짜별 노드를 클릭하면 해당 일자에 집중적으로 다뤄진 혐의와 사실로 테이블이 필터링됩니다.
      </p>
      <div className="timeline-container">
        {TIMELINE_DATA.map((item, index) => {
          const isActive = activeFilter === item.category;
          return (
            <div 
              key={index} 
              className={`timeline-node ${isActive ? 'active' : ''}`}
              onClick={() => onSelectFilter(item.category)}
            >
              <div className="timeline-date">{item.date}</div>
              <div className="timeline-label">{item.label}</div>
              <div className="timeline-desc">{item.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export { TIMELINE_DATA };
