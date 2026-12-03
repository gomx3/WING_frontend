# WING

국제 정세와 투자 관련 뉴스를 AI로 분석해, 키워드 사이의 관계를 가중치 기반 그래프로 시각화하는 서비스입니다.
키워드 간 흐름을 한눈에 파악하고, 종목 분석 지표를 함께 제공해 투자 판단을 돕습니다.

<img width="1024" alt="image-1" src="https://github.com/user-attachments/assets/9682df7d-d060-4821-9b8f-ddf509255a48" />

## 기술 스택

- Next.js 15 (App Router) · React 19 · TypeScript
- Tailwind CSS v4
- TanStack Query (서버 상태) · Zustand (클라이언트 상태)
- D3 (관계 그래프) · Recharts (종목 차트)
- React Hook Form + Zod · Axios

## 시작하기

```bash
pnpm install
pnpm dev
```

http://localhost:3000 에서 확인할 수 있습니다.

백엔드 서버가 없어도 **목 데이터로 전체 기능이 동작**합니다. 자세한 내용은 [docs/MOCK_API.md](./docs/MOCK_API.md) 를 참고하세요.

## 환경 변수

`.env.local` 에 설정합니다. 아무것도 설정하지 않으면 목 API 모드로 실행됩니다.

| 이름                   | 설명                                                 |
| ---------------------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`  | API 서버 주소. 비어 있으면 목 API 사용                |
| `NEXT_PUBLIC_USE_MOCK` | 목 API 강제 사용(`true`) / 강제 해제(`false`)         |

목 API 전용 설정은 [docs/MOCK_API.md](./docs/MOCK_API.md) 에 정리돼 있습니다.

## 스크립트

| 명령          | 설명                     |
| ------------- | ------------------------ |
| `pnpm dev`    | 개발 서버 실행 (Turbopack) |
| `pnpm build`  | 프로덕션 빌드             |
| `pnpm start`  | 빌드 결과 실행            |
| `pnpm lint`   | ESLint 검사               |

## 디렉터리 구조

```
src/
├── api/          API 호출 함수와 axios 인스턴스
├── app/          App Router 페이지 · 레이아웃
├── components/   화면 단위 컴포넌트 (graph, articles, analysis, search, sidebar, header, auth, common)
├── constants/    상수
├── hooks/        react-query 쿼리 · 뮤테이션 훅
├── lib/          queryClient 등 라이브러리 설정
├── mocks/        목 API 레이어 (백엔드 없이 실행할 때 사용)
├── stores/       zustand 스토어 (auth, graph, search)
├── styles/       전역 스타일 · 폰트
├── types/        API · 도메인 타입
└── utils/        포맷팅 등 유틸
```

## 데모

<img width="1024" alt="image-2" src="https://github.com/user-attachments/assets/38133d83-5140-48a0-a7ee-2f881ed84c2d" />
