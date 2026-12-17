import { readFileSync } from 'node:fs'
import { extname } from 'node:path'

export const UVN_SOURCE_NAMES = {
    vnexpress: 'VnExpress',
    dantri: 'Dân trí',
    thanhnien: 'Thanh Niên',
    tuoitre: 'Tuổi Trẻ',
    tienphong: 'Tiền Phong',
    nld: 'Người Lao Động',
}

export const UVN_ATTRIBUTION = {
    vnexpress: 'Theo VnExpress',
    dantri: 'Theo Dân trí',
    thanhnien: 'Theo Báo Thanh Niên',
    tuoitre: 'Theo Tuổi Trẻ',
    tienphong: 'Theo Tiền Phong',
    nld: 'Theo Người Lao Động',
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function getJson(url, fetchImpl, retries = 3) {
    for (let attempt = 1; ; attempt += 1) {
        try {
            const res = await fetchImpl(url, { headers: { 'User-Agent': 'YouthNewsFakeAPI/1.0 (educational project)' } })
            if (res.ok) return await res.json()
            if (![429, 500, 502, 503, 504].includes(res.status) || attempt >= retries) {
                throw new Error(`HTTP ${res.status} khi gọi ${url}`)
            }
        } catch (error) {
            if (attempt >= retries) throw error
        }
        await sleep(500 * 2 ** attempt)
    }
}

async function* readApi({ apiBase, dataset, limit, pageSize, fetchImpl, log }) {
    let offset = 0
    let total = Infinity
    while (offset < total && offset < limit) {
        const length = Math.min(pageSize, limit - offset)
        const url = `${apiBase}/rows?dataset=${encodeURIComponent(dataset)}&config=default&split=train&offset=${offset}&length=${length}`
        const json = await getJson(url, fetchImpl)
        total = json.num_rows_total ?? offset + (json.rows?.length ?? 0)
        const rows = json.rows ?? []
        if (!rows.length) break
        for (const item of rows) {
            yield { ...item.row, __truncated: item.truncated_cells ?? [] }
        }
        offset += rows.length
        log(`  UVN-1: đã đọc ${Math.min(offset, total)}/${Math.min(total, limit)} dòng`)
    }
}

async function readParquet(file) {
    let lib
    try {
        lib = await import('hyparquet')
    } catch {
        throw new Error('Đọc .parquet cần thư viện hyparquet: chạy `npm i -D hyparquet hyparquet-compressors`, hoặc dùng --uvn api / file .jsonl.')
    }
    let compressors
    try {
        compressors = (await import('hyparquet-compressors')).compressors
    } catch {
        compressors = undefined
    }
    const asyncBuffer = await lib.asyncBufferFromFile(file)
    return lib.parquetReadObjects({ file: asyncBuffer, compressors })
}

export async function* readUvn({
                                   source = 'api',
                                   apiBase = 'https://datasets-server.huggingface.co',
                                   dataset = 'undertheseanlp/UVN-1',
                                   limit = Infinity,
                                   pageSize = 100,
                                   fetchImpl = fetch,
                                   log = () => {},
                               } = {}) {
    if (source === 'api') {
        yield* readApi({ apiBase, dataset, limit, pageSize, fetchImpl, log })
        return
    }
    const ext = extname(source).toLowerCase()
    let rows
    if (ext === '.jsonl') {
        rows = readFileSync(source, 'utf8').split('\n').filter((line) => line.trim()).map((line) => JSON.parse(line))
    } else if (ext === '.json') {
        const json = JSON.parse(readFileSync(source, 'utf8'))
        rows = Array.isArray(json) ? json : (json.rows ?? []).map((item) => item.row ?? item)
    } else if (ext === '.parquet') {
        rows = await readParquet(source)
    } else {
        throw new Error(`Định dạng không hỗ trợ: ${ext || source}. Dùng --uvn api, hoặc file .jsonl/.json/.parquet`)
    }
    let count = 0
    for (const row of rows) {
        if (count >= limit) return
        count += 1
        yield row
    }
}
