import {
    CompanyNewsItem,
    MomentumItem,
    PriceMaItem,
    RecommendationResponse,
    RsiItem,
} from '@/types/analysis'
import { createRandom, hashSeed } from '../random'
import { COMPANY_NEWS_SOURCES, COMPANY_NEWS_SUMMARY, COMPANY_NEWS_TEMPLATES } from './news'
import { FALLBACK_SYMBOLS, SYMBOL_MAP, SymbolInfo } from './keywords'

/** 차트에 노출할 영업일 수 */
const VISIBLE_DAYS = 30
/** 이동평균/RSI/모멘텀 계산을 위해 내부적으로 더 긴 시계열을 만듭니다. */
const HISTORY_DAYS = 160

const toYmd = (date: Date) => date.toISOString().slice(0, 10)

/**
 * 키워드로 종목을 추론합니다.
 * 매핑이 있으면 그 종목, 없으면 키워드 해시로 후보 중 하나를 고릅니다(항상 같은 결과).
 */
export const resolveSymbol = (keywords: string[]): SymbolInfo => {
    for (const keyword of keywords) {
        const matched = SYMBOL_MAP[keyword]
        if (matched) return matched
    }

    // 부분 일치도 한 번 시도 ('삼성전자 실적' 같은 입력 대응)
    for (const keyword of keywords) {
        const key = Object.keys(SYMBOL_MAP).find((k) => keyword.includes(k) || k.includes(keyword))
        if (key) return SYMBOL_MAP[key]
    }

    return FALLBACK_SYMBOLS[hashSeed(keywords.join(',')) % FALLBACK_SYMBOLS.length]
}

export const findSymbolInfo = (symbol: string): SymbolInfo | undefined =>
    Object.values(SYMBOL_MAP).find((info) => info.symbol === symbol) ??
    FALLBACK_SYMBOLS.find((info) => info.symbol === symbol)

/** 주말을 건너뛴 영업일 배열 (과거 → 현재) */
const businessDays = (count: number): Date[] => {
    const days: Date[] = []
    const cursor = new Date()
    cursor.setHours(0, 0, 0, 0)

    while (days.length < count) {
        const day = cursor.getDay()
        if (day !== 0 && day !== 6) days.unshift(new Date(cursor))
        cursor.setDate(cursor.getDate() - 1)
    }

    return days
}

interface Series {
    dates: Date[]
    closes: number[]
}

/** 종목별 종가 시계열 (랜덤 워크 + 완만한 추세 + 사이클) */
const buildSeries = (symbol: string, isDomestic: boolean): Series => {
    const info = findSymbolInfo(symbol)
    const random = createRandom(`series:${symbol}`)

    const basePrice = info?.basePrice ?? (isDomestic ? 65000 : 150)
    const tick = isDomestic ? Math.max(10, Math.round(basePrice * 0.0005)) : 0.01
    const drift = random.float(-0.0012, 0.0022)
    const volatility = random.float(0.009, 0.021)
    const cyclePeriod = random.int(28, 52)

    const dates = businessDays(HISTORY_DAYS)
    const closes: number[] = []

    let price = basePrice * random.float(0.82, 0.95)

    for (let i = 0; i < HISTORY_DAYS; i++) {
        const shock = (random.next() - 0.5) * 2 * volatility
        const cycle = Math.sin((i / cyclePeriod) * Math.PI * 2) * volatility * 0.6

        price = price * (1 + drift + shock + cycle)
        price = Math.max(price, basePrice * 0.35)

        closes.push(Math.round(price / tick) * tick)
    }

    return { dates, closes }
}

const movingAverage = (closes: number[], index: number, period: number): number | null => {
    if (index + 1 < period) return null

    const window = closes.slice(index + 1 - period, index + 1)
    const sum = window.reduce((acc, v) => acc + v, 0)

    return Number((sum / period).toFixed(2))
}

