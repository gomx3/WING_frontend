import { ApiNews, News } from '@/types/graph'
import { GetSubkeywordsResponse } from '@/types/search'
import { MOCK_DELAY, MOCK_TREE_DELAY } from './config'
import { GraphRecord, mockDb } from './db'
import {
    buildCompanyNews,
    buildMomentum,
    buildPriceMa,
    buildRecommendation,
    buildRsi,
    buildWingScore,
    findSymbolInfo,
    resolveSymbol,
} from './data/analysis'
import { SUBKEYWORD_MAP, SUBKEYWORD_POOL, TOP_KEYWORDS } from './data/keywords'
import { createRandom } from './random'

export interface MockRequest {
    method: string
    path: string
    /** 쿼리 파라미터 */
    query: Record<string, string>
    /** 요청 본문 (JSON 파싱 결과) */
    body: Record<string, unknown>
    /** Authorization 헤더 값 */
    authorization?: string
    /** 경로 패턴에서 추출한 값 */
    pathParams: string[]
}

export interface MockResponse {
    status: number
    data: unknown
    /** 이 요청에만 적용할 지연 (ms) */
    delay?: number
}

type Handler = (req: MockRequest) => MockResponse

interface Route {
    method: string
    pattern: RegExp
    /** 로그인(Authorization 헤더) 필요 여부 */
    protected: boolean
    handler: Handler
}

const ok = (data: unknown, delay?: number): MockResponse => ({ status: 200, data, delay })
const fail = (status: number, message: string): MockResponse => ({ status, data: { statusCode: status, message } })

const toNumber = (value: string | undefined): number | undefined => {
    if (value === undefined || value === '') return undefined
    const parsed = Number(value)
    return Number.isNaN(parsed) ? undefined : parsed
}

const toBoolean = (value: string | undefined) => value === 'true' || value === '1'

const requireGraph = (graphId: number | undefined): { record?: GraphRecord; error?: MockResponse } => {
    if (graphId === undefined) return { error: fail(400, 'graphId 가 필요합니다.') }

    const record = mockDb.getGraph(graphId)
    if (!record) return { error: fail(404, `graphId ${graphId} 그래프를 찾을 수 없습니다.`) }

    return { record }
}

const graphNotFound = fail(404, '그래프를 찾을 수 없습니다.')

/** 커서 기반 페이지네이션 (최신순) */
const paginateNews = (items: News[], take: number, cursor?: number): ApiNews => {
    const sorted = [...items].sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime())

    const startIndex = cursor ? sorted.findIndex((item) => item.id === cursor) + 1 : 0
    const page = sorted.slice(startIndex, startIndex + take)

    return {
        items: page,
        meta: {
            hasNextPage: startIndex + take < sorted.length,
            nextCursor: page.length > 0 ? page[page.length - 1].id : 0,
        },
    }
}

/**
 * `symbol` / `isDomestic` 쿼리를 해석해 생성 함수에 넘겨 줍니다.
 * `isDomestic` 이 빠져 있으면 심볼 매핑에서 추론합니다.
 */
const withSymbol = (req: MockRequest, build: (symbol: string, isDomestic: boolean) => unknown): MockResponse => {
    const symbol = req.query.symbol
    if (!symbol) return fail(400, 'symbol 이 필요합니다.')

    const info = findSymbolInfo(symbol)
    const isDomestic = req.query.isDomestic !== undefined ? toBoolean(req.query.isDomestic) : info?.isDomestic ?? false

    return ok(build(symbol, isDomestic))
}

