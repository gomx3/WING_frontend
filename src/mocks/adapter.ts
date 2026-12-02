import axios, { AxiosAdapter, AxiosError, AxiosHeaders, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { MOCK_DELAY, delay } from './config'
import { mockDb } from './db'
import { MockRequest, resolveRoute } from './handlers'
import { setLoggedOutFromMock } from './session'

const STATUS_TEXT: Record<number, string> = {
    200: 'OK',
    400: 'Bad Request',
    401: 'Unauthorized',
    404: 'Not Found',
    409: 'Conflict',
    500: 'Internal Server Error',
}

/** config.url 에서 경로와 쿼리를 분리 (baseURL 은 어댑터 단계에서 아직 합쳐지지 않음) */
const parseUrl = (rawUrl: string) => {
    const absolute = /^https?:\/\//i.test(rawUrl)
    const url = new URL(absolute ? rawUrl : `http://mock.local${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`)

    const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname

    return { path, searchParams: url.searchParams }
}

const buildQuery = (searchParams: URLSearchParams, params: unknown): Record<string, string> => {
    const query: Record<string, string> = {}

    searchParams.forEach((value, key) => {
        query[key] = value
    })

    if (params && typeof params === 'object') {
        Object.entries(params as Record<string, unknown>).forEach(([key, value]) => {
            if (value === undefined || value === null) return
            query[key] = String(value)
        })
    }

    return query
}

const parseBody = (data: unknown): Record<string, unknown> => {
    if (!data) return {}
    if (typeof data === 'object') return data as Record<string, unknown>

    if (typeof data === 'string') {
        try {
            const parsed = JSON.parse(data)
            return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {}
        } catch {
            return {}
        }
    }

    return {}
}

const settle = (config: InternalAxiosRequestConfig, status: number, data: unknown): AxiosResponse => {
    const response: AxiosResponse = {
        data,
        status,
        statusText: STATUS_TEXT[status] ?? '',
        headers: new AxiosHeaders({ 'content-type': 'application/json' }),
        config,
        request: { __mock: true },
    }

    const validateStatus = config.validateStatus ?? ((s: number) => s >= 200 && s < 300)

    if (validateStatus(status)) return response

    throw new AxiosError(
        `Request failed with status code ${status}`,
        status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
        config,
        response.request,
        response
    )
}

/**
 * axios 어댑터 형태의 목 서버
 *
 * 실제 네트워크 요청 대신 `handlers.ts` 의 라우트 테이블을 사용합니다.
 * 응답/오류 모양이 axios 와 동일하므로 인터셉터(401 처리 등)와 react-query 가
 * 실서버와 똑같이 동작합니다.
 */
export const mockAdapter: AxiosAdapter = async (config) => {
    const method = (config.method ?? 'get').toUpperCase()
    const { path, searchParams } = parseUrl(config.url ?? '')

    const matched = resolveRoute(method, path)

    if (!matched) {
        await delay(MOCK_DELAY)
        console.warn(`[mock] 처리되지 않은 요청: ${method} ${path}`)
        return settle(config, 404, { statusCode: 404, message: `[mock] 등록되지 않은 경로입니다: ${method} ${path}` })
    }

    const authorization = config.headers?.Authorization
    const request: MockRequest = {
        method,
        path,
        query: buildQuery(searchParams, config.params),
        body: parseBody(config.data),
        authorization: typeof authorization === 'string' ? authorization : undefined,
        pathParams: matched.pathParams,
    }

    if (matched.route.protected && !request.authorization) {
        await delay(MOCK_DELAY)
        return settle(config, 401, { statusCode: 401, message: '로그인이 필요합니다.' })
    }

    const result = matched.route.handler(request)

    await delay(result.delay ?? MOCK_DELAY)

    return settle(config, result.status, result.data)
}

/** 생성된 axios 인스턴스에 목 어댑터를 장착합니다. */
export const installMockAdapter = (instance: typeof axios | ReturnType<typeof axios.create>) => {
    instance.defaults.adapter = mockAdapter

    // 브라우저 콘솔에서 `__wingMock.reset()` 으로 데모 데이터를 초기화할 수 있습니다.
    if (typeof window !== 'undefined') {
        ;(window as typeof window & { __wingMock?: { reset: () => void } }).__wingMock = {
            reset: () => {
                mockDb.reset()
                setLoggedOutFromMock(false)
            },
        }
    }
}
