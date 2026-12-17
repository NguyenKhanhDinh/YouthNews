import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const dbFile = fileURLToPath(new URL('../server/db.json', import.meta.url))

if (existsSync(dbFile)) process.exit(0)

console.log('Chưa có server/db.json: đang tạo dữ liệu khởi đầu (không cần mạng)...')
try {
    const { buildDb } = await import('./build-db.mjs')
    const { report } = await buildDb({ useUvn: false, useRss: false, skipImageCheck: true, media: 'static', quiet: true })
    console.log(`Đã tạo server/db.json (${report.totals.articles} bài). Chạy "npm run data:build" để nạp thêm dữ liệu thật.`)
} catch (error) {
    console.error(`Không tạo được server/db.json: ${error.message}`)
    console.error('Có thể thiếu file trong thư mục scripts/ (giải nén ZIP chưa đủ?) hoặc chưa chạy "npm install".')
    process.exit(1)
}