export const buildPriceMa = (symbol: string, isDomestic: boolean): PriceMaItem[] => {
    const { dates, closes } = buildSeries(symbol, isDomestic)

    return closes
        .map((close, index) => ({
            date: toYmd(dates[index]),
            close: Number(close.toFixed(2)),
            ma20: movingAverage(closes, index, 20),
            ma60: movingAverage(closes, index, 60),
        }))
        .slice(-VISIBLE_DAYS)
}

/** 생성한 종가로 실제 RSI(14) 를 계산 — 차트의 과매수/과매도 구간이 자연스럽게 나옵니다. */
export const buildRsi = (symbol: string, isDomestic: boolean, period = 14): RsiItem[] => {
    const { dates, closes } = buildSeries(symbol, isDomestic)
    const result: RsiItem[] = []

    let avgGain = 0
    let avgLoss = 0

    for (let i = 1; i < closes.length; i++) {
        const change = closes[i] - closes[i - 1]
        const gain = Math.max(change, 0)
        const loss = Math.max(-change, 0)

        if (i <= period) {
            avgGain += gain / period
            avgLoss += loss / period
            if (i < period) continue
        } else {
            avgGain = (avgGain * (period - 1) + gain) / period
            avgLoss = (avgLoss * (period - 1) + loss) / period
        }

        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss
        const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + rs)

        result.push({ date: toYmd(dates[i]), rsi: Number(rsi.toFixed(2)) })
    }

    return result.slice(-VISIBLE_DAYS)
}

/** Momentum(14) = 종가 - 14영업일 전 종가 */
export const buildMomentum = (symbol: string, isDomestic: boolean, period = 14): MomentumItem[] => {
    const { dates, closes } = buildSeries(symbol, isDomestic)
    const result: MomentumItem[] = []

    for (let i = period; i < closes.length; i++) {
        result.push({
            date: toYmd(dates[i]),
            mom: Number((closes[i] - closes[i - period]).toFixed(2)),
        })
    }

    return result.slice(-VISIBLE_DAYS)
}

export const buildRecommendation = (symbol: string, isDomestic: boolean): RecommendationResponse => {
    const info = findSymbolInfo(symbol)
    const random = createRandom(`recommendation:${symbol}`)

    const now = new Date()
    const period = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`

    return {
        strongBuy: random.int(4, 18),
        buy: random.int(6, 24),
        hold: random.int(3, 15),
        sell: random.int(0, 5),
        strongSell: random.int(0, 3),
        period,
        // 국내 종목은 대시보드 헤더에 "코드 (종목명)" 형태로 표시되므로 종목명을 내려줍니다.
        symbol: isDomestic ? info?.name ?? symbol : symbol,
    }
}

export const buildCompanyNews = (symbol: string): CompanyNewsItem[] => {
    const random = createRandom(`company-news:${symbol}`)
    const headlines = random.shuffle(COMPANY_NEWS_TEMPLATES).slice(0, 6)

    let timestamp = Math.floor(Date.now() / 1000) - random.int(1800, 7200)

    return headlines.map((template, index) => {
        timestamp -= random.int(4, 30) * 3600

        return {
            id: hashSeed(`${symbol}:${index}`) % 900000,
            category: 'company',
            datetime: timestamp,
            headline: template.replaceAll('{symbol}', symbol),
            image: '',
            related: symbol,
            source: random.pick(COMPANY_NEWS_SOURCES),
            summary: COMPANY_NEWS_SUMMARY,
            url: `https://example.com/mock-company-news/${symbol}/${index + 1}`,
        }
    })
}

/** 엣지 감성 가중 평균으로 WING 점수(±100) 계산 */
export const buildWingScore = (edges: { weight: number; sentiment_score: number }[]): number => {
    if (edges.length === 0) return 0

    const totalWeight = edges.reduce((acc, e) => acc + e.weight, 0)
    if (totalWeight === 0) return 0

    const weighted = edges.reduce((acc, e) => acc + e.weight * e.sentiment_score, 0) / totalWeight

    return Math.round(weighted * 100)
}
