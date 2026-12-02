import { useAuthStore } from '@/stores/authStore'
import { IS_MOCK_ENABLED, installMockAdapter } from '@/mocks'
import axios from 'axios'

export const axiosInstance = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
})

// 백엔드가 닫혀 있을 때는 목 어댑터가 실제 네트워크 요청을 대신 처리합니다.
// (NEXT_PUBLIC_USE_MOCK=false 로 두면 항상 실서버로 요청)
if (IS_MOCK_ENABLED) {
    installMockAdapter(axiosInstance)

    if (typeof window !== 'undefined') {
        console.info('[WING] 목 API 모드로 실행 중입니다. 실서버를 쓰려면 NEXT_PUBLIC_USE_MOCK=false 로 설정하세요.')
    }
}

// 요청 인터셉터
axiosInstance.interceptors.request.use(
    (config) => {
        const { accessToken } = useAuthStore.getState()

        if (accessToken) {
            config.headers = config.headers || {}
            config.headers.Authorization = `Bearer ${accessToken}`
        }

        return config
    },
    (error) => Promise.reject(error)
)

// 응답 인터셉터
axiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response && error.response.status === 401) {
            const authStore = useAuthStore.getState()
            authStore.logout()
            authStore.openSigninModal()
        }

        return Promise.reject(error)
    }
)
