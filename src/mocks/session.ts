/**
 * [임시] 목 모드 자동 로그인 관련 플래그
 *
 * 자동 로그인이 켜져 있어도, 사용자가 직접 로그아웃했다면 그 선택을 유지해야 합니다.
 * 그 사실만 localStorage 에 표시해 둡니다.
 */
const MOCK_LOGOUT_KEY = 'wing-mock-logged-out'

/** 사용자가 직접 로그아웃한 적이 있는지 */
export const hasLoggedOutFromMock = () => {
    if (typeof window === 'undefined') return false

    try {
        return window.localStorage.getItem(MOCK_LOGOUT_KEY) === 'true'
    } catch {
        return false
    }
}

export const setLoggedOutFromMock = (value: boolean) => {
    if (typeof window === 'undefined') return

    try {
        if (value) window.localStorage.setItem(MOCK_LOGOUT_KEY, 'true')
        else window.localStorage.removeItem(MOCK_LOGOUT_KEY)
    } catch {
        // 저장에 실패해도 동작에는 영향이 없습니다.
    }
}
