/**
 * 시드 기반 난수 유틸
 *
 * 목 데이터는 "호출할 때마다 달라지면" 안 됩니다.
 * (react-query 재조회, 같은 그래프 재선택 시 값이 흔들리면 데모가 어색해짐)
 * 따라서 키 문자열을 시드로 변환해 항상 같은 결과를 만들어 냅니다.
 */

/** 문자열 → 32bit 정수 시드 (FNV-1a 변형) */
export const hashSeed = (input: string): number => {
    let hash = 2166136261

    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i)
        hash = Math.imul(hash, 16777619)
    }

    return hash >>> 0
}

/** mulberry32 PRNG */
const mulberry32 = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) >>> 0
    let t = seed
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export interface SeededRandom {
    /** 0 이상 1 미만 */
    next: () => number
    /** min 이상 max 이하 정수 */
    int: (min: number, max: number) => number
    /** min 이상 max 미만 실수 */
    float: (min: number, max: number) => number
    /** 소수점 digits 자리로 반올림된 실수 */
    round: (min: number, max: number, digits?: number) => number
    /** 배열에서 하나 선택 */
    pick: <T>(items: readonly T[]) => T
    /** 확률 p(0~1)로 true */
    bool: (p?: number) => boolean
    /** 배열을 섞은 새 배열 반환 */
    shuffle: <T>(items: readonly T[]) => T[]
}

export const createRandom = (key: string): SeededRandom => {
    const next = mulberry32(hashSeed(key))

    const int = (min: number, max: number) => Math.floor(next() * (max - min + 1)) + min
    const float = (min: number, max: number) => next() * (max - min) + min

    return {
        next,
        int,
        float,
        round: (min, max, digits = 2) => Number(float(min, max).toFixed(digits)),
        pick: (items) => items[Math.floor(next() * items.length)],
        bool: (p = 0.5) => next() < p,
        shuffle: (items) => {
            const copy = [...items]
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(next() * (i + 1))
                ;[copy[i], copy[j]] = [copy[j], copy[i]]
            }
            return copy
        },
    }
}
