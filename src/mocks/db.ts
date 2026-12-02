import { ApiEdge, ApiNode, News, SimpleGraph } from '@/types/graph'
import { GRAPH_PRESETS, GraphPreset, PresetEdge, SentimentLabel } from './data/graphs'
import { EDGE_NEWS_DESCRIPTIONS, EDGE_NEWS_TEMPLATES } from './data/news'
import { SUBKEYWORD_POOL } from './data/keywords'
import { createRandom } from './random'

export const MOCK_USER_ID = 'demo'

/** 사용자가 만든 그래프/수정 내역을 보관하는 localStorage 키 */
const STORAGE_KEY = 'wing-mock-db'

/** 한 엣지당 생성할 기사 수 상한 (무한 스크롤 확인용으로 충분한 양) */
const MAX_NEWS_PER_EDGE = 60

const DAY = 24 * 60 * 60 * 1000

export const toSentimentLabel = (score: number): SentimentLabel => {
    if (score > 0.15) return 'positive'
    if (score < -0.15) return 'negative'
    return 'neutral'
}

interface GraphRecord {
    graph: SimpleGraph
    mainKeyword: string
    allKeywords: string[]
    nodes: ApiNode[]
    edges: ApiEdge[]
    news: News[]
}

/**
 * 새로고침 후에도 데모 상태가 유지되도록 저장하는 최소 정보
 * (그래프 본문은 키워드로부터 결정론적으로 다시 생성되므로 저장하지 않습니다)
 */
interface StoredState {
    created: { id: number; name: string; mainKeyword: string; subKeywords: string[]; createdAt: string }[]
    renamed: Record<number, string>
    deleted: number[]
    nextGraphId: number
}

interface MockDb {
    graphs: Map<number, GraphRecord>
    /** localStorage 에 저장되는 변경 내역 */
    state: StoredState
    nextGraphId: number
    nextNodeId: number
    nextEdgeId: number
    nextNewsId: number
    createdAt: number
}

const fill = (template: string, a: string, b: string) => template.replaceAll('{a}', a).replaceAll('{b}', b)

/** 엣지 하나에 대한 기사 목록 생성 (최신순) */
const buildNewsForEdge = (db: MockDb, graphId: number, edge: ApiEdge, baseTime: number): News[] => {
    const random = createRandom(`news:${graphId}:${edge.startPoint}:${edge.endPoint}`)
    const count = Math.min(edge.collectedCount, MAX_NEWS_PER_EDGE)

    const titles = random.shuffle(EDGE_NEWS_TEMPLATES)
    const items: News[] = []

    // 최신 기사부터 생성하면서 과거로 거슬러 내려갑니다.
    let cursorTime = baseTime - random.int(20, 400) * 60 * 1000

    for (let i = 0; i < count; i++) {
        const template = titles[i % titles.length]
        const suffix = i >= titles.length ? ` (${Math.floor(i / titles.length) + 1}보)` : ''

        items.push({
            id: db.nextNewsId++,
            userID: MOCK_USER_ID,
            graphId,
            startPoint: edge.startPoint,
            endPoint: edge.endPoint,
            pubDate: new Date(cursorTime).toISOString(),
            link: `https://example.com/mock-news/${graphId}/${encodeURIComponent(edge.startPoint)}-${encodeURIComponent(
                edge.endPoint
            )}/${i + 1}`,
            title: fill(template, edge.startPoint, edge.endPoint) + suffix,
            description: fill(random.pick(EDGE_NEWS_DESCRIPTIONS), edge.startPoint, edge.endPoint),
        })

        // 최신 기사는 촘촘하게, 오래된 기사는 느슨하게 분포
        const gapMinutes = random.int(30, 180) + i * random.int(20, 90)
        cursorTime -= gapMinutes * 60 * 1000
    }

    return items
}

