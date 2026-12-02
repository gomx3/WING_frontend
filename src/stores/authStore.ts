import { postSignin, postSignup } from '@/api/auth'
import { IS_MOCK_AUTO_LOGIN, MOCK_DEMO_USER_ID } from '@/mocks/config'
import { hasLoggedOutFromMock, setLoggedOutFromMock } from '@/mocks/session'
import { SigninDto, SignupDto } from '@/types/auth'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface AuthState {
    accessToken: string | null
    name: string | null
    hydrated: boolean
    login: (body: SigninDto) => Promise<void>
    logout: () => Promise<void>
    signup: (body: SignupDto) => Promise<string>
    setHydrated: (v: boolean) => void
    /** [임시] 목 모드에서 로그인 없이 사용할 데모 세션을 만듭니다. */
    startMockSession: () => void

    showSigninModal: boolean
    openSigninModal: () => void
    closeSigninModal: () => void
    toggleSigninModal: () => void
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            accessToken: null,
            name: null,
            hydrated: false,
            login: async (body: SigninDto) => {
                try {
                    const { accessToken, id } = await postSignin(body)
                    if (accessToken) {
                        setLoggedOutFromMock(false)
                        set({ accessToken: accessToken, name: id })
                    }
                } catch (error) {
                    console.error('[authStore] Login ...', error)
                    throw error
                }
            },
            logout: async () => {
                // [임시] 자동 로그인이 켜져 있어도 로그아웃 상태를 유지하기 위한 표시
                setLoggedOutFromMock(true)
                set({ accessToken: null, name: null })
            },
            signup: async (body: SignupDto) => {
                try {
                    const data = await postSignup(body)
                    return data
                } catch (error) {
                    console.error('[authStore] Signup ...', error)
                    throw error
                }
            },
            setHydrated: (v) => set({ hydrated: v }),
            startMockSession: () =>
                set({
                    accessToken: `mock-access-token.${MOCK_DEMO_USER_ID}.auto`,
                    name: MOCK_DEMO_USER_ID,
                }),

            showSigninModal: false,
            openSigninModal: () => set({ showSigninModal: true }),
            closeSigninModal: () => set({ showSigninModal: false }),
            toggleSigninModal: () =>
                set((state) => ({
                    showSigninModal: !state.showSigninModal,
                })),
        }),
        {
            name: 'auth-storage',
            storage: createJSONStorage(() => localStorage),
            onRehydrateStorage: () => (state) => {
                if (!state) return

                // [임시] 목 모드에서는 랜딩/로그인 화면을 건너뛰고 바로 데모 데이터를 보여 줍니다.
                if (IS_MOCK_AUTO_LOGIN && !state.accessToken && !hasLoggedOutFromMock()) {
                    state.startMockSession()
                }

                state.setHydrated(true)
            },
        }
    )
)