export const routes: Route[] = [
    /* ---------------------------------- 인증 ---------------------------------- */
    {
        method: 'POST',
        pattern: /^\/user\/signup$/,
        protected: false,
        handler: ({ body }) => {
            const id = String(body.id ?? '')
            const password = String(body.password ?? '')

            if (!id || !password) return fail(400, '아이디와 비밀번호를 입력해 주세요.')
            if (id === 'taken') return fail(409, '이미 사용 중인 아이디입니다.')

            return ok(id)
        },
    },
    {
        method: 'POST',
        pattern: /^\/user\/login$/,
        protected: false,
        handler: ({ body }) => {
            const id = String(body.id ?? '')
            const password = String(body.password ?? '')

            if (!id || !password) return fail(400, '아이디와 비밀번호를 입력해 주세요.')

            // 로그인 실패 UI 확인용: 비밀번호가 'wrong' 이면 401
            if (password === 'wrong') return fail(401, '아이디 또는 비밀번호가 올바르지 않습니다.')

            return ok({ accessToken: `mock-access-token.${id}.${Date.now()}`, id })
        },
    },

    /* --------------------------------- 키워드 --------------------------------- */
    {
        method: 'POST',
        pattern: /^\/keywords\/subkeywords$/,
        protected: false,
        handler: ({ body }) => {
            const mainKeyword = String(body.mainKeyword ?? '').trim()
            const count = Number(body.count ?? 7)

            if (!mainKeyword) return fail(400, 'mainKeyword 가 필요합니다.')

            const random = createRandom(`subkeywords:${mainKeyword}`)
            const mapped = SUBKEYWORD_MAP[mainKeyword]

            const candidates = mapped ?? random.shuffle(SUBKEYWORD_POOL)
            const subKeywords = candidates.filter((keyword) => keyword !== mainKeyword).slice(0, Math.max(count, 1))

            const response: GetSubkeywordsResponse = { mainKeyword, subKeywords }

            return ok(response, MOCK_DELAY * 1.6)
        },
    },
    {
        method: 'GET',
        pattern: /^\/user\/top-keywords$/,
        protected: true,
        handler: () => ok(TOP_KEYWORDS),
    },

    /* --------------------------------- 그래프 --------------------------------- */
    {
        method: 'GET',
        pattern: /^\/user\/tree\/by-keywords$/,
        protected: true,
        handler: ({ query }) => {
            const mainKeyword = (query.mainKeyword ?? '').trim()
            const subKeywords = (query.subKeywords ?? '')
                .split(',')
                .map((keyword) => keyword.trim())
                .filter(Boolean)

            if (!mainKeyword) return fail(400, 'mainKeyword 가 필요합니다.')

            const record = mockDb.createGraph(mainKeyword, subKeywords)

            return ok(
                {
                    graphId: record.graph.id,
                    savedNodes: record.nodes.length,
                    savedEdges: record.edges.length,
                    savedNews: record.news.length,
                },
                MOCK_TREE_DELAY
            )
        },
    },
    {
        method: 'GET',
        pattern: /^\/user\/graphs$/,
        protected: true,
        handler: () => ok(mockDb.listGraphs()),
    },
    {
        method: 'PATCH',
        pattern: /^\/user\/graphs\/(\d+)$/,
        protected: true,
        handler: ({ pathParams, body }) => {
            const graphId = Number(pathParams[0])
            const name = String(body.name ?? '').trim()

            if (!name) return fail(400, '그래프 이름을 입력해 주세요.')

            const updated = mockDb.renameGraph(graphId, name)
            if (!updated) return fail(404, `graphId ${graphId} 그래프를 찾을 수 없습니다.`)

            return ok(updated)
        },
    },
    {
        method: 'DELETE',
        pattern: /^\/user\/graphs\/(\d+)$/,
        protected: true,
        handler: ({ pathParams }) => {
            const graphId = Number(pathParams[0])

            const deleted = mockDb.deleteGraph(graphId)
            if (!deleted) return fail(404, `graphId ${graphId} 그래프를 찾을 수 없습니다.`)

            return ok(deleted)
        },
    },
    {
        method: 'GET',
        pattern: /^\/user\/nodes\/by-graph$/,
        protected: true,
        handler: ({ query }) => {
            const { record, error } = requireGraph(toNumber(query.graphId))
            if (!record) return error ?? graphNotFound

            return ok(record.nodes)
        },
    },
    {
        method: 'GET',
        pattern: /^\/user\/edges\/by-graph$/,
        protected: true,
        handler: ({ query }) => {
            const { record, error } = requireGraph(toNumber(query.graphId))
            if (!record) return error ?? graphNotFound

            return ok(record.edges)
        },
    },
    {
        method: 'GET',
        pattern: /^\/user\/news\/by-graph$/,
        protected: true,
        handler: ({ query }) => {
            const { record, error } = requireGraph(toNumber(query.graphId))
            if (!record) return error ?? graphNotFound

            return ok(paginateNews(record.news, toNumber(query.take) ?? 20, toNumber(query.cursor)))
        },
    },
    {
        method: 'GET',
        pattern: /^\/user\/news\/by-edge$/,
        protected: true,
        handler: ({ query }) => {
            const { record, error } = requireGraph(toNumber(query.graphId))
            if (!record) return error ?? graphNotFound

            const startPoint = query.startPoint ?? ''
            const endPoint = query.endPoint ?? ''

            // 엣지는 방향이 없으므로 양방향 모두 매칭합니다.
            const items = record.news.filter(
                (item) =>
                    (item.startPoint === startPoint && item.endPoint === endPoint) ||
                    (item.startPoint === endPoint && item.endPoint === startPoint)
            )

            return ok(paginateNews(items, toNumber(query.take) ?? 20, toNumber(query.cursor)))
        },
    },
    {
        method: 'GET',
        pattern: /^\/user\/(\d+)\/wing-score$/,
        protected: true,
        handler: ({ pathParams }) => {
            const graphId = Number(pathParams[0])
            const { record, error } = requireGraph(graphId)
            if (!record) return error ?? graphNotFound

            return ok({ graphId, wingScore: buildWingScore(record.edges) })
        },
    },

    /* --------------------------------- 종목 분석 -------------------------------- */
    {
        method: 'GET',
        pattern: /^\/analysis\/graphs\/(\d+)\/symbol$/,
        protected: true,
        handler: ({ pathParams }) => {
            const graphId = Number(pathParams[0])
            const { record, error } = requireGraph(graphId)
            if (!record) return error ?? graphNotFound

            const info = resolveSymbol([record.mainKeyword, ...record.allKeywords])

            return ok({
                graphId,
                mainKeyword: record.mainKeyword,
                allKeywords: record.allKeywords,
                symbol: info.symbol,
                isDomestic: info.isDomestic,
            })
        },
    },
    {
        method: 'GET',
        pattern: /^\/analysis\/price-ma$/,
        protected: true,
        handler: (req) => withSymbol(req, buildPriceMa),
    },
    {
        method: 'GET',
        pattern: /^\/analysis\/rsi$/,
        protected: true,
        handler: (req) => withSymbol(req, buildRsi),
    },
    {
        method: 'GET',
        pattern: /^\/analysis\/momentum$/,
        protected: true,
        handler: (req) => withSymbol(req, buildMomentum),
    },
    {
        method: 'GET',
        pattern: /^\/analysis\/recommendation$/,
        protected: true,
        handler: (req) => withSymbol(req, buildRecommendation),
    },
    {
        method: 'GET',
        pattern: /^\/analysis\/company-news$/,
        protected: true,
        handler: (req) => withSymbol(req, (symbol) => buildCompanyNews(symbol)),
    },
]

export const resolveRoute = (method: string, path: string) => {
    for (const route of routes) {
        if (route.method !== method) continue

        const matched = route.pattern.exec(path)
        if (!matched) continue

        return { route, pathParams: matched.slice(1) }
    }

    return undefined
}