const buildGraphRecord = (db: MockDb, preset: GraphPreset): GraphRecord => {
    const { id: graphId, mainKeyword, subKeywords, edges: presetEdges } = preset
    const random = createRandom(`graph:${graphId}:${mainKeyword}`)

    const createdAt = new Date(db.createdAt - preset.createdDaysAgo * DAY)

    const nodeNames = [mainKeyword, ...subKeywords]

    const weightOf = (name: string) => {
        if (name === mainKeyword) return 1
        const related = presetEdges.filter((e) => e.source === name || e.target === name)
        if (related.length === 0) return 0.3
        return Math.max(...related.map((e) => e.weight))
    }

    const nodes: ApiNode[] = nodeNames.map((name) => ({
        id: db.nextNodeId++,
        userID: MOCK_USER_ID,
        graphId,
        name,
        weight: Number(weightOf(name).toFixed(2)),
        kind: name === mainKeyword ? 'MAIN' : 'SUB',
    }))

    const edges: ApiEdge[] = presetEdges.map((edge) => ({
        id: db.nextEdgeId++,
        userID: MOCK_USER_ID,
        graphId,
        startPoint: edge.source,
        endPoint: edge.target,
        weight: edge.weight,
        sentiment_score: edge.sentiment,
        sentiment_label: toSentimentLabel(edge.sentiment),
        totalEstimated: Math.round(edge.collectedCount * random.float(1.4, 2.6)),
        collectedCount: edge.collectedCount,
    }))

    const news = edges.flatMap((edge) => buildNewsForEdge(db, graphId, edge, db.createdAt))

    return {
        graph: {
            id: graphId,
            userID: MOCK_USER_ID,
            name: preset.name,
            createdAt: createdAt.toISOString(),
            updatedAt: createdAt.toISOString(),
        },
        mainKeyword,
        allKeywords: nodeNames,
        nodes,
        edges,
        news,
    }
}

/**
 * 임의의 키워드 조합으로 그래프 구조를 만들어 냅니다.
 * (검색창에서 "분석하기"를 눌렀을 때 호출)
 */
const buildPresetFromKeywords = (graphId: number, mainKeyword: string, subKeywords: string[]): GraphPreset => {
    const random = createRandom(`new:${mainKeyword}:${subKeywords.join(',')}`)

    // 서브 키워드가 없으면 추천 풀에서 몇 개 붙여 그래프가 비지 않도록 합니다.
    const subs =
        subKeywords.length > 0
            ? subKeywords
            : random.shuffle(SUBKEYWORD_POOL.filter((k) => k !== mainKeyword)).slice(0, 4)

    const edges: PresetEdge[] = subs.map((sub, idx) => {
        const weight = Number(Math.max(0.3, 0.95 - idx * 0.09 - random.float(0, 0.06)).toFixed(2))

        return {
            source: mainKeyword,
            target: sub,
            weight,
            sentiment: random.round(-0.7, 0.75),
            collectedCount: random.int(11, 54),
        }
    })

    // 서브 키워드끼리의 연결도 일부 추가해 트리가 아닌 그래프 형태를 만듭니다.
    for (let i = 0; i + 1 < subs.length; i += 2) {
        edges.push({
            source: subs[i],
            target: subs[i + 1],
            weight: random.round(0.3, 0.7),
            sentiment: random.round(-0.6, 0.65),
            collectedCount: random.int(8, 26),
        })
    }

    return {
        id: graphId,
        name:
            subs.length > 1 ? `${mainKeyword} · ${subs[0]} 외 ${subs.length - 1}건` : `${mainKeyword} · ${subs[0]}`,
        createdDaysAgo: 0,
        mainKeyword,
        subKeywords: subs,
        edges,
    }
}

const emptyState = (): StoredState => ({ created: [], renamed: {}, deleted: [], nextGraphId: 1 })

const loadState = (): StoredState => {
    if (typeof window === 'undefined') return emptyState()

    try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (!raw) return emptyState()

        return { ...emptyState(), ...(JSON.parse(raw) as Partial<StoredState>) }
    } catch {
        return emptyState()
    }
}

const saveState = (db: MockDb) => {
    if (typeof window === 'undefined') return

    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db.state))
    } catch {
        // 저장에 실패해도 메모리 상태로 계속 동작합니다.
    }
}

