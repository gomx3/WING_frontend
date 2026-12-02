export type SentimentLabel = 'positive' | 'negative' | 'neutral'

export interface PresetEdge {
    source: string
    target: string
    /** 0 ~ 1 (링크 두께/투명도에 사용) */
    weight: number
    /** -1 ~ 1 */
    sentiment: number
    /** 수집된 기사 수 (무한 스크롤 페이지 수를 결정) */
    collectedCount: number
}

export interface GraphPreset {
    id: number
    name: string
    /** 생성 시점 (며칠 전) */
    createdDaysAgo: number
    mainKeyword: string
    subKeywords: string[]
    edges: PresetEdge[]
}

/**
 * 기본 제공 그래프 (로그인 직후 사이드바 "내 그래프"에 보이는 목록)
 *
 * 국내/해외 종목, 긍정/부정/중립 엣지, 기사 수가 많은 엣지와 적은 엣지를
 * 모두 포함해 UI 분기를 전부 확인할 수 있도록 구성했습니다.
 */
export const GRAPH_PRESETS: GraphPreset[] = [
    {
        id: 1,
        name: '삼성전자 · 반도체 공급망',
        createdDaysAgo: 1,
        mainKeyword: '삼성전자',
        subKeywords: ['HBM', '파운드리', '엔비디아', '미국 관세', '환율', '메모리 가격', '스마트폰'],
        edges: [
            { source: '삼성전자', target: 'HBM', weight: 0.94, sentiment: 0.62, collectedCount: 58 },
            { source: '삼성전자', target: '메모리 가격', weight: 0.86, sentiment: 0.41, collectedCount: 47 },
            { source: '삼성전자', target: '파운드리', weight: 0.74, sentiment: 0.05, collectedCount: 36 },
            { source: '삼성전자', target: '엔비디아', weight: 0.69, sentiment: 0.55, collectedCount: 41 },
            { source: '삼성전자', target: '미국 관세', weight: 0.58, sentiment: -0.48, collectedCount: 29 },
            { source: '삼성전자', target: '환율', weight: 0.46, sentiment: -0.22, collectedCount: 24 },
            { source: '삼성전자', target: '스마트폰', weight: 0.38, sentiment: -0.03, collectedCount: 18 },
            { source: 'HBM', target: '엔비디아', weight: 0.72, sentiment: 0.68, collectedCount: 33 },
            { source: 'HBM', target: '메모리 가격', weight: 0.61, sentiment: 0.37, collectedCount: 21 },
            { source: '미국 관세', target: '환율', weight: 0.34, sentiment: -0.31, collectedCount: 12 },
        ],
    },
    {
        id: 2,
        name: '엔비디아 · AI 가속기 사이클',
        createdDaysAgo: 3,
        mainKeyword: '엔비디아',
        subKeywords: ['AI 반도체', '데이터센터', '빅테크 설비투자', 'TSMC', '수출 규제', '전력 인프라', '로보틱스'],
        edges: [
            { source: '엔비디아', target: 'AI 반도체', weight: 0.97, sentiment: 0.71, collectedCount: 62 },
            { source: '엔비디아', target: '데이터센터', weight: 0.88, sentiment: 0.58, collectedCount: 54 },
            { source: '엔비디아', target: '빅테크 설비투자', weight: 0.81, sentiment: 0.49, collectedCount: 44 },
            { source: '엔비디아', target: 'TSMC', weight: 0.7, sentiment: 0.12, collectedCount: 31 },
            { source: '엔비디아', target: '수출 규제', weight: 0.64, sentiment: -0.57, collectedCount: 38 },
            { source: '엔비디아', target: '전력 인프라', weight: 0.52, sentiment: -0.18, collectedCount: 22 },
            { source: '엔비디아', target: '로보틱스', weight: 0.41, sentiment: 0.33, collectedCount: 16 },
            { source: 'AI 반도체', target: '데이터센터', weight: 0.76, sentiment: 0.52, collectedCount: 28 },
            { source: '데이터센터', target: '전력 인프라', weight: 0.59, sentiment: -0.24, collectedCount: 19 },
            { source: '수출 규제', target: 'TSMC', weight: 0.44, sentiment: -0.36, collectedCount: 14 },
        ],
    },
    {
        id: 3,
        name: '테슬라 · 전기차 전환',
        createdDaysAgo: 8,
        mainKeyword: '테슬라',
        subKeywords: ['전기차 보조금', '배터리', '자율주행', '중국 시장', '리튬 가격', '로보택시'],
        edges: [
            { source: '테슬라', target: '자율주행', weight: 0.9, sentiment: 0.44, collectedCount: 51 },
            { source: '테슬라', target: '전기차 보조금', weight: 0.83, sentiment: -0.52, collectedCount: 43 },
            { source: '테슬라', target: '중국 시장', weight: 0.75, sentiment: -0.29, collectedCount: 37 },
            { source: '테슬라', target: '배터리', weight: 0.68, sentiment: 0.08, collectedCount: 26 },
            { source: '테슬라', target: '로보택시', weight: 0.57, sentiment: 0.61, collectedCount: 23 },
            { source: '테슬라', target: '리튬 가격', weight: 0.39, sentiment: 0.27, collectedCount: 15 },
            { source: '배터리', target: '리튬 가격', weight: 0.66, sentiment: 0.31, collectedCount: 20 },
            { source: '자율주행', target: '로보택시', weight: 0.71, sentiment: 0.56, collectedCount: 17 },
            { source: '전기차 보조금', target: '중국 시장', weight: 0.35, sentiment: -0.14, collectedCount: 11 },
        ],
    },
    {
        id: 4,
        name: 'SK하이닉스 · 메모리 사이클',
        createdDaysAgo: 14,
        mainKeyword: 'SK하이닉스',
        subKeywords: ['HBM', 'D램 가격', '낸드플래시', '설비투자', '중국 리스크', '환율'],
        edges: [
            { source: 'SK하이닉스', target: 'HBM', weight: 0.96, sentiment: 0.74, collectedCount: 56 },
            { source: 'SK하이닉스', target: 'D램 가격', weight: 0.87, sentiment: 0.46, collectedCount: 45 },
            { source: 'SK하이닉스', target: '설비투자', weight: 0.63, sentiment: 0.11, collectedCount: 27 },
            { source: 'SK하이닉스', target: '낸드플래시', weight: 0.55, sentiment: -0.07, collectedCount: 21 },
            { source: 'SK하이닉스', target: '중국 리스크', weight: 0.49, sentiment: -0.44, collectedCount: 25 },
            { source: 'SK하이닉스', target: '환율', weight: 0.37, sentiment: -0.19, collectedCount: 13 },
            { source: 'HBM', target: 'D램 가격', weight: 0.72, sentiment: 0.53, collectedCount: 24 },
            { source: '설비투자', target: 'D램 가격', weight: 0.42, sentiment: 0.22, collectedCount: 10 },
        ],
    },
]
