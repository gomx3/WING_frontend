import { KeywordCount } from '@/types/search'

/** 인기 키워드 (GET /user/top-keywords) */
export const TOP_KEYWORDS: KeywordCount[] = [
    { name: '엔비디아', count: 1284 },
    { name: 'HBM', count: 1032 },
    { name: '삼성전자', count: 967 },
    { name: '미국 금리', count: 854 },
    { name: '테슬라', count: 790 },
    { name: 'SK하이닉스', count: 712 },
    { name: '환율', count: 668 },
    { name: '전기차 보조금', count: 541 },
    { name: '중동 리스크', count: 498 },
    { name: '비트코인', count: 455 },
]

/** 메인 키워드별 추천 서브 키워드 (POST /keywords/subkeywords) */
export const SUBKEYWORD_MAP: Record<string, string[]> = {
    삼성전자: ['HBM', '파운드리', '메모리 가격', '엔비디아', '미국 관세', '환율', '스마트폰', '설비투자'],
    SK하이닉스: ['HBM', 'D램 가격', '낸드플래시', '설비투자', '중국 리스크', '환율', '엔비디아'],
    엔비디아: ['AI 반도체', '데이터센터', '빅테크 설비투자', '수출 규제', 'TSMC', '전력 인프라', '로보틱스'],
    테슬라: ['전기차 보조금', '배터리', '자율주행', '중국 시장', '리튬 가격', '로보택시', '관세'],
    애플: ['아이폰', '중국 수요', '온디바이스 AI', '서비스 매출', '공급망', '환율'],
    현대차: ['전기차 보조금', '미국 관세', '환율', '하이브리드', '인도 시장', '로보틱스'],
    비트코인: ['미국 금리', 'ETF 자금', '반감기', '규제', '스테이블코인', '채굴 원가'],
    '미국 금리': ['연준', '물가', '고용지표', '국채 금리', '환율', '달러 인덱스'],
    환율: ['미국 금리', '달러 인덱스', '수출', '외국인 수급', '무역수지'],
    'AI 반도체': ['HBM', '엔비디아', '데이터센터', '전력 인프라', '수출 규제', 'TSMC'],
    '중동 리스크': ['유가', '해상 운임', '방산', '천연가스', '인플레이션'],
    유가: ['OPEC+', '중동 리스크', '정유', '인플레이션', '해상 운임'],
}

/**
 * 매핑이 없는 키워드를 위한 공용 풀
 * 실제 LLM 추천처럼 "그럴듯한 거시/산업 키워드"를 섞어 돌려줍니다.
 */
export const SUBKEYWORD_POOL: string[] = [
    '미국 금리',
    '환율',
    '수출',
    '실적 발표',
    '공급망',
    '규제',
    'AI 투자',
    '관세',
    '유가',
    '외국인 수급',
    '설비투자',
    '물가',
    '중국 수요',
    '점유율',
    '신제품',
    '배당',
]

interface SymbolInfo {
    /** 종목 코드 (국내는 6자리 숫자) */
    symbol: string
    /** 표시용 종목명 */
    name: string
    isDomestic: boolean
    /** 기준 가격 (국내 KRW, 해외 USD) */
    basePrice: number
}

/** 키워드 → 종목 매핑 (GET /analysis/graphs/:graphId/symbol 의 심볼 추론 결과) */
export const SYMBOL_MAP: Record<string, SymbolInfo> = {
    삼성전자: { symbol: '005930', name: '삼성전자', isDomestic: true, basePrice: 78600 },
    SK하이닉스: { symbol: '000660', name: 'SK하이닉스', isDomestic: true, basePrice: 192000 },
    현대차: { symbol: '005380', name: '현대차', isDomestic: true, basePrice: 243000 },
    네이버: { symbol: '035420', name: 'NAVER', isDomestic: true, basePrice: 215000 },
    카카오: { symbol: '035720', name: '카카오', isDomestic: true, basePrice: 41500 },
    LG에너지솔루션: { symbol: '373220', name: 'LG에너지솔루션', isDomestic: true, basePrice: 372000 },
    엔비디아: { symbol: 'NVDA', name: 'NVIDIA Corp', isDomestic: false, basePrice: 178 },
    테슬라: { symbol: 'TSLA', name: 'Tesla Inc', isDomestic: false, basePrice: 412 },
    애플: { symbol: 'AAPL', name: 'Apple Inc', isDomestic: false, basePrice: 268 },
    마이크로소프트: { symbol: 'MSFT', name: 'Microsoft Corp', isDomestic: false, basePrice: 482 },
    구글: { symbol: 'GOOGL', name: 'Alphabet Inc', isDomestic: false, basePrice: 196 },
    아마존: { symbol: 'AMZN', name: 'Amazon.com Inc', isDomestic: false, basePrice: 231 },
    TSMC: { symbol: 'TSM', name: 'TSMC ADR', isDomestic: false, basePrice: 284 },
    비트코인: { symbol: 'COIN', name: 'Coinbase Global', isDomestic: false, basePrice: 318 },
}

/** 매핑이 없을 때 사용할 후보 (키워드 해시로 결정론적으로 선택) */
export const FALLBACK_SYMBOLS: SymbolInfo[] = [
    { symbol: '005930', name: '삼성전자', isDomestic: true, basePrice: 78600 },
    { symbol: '000660', name: 'SK하이닉스', isDomestic: true, basePrice: 192000 },
    { symbol: 'NVDA', name: 'NVIDIA Corp', isDomestic: false, basePrice: 178 },
    { symbol: 'AAPL', name: 'Apple Inc', isDomestic: false, basePrice: 268 },
    { symbol: 'TSLA', name: 'Tesla Inc', isDomestic: false, basePrice: 412 },
]

export type { SymbolInfo }