const createDb = (): MockDb => {
    const state = loadState()

    const db: MockDb = {
        graphs: new Map(),
        state,
        nextGraphId: 1,
        nextNodeId: 1,
        nextEdgeId: 1,
        nextNewsId: 1,
        createdAt: Date.now(),
    }

    // 1. 기본 제공 그래프 (삭제한 것은 제외, 이름 변경은 반영)
    GRAPH_PRESETS.forEach((preset) => {
        db.nextGraphId = Math.max(db.nextGraphId, preset.id + 1)
        if (state.deleted.includes(preset.id)) return

        const record = buildGraphRecord(db, preset)
        const renamed = state.renamed[preset.id]
        if (renamed) record.graph.name = renamed

        db.graphs.set(preset.id, record)
    })

    // 2. 사용자가 검색으로 만든 그래프 복원
    state.created.forEach((saved) => {
        db.nextGraphId = Math.max(db.nextGraphId, saved.id + 1)
        if (state.deleted.includes(saved.id)) return

        const preset = buildPresetFromKeywords(saved.id, saved.mainKeyword, saved.subKeywords)
        const record = buildGraphRecord(db, preset)

        record.graph.name = state.renamed[saved.id] ?? saved.name
        record.graph.createdAt = saved.createdAt
        record.graph.updatedAt = saved.createdAt

        db.graphs.set(saved.id, record)
    })

    db.nextGraphId = Math.max(db.nextGraphId, state.nextGraphId)

    return db
}

/** 개발 서버 HMR 로 모듈이 다시 평가돼도 생성한 그래프가 유지되도록 global 에 캐시합니다. */
const globalRef = globalThis as typeof globalThis & { __wingMockDb?: MockDb }

let db: MockDb = globalRef.__wingMockDb ?? (globalRef.__wingMockDb = createDb())

export const mockDb = {
    /** 저장된 변경 내역을 지우고 기본 제공 그래프 상태로 되돌립니다. */
    reset: () => {
        if (typeof window !== 'undefined') {
            try {
                window.localStorage.removeItem(STORAGE_KEY)
            } catch {
                // 무시
            }
        }

        db = createDb()
        globalRef.__wingMockDb = db
    },

    listGraphs: (): SimpleGraph[] =>
        [...db.graphs.values()]
            .map((record) => record.graph)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),

    getGraph: (graphId: number): GraphRecord | undefined => db.graphs.get(graphId),

    createGraph: (mainKeyword: string, subKeywords: string[]) => {
        const graphId = db.nextGraphId++
        const preset = buildPresetFromKeywords(graphId, mainKeyword, subKeywords)
        const record = buildGraphRecord(db, preset)

        // 방금 만든 그래프는 목록 최상단에 오도록 생성 시각을 현재로 맞춥니다.
        const now = new Date().toISOString()
        record.graph.createdAt = now
        record.graph.updatedAt = now

        db.graphs.set(graphId, record)

        db.state.created.push({
            id: graphId,
            name: record.graph.name,
            mainKeyword,
            subKeywords: preset.subKeywords,
            createdAt: now,
        })
        db.state.nextGraphId = db.nextGraphId
        saveState(db)

        return record
    },

    renameGraph: (graphId: number, name: string): SimpleGraph | undefined => {
        const record = db.graphs.get(graphId)
        if (!record) return undefined

        record.graph.name = name
        record.graph.updatedAt = new Date().toISOString()

        db.state.renamed[graphId] = name
        saveState(db)

        return record.graph
    },

    deleteGraph: (graphId: number) => {
        const record = db.graphs.get(graphId)
        if (!record) return undefined

        db.graphs.delete(graphId)

        if (!db.state.deleted.includes(graphId)) db.state.deleted.push(graphId)
        saveState(db)

        return {
            graphId,
            deletedNew: record.news.length,
            deletedEdges: record.edges.length,
            deletedNodes: record.nodes.length,
        }
    },
}

export type { GraphRecord }
