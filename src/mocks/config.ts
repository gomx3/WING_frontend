const flag = process.env.NEXT_PUBLIC_USE_MOCK
const apiUrl = process.env.NEXT_PUBLIC_API_URL

const isTruthy = (v?: string) => v === 'true' || v === '1'
const isFalsy = (v?: string) => v === 'false' || v === '0'

/**
 * 목(mock) API 사용 여부
 *
 * - `NEXT_PUBLIC_USE_MOCK=true`  → 항상 목 데이터 사용
 * - `NEXT_PUBLIC_USE_MOCK=false` → 항상 실제 서버 사용
 * - 미설정 → `NEXT_PUBLIC_API_URL` 이 비어 있을 때만 목 데이터 사용
 *
 * 백엔드가 닫혀 있는 상태에서도 별도 설정 없이 바로 데모가 동작하도록 한 기본값입니다.
 */
export const IS_MOCK_ENABLED = isTruthy(flag) ? true : isFalsy(flag) ? false : !apiUrl

/**
 * [임시] 목 모드에서 로그인 없이 바로 데모를 볼 수 있게 할지 여부
 *
 * 켜져 있으면 앱을 열 때 데모 세션이 자동으로 만들어져 랜딩/로그인 화면을 건너뜁니다.
 * 로그인 화면부터 확인하고 싶으면 `NEXT_PUBLIC_MOCK_AUTO_LOGIN=false` 로 끄세요.
 */
export const IS_MOCK_AUTO_LOGIN = IS_MOCK_ENABLED && !isFalsy(process.env.NEXT_PUBLIC_MOCK_AUTO_LOGIN)

/** 자동 로그인에 사용할 데모 계정 아이디 */
export const MOCK_DEMO_USER_ID = 'demo'

/** 일반 요청 지연(ms). 로딩/스켈레톤 UI를 확인할 수 있도록 약간의 지연을 둡니다. */
export const MOCK_DELAY = Number(process.env.NEXT_PUBLIC_MOCK_DELAY ?? 350)

/** 그래프 생성(분석 요청)은 실제로도 오래 걸리므로 더 긴 지연을 사용합니다. */
export const MOCK_TREE_DELAY = MOCK_DELAY * 4

export const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
