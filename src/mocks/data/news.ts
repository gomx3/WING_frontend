/**
 * 엣지(키워드 쌍) 기사 제목 템플릿
 * `{a}` = 출발 키워드, `{b}` = 도착 키워드
 */
export const EDGE_NEWS_TEMPLATES = [
    '{a}, {b} 변수에 주가 변동성 확대',
    '“{b} 모멘텀 유효”… {a} 목표주가 상향',
    '{b} 쇼크에 {a} 투자심리 위축',
    '{a}·{b} 동반 강세… 외국인 순매수 전환',
    '{b} 둔화 우려에도 {a}는 버텼다',
    '[마켓뷰] {a}가 {b}에 민감해진 이유',
    '{a}, {b} 리스크 선반영 분석 나와',
    '증권가 “{a} 실적, {b}가 관건”',
    '{b} 지표 개선… {a} 수혜 기대감 확산',
    '{a} 주가, {b} 발표 앞두고 관망세',
    '[심층] {b} 국면 전환이 {a}에 남긴 숙제',
    '{a}, {b} 공급 차질 장기화 가능성 점검',
    '기관 자금 {a}로 유입… “{b} 저점 통과” 판단',
    '{b} 정책 불확실성에 {a} 투자의견 하향',
    '{a} 컨퍼런스콜 “{b} 영향 제한적”',
    '{b} 가격 반등… {a} 마진 개선 전망',
    '{a}, {b} 관련 신규 수주 공개',
    '“{b} 사이클 중반”… {a} 비중 확대 조언',
]

/** 기사 본문 요약 템플릿 */
export const EDGE_NEWS_DESCRIPTIONS = [
    '{a}의 주가 흐름이 {b} 관련 지표와 높은 상관관계를 보이고 있다는 분석이 나왔다. 증권가는 당분간 변동성이 이어질 것으로 전망했다.',
    '시장에서는 {b} 이슈가 {a}의 실적 추정치에 이미 상당 부분 반영됐다고 보고 있다. 다만 추가 악재가 나올 경우 재차 조정이 불가피하다는 지적도 있다.',
    '{b} 흐름이 돌아서면서 {a}에 대한 투자 의견도 엇갈리고 있다. 한 애널리스트는 “단기 반등보다 구조적 수요를 봐야 한다”고 말했다.',
    '{a} 관계자는 {b}와 관련한 불확실성에 대비해 재고와 설비 운용 계획을 조정 중이라고 밝혔다.',
    '{b} 지표가 예상치를 웃돌면서 {a}를 포함한 관련 종목에 매수세가 유입됐다. 외국인과 기관이 동반 순매수를 기록했다.',
]

/** 해외 종목 분석 패널용 영문 뉴스 템플릿 */
export const COMPANY_NEWS_TEMPLATES = [
    '{symbol} shares climb as demand outlook brightens',
    'Analysts lift {symbol} price target after earnings beat',
    '{symbol} faces margin pressure from rising input costs',
    'What the latest guidance means for {symbol} investors',
    '{symbol} expands capacity to meet AI-driven orders',
    'Institutional investors trim {symbol} stake in Q3 filings',
    '{symbol} rallies on upbeat sector data',
    'Regulatory review adds uncertainty for {symbol}',
]

export const COMPANY_NEWS_SOURCES = ['Reuters', 'Bloomberg', 'CNBC', 'MarketWatch', 'Yahoo Finance', 'Finnhub']

export const COMPANY_NEWS_SUMMARY =
    'Shares moved after the latest industry data release, with traders weighing near-term guidance against a longer demand cycle. (mock data)'
