import express from 'express';
import cors from 'cors';
import axios from 'axios';
import * as cheerio from 'cheerio';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const DB_PATH = path.join(__dirname, 'database.json');
const CSV_URL = 'https://docs.google.com/spreadsheets/d/1u6vqr3mvED8gbaIHfxBmfocg3BDk1BFXAT2XKVWE8wU/export?format=csv';

app.use(cors());
app.use(express.json());

// 17개 오마이뉴스 연재 보도 초기 기사 목록
const INITIAL_ARTICLES = [
  { id: "A0003239667", title: "1화: [총정리] 역대 최장 '이화영 국민참여재판', 어떻게 진행되나", date: "2026.06.02", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003239667" },
  { id: "A0003241477", title: "2화: 수억 뇌물은 보도, 뇌물 아니란 증언은 침묵... 검찰 보복 기소", date: "2026.06.08", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241477" },
  { id: "A0003241512", title: "3화: 검찰, 쪼개기 기소로 방어권 침해... 위법성 수사 의혹의 실체", date: "2026.06.08", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241512" },
  { id: "A0003241555", title: "4화: 이재명 겨냥 쪼개기 후원? 증인들 '공모한 적 없다' 법정서 진술 뒤집어", date: "2026.06.08", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241555" },
  { id: "A0003241602", title: "5화: 신명섭 전 국장 증언: 경기도 대북사업은 정상적 도정 활동", date: "2026.06.08", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241602" },
  { id: "A0003241633", title: "6화: 통일부 문건 보니... 묘목 반출 승인에 아무런 하자 없었다", date: "2026.06.09", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241633" },
  { id: "A0003241688", title: "7화: 안부수 전 회장 출석 거부... 진술 조작 의혹 더 짙어져", date: "2026.06.09", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241688" },
  { id: "A0003241771", title: "8화: 3번째 증인은 달랐다... 이화영 부탁으로, 김성태가 이재명 후원", date: "2026.06.09", reporter: "김화빈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241771" },
  { id: "A0003241893", title: "9화: 이화영 '협조 안 하니 묻어둔 사건 꺼내 기소... 100% 보복'", date: "2026.06.09", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241893" },
  { id: "A0003241917", title: "10화: 이강일 '쪼개기 후원? 기록 남는 멍청한 짓... 논리적으로 성립 안 돼'", date: "2026.06.10", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003241917" },
  { id: "A0003242052", title: "11화: 2라운드 시작부터 치열... 북한 핵개발 자금, 북한 싫어한다", date: "2026.06.10", reporter: "선대식", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242052" },
  { id: "A0003242244", title: "12화: 검찰 당황하게 만든 공무원 발언 '부당한 지시 없었다'...또 흔들린 공소사실", date: "2026.06.11", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242244" },
  { id: "A0003242377", title: "13화: '검찰이 이재명도 뇌물인 거 알았죠? 추궁' 증언에 뜨거워진 법정", date: "2026.06.11", reporter: "선대식", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242377" },
  { id: "A0003242461", title: "14화: 검찰 공소사실 흔드는 산림청 직원의 일관된 진술", date: "2026.06.11", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242461" },
  { id: "A0003242486", title: "15화: '금송이 자라면 뇌물'... 통일부 직원 '검사의 특이한 질문 기억해'", date: "2026.06.11", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242486" },
  { id: "A0003242547", title: "16화: 송병훈 재판장 '증인 안 나온 불이익, 검찰이 감수'...안부수 진술 증거 배제", date: "2026.06.11", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242547" },
  { id: "A0003242714", title: "17화: '가로수 봤습니까?' 검사의 질문… 배심원들 고개 끄덕이게 한 김현철의 반격", date: "2026.06.12", reporter: "김종훈", url: "https://www.ohmynews.com/NWS_Web/View/at_pg.aspx?CNTN_CD=A0003242714" }
];

// 초기 데이터베이스 로드 및 17개 기사 사실 병합 헬퍼
async function loadDatabase() {
  if (fs.existsSync(DB_PATH)) {
    try {
      return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    } catch (err) {
      console.error("Error reading database file, resetting", err);
    }
  }

  // 기본 6대 공소사실의 행위, 공소사실, 검찰측 주장, 변호인측 주장을 스프레드시트 구조와 동일하게 세팅
  const initialTable = [
    {
      id: "row-1",
      behavior: "이재명 후보를 위한 불법 후원금 모금 (2018년, 2021년)",
      charge: "정치자금법 위반",
      prosecutionClaim: "김성태 전 회장과 공모하여 이재명 당시 후보를 위해 법정 한도를 초과하는 '쪼개기 방식'의 불법 후원(총 9,800만 원)을 하도록 교사함. 일면식도 없는 이재명을 위해 자발적으로 후원했을 리 없음.",
      defenseClaim: "쪼개기 후원을 지시한 적이 없으며, 이를 뒷받침할 객관적 물증(통화, 문자 등)이 전혀 없음. 당시 이재명 후보 후원회는 소액 기부만으로 한도를 쉽게 채울 수 있어 굳이 위험한 쪼개기 후원을 할 이유가 논리적으로 없음.",
      testimony: [
        "[8화] 김성태·양선길 전 쌍방울 회장 진술 번복: 김 전 회장은 법정에서 '인간적 부탁이었고 구체적 지시는 없었다'며, 과거 검찰 진술은 '인질이 잡혀 있어 협조 차원에서 한 것'이라고 공모를 부인함. 양 전 회장 역시 '쪼개기란 말을 들은 적 없다'며 진술을 뒤집음.",
        "[10화] 이강일 의원(당시 캠프 후원회 사무장) 증언: '소액 다수 후원만으로도 하루 만에 9억 원이 차는데, 굳이 기록이 남아 위험한 쪼개기 후원을 할 이유가 논리적으로 전혀 없다'며 멍청한 짓이라고 검찰 논리를 정면 반박함.",
        "[4화] 쌍방울 실무자 증언: 쪼개기 기부를 위에서 지시받거나 보고한 통화/문자 등 물증이 전혀 존재하지 않으며, 각 임원들이 자발적으로 소액 이체 후 기부금 처리를 하였다고 밝힘."
      ]
    },
    {
      id: "row-2",
      behavior: "북한 묘목(금송·주목) 지원 사업 (2019년)",
      charge: "직권남용권리행사방해",
      prosecutionClaim: "묘목이 산림복구용으로 부적합한 사치품임을 알면서도, 실무 공무원들에게 권한을 남용하여 의무에 없는 '산림복구를 위한 인도적 대북지원사업' 명목의 허위 사업계획서를 작성하도록 부당하게 지시함.",
      defenseClaim: "산림청 등 전문 기관의 승인을 거친 정상적 지원이었음. 실무 담당 공무원조차 법정에서 상부의 부당한 업무 지시나 강요를 받은 적이 없다고 증언함.",
      testimony: [
        "[12화] 피해 공무원의 부인: 직권남용의 '피해자'로 특정된 경기도 실무 공무원 이씨는 법정에서 '상급자의 일반적 지시 외에 부당한 지시나 강요를 받은 적이 없고, 잘못된 일을 진행한 적도 없다'고 증언하여 공소사실의 핵심 전제를 흔듦.",
        "[13화] 표적수사 폭로: 실무 공무원들은 검찰 수사 과정에서 '이재명 도지사도 묘목 지원이나 대북 송금을 다 알고 결재한 거 아니냐'는 식의 강압적이고 편향적인 유도 심문을 지속해서 받았다고 법정 증언함.",
        "[17화] 김현철 평화협력국장 대리 반격: 대북 지원으로 보내진 금송과 주목은 대량 재배용 작은 묘목(수천 원 상당) 수준이었으며, 고급 정원수나 뇌물용 사치품이라는 검찰의 시각은 실제 묘목의 크기 및 현장 상황과 완전히 동떨어져 있다고 폭로함."
      ]
    },
    {
      id: "row-3",
      behavior: "북한 묘목(금송·주목) 지원 사업 (2019년)",
      charge: "위계공무집행방해",
      prosecutionClaim: "실무자들이 작성한 허위 보고서를 바탕으로 남북교류협력위원회에 허위 사실을 설명하게 하여, 위위원회의 정당한 직무집행과 심의 절차를 속이고 방해함.",
      defenseClaim: "지원된 금송과 주목은 북한의 '수림화·원림화' 정책에 부합하는 정당한 목적의 사업이었으므로, 위위원회를 기망하여 심의를 방해한 사실 자체가 없음.",
      testimony: [
        "[14화] 산림청 전문가의 일관된 반박: 산림청 출신 실무자 강씨는 북한의 산림복구 사업은 단순 민둥산 나무심기 외에 주변 환경을 조성하는 '수림화·원림화'를 다 포괄하므로, 금송과 주목 역시 조경 및 산림 복구 목적의 정상 묘목 범주에 부합한다고 진술함."
      ]
    },
    {
      id: "row-4",
      behavior: "북한 묘목(금송·주목) 지원 사업 (2019년)",
      charge: "지방재정법 위반",
      prosecutionClaim: "이와 같은 위법하고 허위적인 절차 추진을 거쳐, 결과적으로 경기도 남북교류협력기금 등 도비 약 4억 9500만 원을 불법적으로 교부하고 집행하게 만듦.",
      defenseClaim: "관계 기관 의견 조회 등을 거쳐 통일부가 반출을 승인하는 등 정상적인 행정 절차에 따라 적법하게 예산이 집행된 사안임.",
      testimony: [
        "[15화] 통일부 직원의 증언: 당시 반출된 금송과 주목은 수십 cm 크기의 수천 원(2500~8000원)짜리 저가 묘목에 불과해 고가의 뇌물이나 사치품으로 볼 수 없으며, 통일부 승인을 포함해 반출 검토 과정에서 법적/행정적 하자가 전혀 없었다고 확인해 줌.",
        "[6화] 적법 문서 확인: 경기도 남북교류협력기금이 집행되기 전 산림청, 통일부 등 유관 기관의 적법한 서면 검토 및 승인을 거쳐 예산이 집행되었음이 공식 행정 문서를 통해 재확인됨."
      ]
    },
    {
      id: "row-5",
      behavior: "북한 밀가루 지원 사업 중단 및 재개 (2019년)",
      charge: "직권남용권리행사방해",
      prosecutionClaim: "아태평화교류협회의 회계 처리 불량 문제로 밀가루 지원 사업이 중단되었음에도 불구하고, 권한을 남용하여 실무자들에게 의무 없는 사업 재개를 부당하게 지시함.",
      defenseClaim: "상부의 강압에 의한 것이 아니었음. 이미 구매한 밀가루의 변질 우려와 북측의 수령 의사 확인 등을 고려해 담당 공무원이 독자적으로 판단하여 재개한 정상적인 행정 조치임.",
      testimony: [
        "[12화] 실무 공무원의 자발적 판단 증언: 실무 담당 공무원은 밀가루 사업 중단과 재개 모두 상부(이화영 등)의 직접적인 외압이나 부당한 지시에 의한 것이 아니라, 밀가루 변질 우려 등 상황을 고려해 본인이 독자적으로 판단하고 결정해 진행한 것이라고 명확히 증언함."
      ]
    },
    {
      id: "row-6",
      behavior: "국회 청문회에서의 '연어 술파티' 발언 (2024년 10월)",
      charge: "국회증언감정법 위반 (위증)",
      prosecutionClaim: "2024년 10월 국회 청문회에 출석해 특정 날짜에 '수원지검 검사실에서 연어와 소주가 제공된 술자리가 있었다'고 허위 증언을 함. 이는 검찰 수사 과정에서의 자백 신빙성을 떨어뜨리기 위해 조작한 것임.",
      defenseClaim: "특정 날짜에 술이 반입되었는지 여부는 지엽적인 문제임. 이재명 대표를 엮기 위해 검찰의 지속적인 진술 회유와 압박(세미나, 편의 제공 등)이 있었다는 위법 수사 의혹이 사건의 본질임.",
      testimony: [
        "[16화] 안부수 진술 증거 배제: 검찰 측 핵심 증인인 안부수 전 아태협 회장이 법정 출석을 거부하자, 재판부는 피고인의 반대신문권이 보장되지 않았다며 안부수의 검찰 진술조서 등을 증거에서 배제함. 재판장은 이를 검찰이 사건을 쪼개어 '분리 기소'했기 때문에 발생한 문제라고 지적함.",
        "[9화] 진술 조작 세미나 폭로: 이화영 피고인은 수원지검 1313호에서 쌍방울 관계자들이 모여 이재명을 엮기 위한 '세미나'를 열고 서로 진술을 맞췄으며, 회유와 압박이 지속되었다고 법정에서 구체적으로 증언함.",
        "[7화] 안부수 회장 대동 수사 정황: 안 회장이 2023년 당시 수원지검에 빈번하게 소환되는 과정에서 쌍방울 김성태 등 피의자들과 대면 미팅을 가졌으며, 압박 하에 진술을 조율했다는 관련자들의 정황 법정 진술."
      ]
    }
  ];

  const dbData = {
    articles: INITIAL_ARTICLES,
    table: initialTable
  };

  // 로컬 파일에 초기 쓰기
  fs.writeFileSync(DB_PATH, JSON.stringify(dbData, null, 2), 'utf-8');
  return dbData;
}

// 1. 전체 데이터 가져오기
app.get('/api/data', async (req, res) => {
  try {
    const data = await loadDatabase();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. 데이터 초기화 (원본 17개 기사 반영 상태로 리셋)
app.post('/api/reset', async (req, res) => {
  try {
    if (fs.existsSync(DB_PATH)) {
      fs.unlinkSync(DB_PATH);
    }
    const data = await loadDatabase();
    res.json({ message: "Database reset to original 17 articles default", data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. 개별 셀 수정 API (증언만 수정 가능하도록 제한적 설계 반영 가능)
app.post('/api/edit-cell', async (req, res) => {
  try {
    const { rowId, field, value } = req.body;
    
    // 보안 및 요건상 'testimony' 열만 프론트엔드에서 수정하도록 처리
    if (field !== 'testimony') {
      return res.status(403).json({ error: "행위, 공소사실, 주장은 수정할 수 없습니다. 주요 증언(testimony)만 수정 가능합니다." });
    }

    const data = await loadDatabase();
    const targetRow = data.table.find(row => row.id === rowId);
    if (!targetRow) {
      return res.status(404).json({ error: "Row not found" });
    }

    targetRow.testimony = Array.isArray(value) ? value : value.split('\n').filter(Boolean);

    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
    res.json({ success: true, row: targetRow });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. 기사 URL 분석 및 사실 업데이트 API
app.post('/api/analyze-article', async (req, res) => {
  try {
    const { url, manualText, apiKey } = req.body;
    let articleTitle = "";
    let articleContent = "";
    let articleId = "";

    // URL에서 CNTN_CD(오마이뉴스 기사 코드) 파싱
    if (url) {
      try {
        const urlObj = new URL(url);
        articleId = urlObj.searchParams.get("CNTN_CD");
      } catch (e) {
        const match = url.match(/CNTN_CD=([A-Za-z0-9]+)/);
        if (match) articleId = match[1];
      }
    }

    const data = await loadDatabase();

    // 1. 기존 17개 기사에 등록된 기사인지 체크
    if (articleId && data.articles.find(a => a.id === articleId)) {
      return res.status(400).json({ error: "해당 기사는 이미 초기 데이터베이스(17개 기사 사실 업데이트)에 반영되어 있습니다." });
    }

    // 2. 실시간 스크래핑 및 LLM 분석 수행
    if (url) {
      console.log(`Scraping article from URL: ${url}`);
      try {
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept-Language': 'ko-KR,ko;q=0.9,en-US;q=0.8,en;q=0.7'
          },
          timeout: 8000
        });

        const $ = cheerio.load(response.data);
        articleTitle = $('h2.article_tit').text().trim() || $('title').text().trim() || '오마이뉴스 신규 보도';
        
        const contentSelectors = [
          'div.at_contents',
          'div.at_content',
          'div.content_box',
          '#at_contents',
          '.at_contents p',
          'article'
        ];

        let contentText = '';
        for (const selector of contentSelectors) {
          const element = $(selector);
          if (element.length > 0) {
            contentText = element.text().trim();
            if (contentText.length > 200) break;
          }
        }
        
        articleContent = contentText || manualText || "";
        
        const dateText = $('.info-list li').eq(0).text().trim() || $('.information .lis-date').text().trim() || new Date().toLocaleDateString('ko-KR');
        const reporterName = $('.lk_my strong').text().trim() || $('.lis-name').text().trim() || '오마이뉴스 기자';

        articleContent = `[기사 제목: ${articleTitle}]\n[작성일: ${dateText}]\n[기자: ${reporterName}]\n\n${articleContent}`;
      } catch (err) {
        console.error("Scraping failed", err);
        if (!manualText) {
          return res.status(400).json({ error: "기사 스크래핑에 실패했습니다. 본문 텍스트를 수동 입력창에 붙여넣어 주세요." });
        }
        articleContent = manualText;
        articleTitle = "수동 입력된 신규 보도";
      }
    } else {
      articleContent = manualText;
      articleTitle = "수동 입력된 신규 텍스트";
    }

    if (!articleContent || articleContent.trim().length < 50) {
      return res.status(400).json({ error: "분석할 기사 내용이 너무 짧습니다." });
    }

    // 3. Gemini API 연동을 통한 사실 분석
    const finalApiKey = apiKey || process.env.GEMINI_API_KEY;
    if (!finalApiKey) {
      return res.status(400).json({
        error: "새로운 기사를 실시간 분석하려면 Gemini API Key가 필요합니다. UI 설정창에 입력하거나 서버 .env 파일에 입력해 주세요."
      });
    }

    console.log("Analyzing new article with Gemini API...");
    const genAI = new GoogleGenerativeAI(finalApiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      generationConfig: { responseMimeType: "application/json" }
    });

    const prompt = `
당신은 법률 전문 분석 AI입니다. 다음은 이화영 전 경기도 평화부지사 재판의 신규 보도 기사 본문입니다.
이 기사에서 피고인의 혐의를 흔드는 "새로운 법정 증언, 반박 사실, 또는 증거 배제 결정" 등 '주요 사실'을 요약하여 추출해 주세요.

[분석할 기사 본문]
${articleContent}

[반환 형식 요구사항]
반드시 다음 JSON 스키마를 만족하는 구조의 JSON 객체로만 응답하세요. 백틱(\`\`\`)이나 'json' 표시 없이 순수 JSON만 반환해야 합니다.

JSON schema:
{
  "title": "기사 제목",
  "date": "기사 날짜 (포맷: YYYY.MM.DD)",
  "reporter": "기자 이름",
  "key_findings": [
    {
      "category": "아래 5가지 카테고리 중 반드시 하나를 지정하십시오: '후원금 모금', '묘목 지원', '밀가루 지원', '연어 술파티', '기타'",
      "charge": "정치자금법 위반, 직권남용권리행사방해, 위계공무집행방해, 지방재정법 위반, 국회증언감정법 위반 중 연관된 법적 혐의",
      "summary": "법정에서 새로 확인되었거나 증언/반박된 사실 요약 (정갈한 법조 보도 스타일로 1~2문장, 명사형 종결인 '~함', '~라고 증언함' 형태로 작성)"
    }
  ]
}

주의:
- 기사에 구체적인 법정 증언이나 재판 쟁점 반박에 대한 새로운 사실이 언급되지 않았다면 'key_findings'를 빈 배열로 리턴하십시오.
- 행위나 공소사실 자체를 가공하지 말고, 오직 '주요 증언 및 반박'에 들어갈 사실만 요약하십시오.
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    console.log("Gemini API Response:", responseText);

    let parsedResult;
    try {
      parsedResult = JSON.parse(responseText);
    } catch (parseErr) {
      const cleanJson = responseText.replace(/```json/g, "").replace(/```/g, "").trim();
      parsedResult = JSON.parse(cleanJson);
    }

    const actualId = articleId || `custom-${Date.now()}`;

    // 신규 기사 목록에 저장
    data.articles.push({
      id: actualId,
      url: url || "manual-input",
      title: parsedResult.title || articleTitle,
      date: parsedResult.date || new Date().toLocaleDateString('ko-KR'),
      reporter: parsedResult.reporter || '기자 정보 없음',
      processedAt: new Date().toISOString()
    });

    // 테이블 내용 보강
    let addedCount = 0;
    const addedSummaries = [];
    if (parsedResult.key_findings && Array.isArray(parsedResult.key_findings)) {
      parsedResult.key_findings.forEach(finding => {
        // 기존 혐의 매칭 찾기
        const matchedRow = data.table.find(row => {
          const catMatch = row.behavior.includes(finding.category);
          const chargeMatch = row.charge.includes(finding.charge);
          return catMatch || chargeMatch;
        });

        // 17개 보도 이후 새롭게 알게 된 사실이므로 [신규] 머리글 부착
        const formattedSummary = `[신규 기사] ${finding.summary}`;

        if (matchedRow) {
          if (!matchedRow.testimony.includes(formattedSummary)) {
            matchedRow.testimony.unshift(formattedSummary);
            addedCount++;
            addedSummaries.push(formattedSummary);
          }
        } else {
          // 일치하는 혐의가 없는 경우 기타(신규 혐의) 추가
          data.table.push({
            id: `row-new-${Date.now()}`,
            behavior: `${finding.category} (신규 관련 행위)`,
            charge: finding.charge || "신규 혐의",
            prosecutionClaim: "기사 분석 결과 자동 생성",
            defenseClaim: "기사 분석 결과 자동 생성",
            testimony: [formattedSummary]
          });
          addedCount++;
          addedSummaries.push(formattedSummary);
        }
      });
    }

    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');

    res.json({
      success: true,
      title: parsedResult.title || articleTitle,
      date: parsedResult.date || new Date().toLocaleDateString('ko-KR'),
      reporter: parsedResult.reporter || '정보 없음',
      key_findings: parsedResult.key_findings || [],
      addedCount,
      addedSummaries,
      updatedDatabase: data
    });

  } catch (err) {
    console.error("Gemini processing error:", err);
    res.status(500).json({ error: "신규 기사 분석 실패: " + err.message });
  }
});

// 정적 파일 서빙
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
