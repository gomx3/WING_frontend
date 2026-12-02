'use client'

import { Landing } from '@/components'
import { ArticlePanel } from '@/components/articles'
import { WeightGraphPanel } from '@/components/graph'
import { IS_MOCK_AUTO_LOGIN } from '@/mocks/config'
import { useAuthStore } from '@/stores/authStore'

export default function Home() {
    const accessToken = useAuthStore((state) => state.accessToken)
    const hydrated = useAuthStore((state) => state.hydrated)

    // [임시] 목 모드 자동 로그인 시, 세션이 복원되기 전(서버 렌더링)에는 랜딩 대신
    // 바로 그래프 화면을 그려 랜딩 화면이 잠깐 깜빡이는 것을 막습니다.
    const isMockSessionPending = IS_MOCK_AUTO_LOGIN && !hydrated

    if (!accessToken && !isMockSessionPending) return <Landing />

    return (
        <div className="flex flex-row justify-between h-full">
            <WeightGraphPanel />
            <ArticlePanel />
        </div>
    )
}
