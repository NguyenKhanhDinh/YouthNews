// Sinh dữ liệu bài báo giả cho YouthNews (chỉ dùng Node, không cần cài thêm gì).
//
// Chạy trong thư mục client/:
//   node scripts/generate-articles.mjs            -> 200 bài
//   node scripts/generate-articles.mjs 500        -> 500 bài
//   node scripts/generate-articles.mjs 300 12345  -> 300 bài, seed ngẫu nhiên 12345
//
// Kết quả: src/data/generatedArticles.json
// Ngày đăng không lưu cứng. Mỗi bài chỉ có ageHours; publishedAt/date được tính
// lúc ứng dụng chạy trong src/data/seed.js để bộ lọc thời gian luôn cập nhật.

import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const COUNT = Number(process.argv[2]) || 200
const SEED = Number(process.argv[3]) || 2026
const OUT = resolve('src/data/generatedArticles.json')

if (!Number.isInteger(COUNT) || COUNT < 1) {
    throw new Error('Số lượng bài viết phải là số nguyên dương.')
}

function mulberry32(a) {
    return () => {
        a |= 0
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const rand = mulberry32(SEED)
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const shuffle = (arr) => [...arr].sort(() => rand() - 0.5)
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const slugify = (text) =>
    text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
        .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

const CATS = {
    'giao-duc': {
        name: 'Giáo dục',
        subs: ['Tuyển sinh', 'Nhà trường', 'Chọn nghề - Chọn trường', 'Học bổng', 'Kỳ thi'],
        topics: ['xét tuyển đại học', 'học bổng du học', 'ôn thi tốt nghiệp', 'hướng nghiệp cho học sinh', 'học trực tuyến', 'chứng chỉ ngoại ngữ', 'kỹ năng tự học', 'thực tập sớm', 'điểm chuẩn năm nay', 'phương pháp ghi nhớ', 'câu lạc bộ học thuật', 'chọn ngành theo năng lực'],
    },
    'cong-nghe': {
        name: 'Công nghệ',
        subs: ['Trí tuệ nhân tạo', 'Khởi nghiệp', 'Thủ thuật', 'Thiết bị', 'An ninh mạng'],
        topics: ['trợ lý AI trong học tập', 'ứng dụng quản lý thời gian', 'bảo mật tài khoản', 'laptop cho sinh viên', 'điện thoại tầm trung', 'lập trình cho người mới', 'tự động hóa công việc', 'lừa đảo trực tuyến', 'dữ liệu cá nhân', 'công cụ ghi chú', 'startup công nghệ trẻ', 'mạng xã hội'],
    },
    'doi-song': {
        name: 'Đời sống',
        subs: ['Ẩm thực', 'Du lịch', 'Nhà ở', 'Cộng đồng', 'Gia đình'],
        topics: ['nấu ăn cho người bận rộn', 'du lịch tiết kiệm', 'thuê trọ an toàn', 'hoạt động tình nguyện', 'sống tối giản', 'quản lý chi tiêu cá nhân', 'bữa sáng nhanh gọn', 'chuyến đi cuối tuần', 'góc học tập nhỏ', 'kết nối hàng xóm', 'thói quen buổi sáng', 'tái chế đồ dùng'],
    },
    'the-thao': {
        name: 'Thể thao',
        subs: ['Thể thao sinh viên', 'Điền kinh', 'Cờ vua', 'Thể hình', 'Bóng đá'],
        topics: ['giải đấu sinh viên', 'chạy bộ cho người mới', 'chiến thuật cờ vua', 'tập gym tại nhà', 'bóng đá phong trào', 'khởi động trước khi tập', 'vận động viên trẻ', 'lịch thi đấu cuối năm', 'phục hồi sau chấn thương', 'đội tuyển trường', 'giải chạy cộng đồng', 'thể lực bền bỉ'],
    },
    'thoi-su': {
        name: 'Thời sự',
        subs: ['Môi trường', 'Pháp luật', 'Chính sách', 'Đô thị', 'Giao thông'],
        topics: ['giao thông giờ cao điểm', 'phân loại rác tại nguồn', 'quy định mới cho người trẻ', 'không gian xanh đô thị', 'an toàn đường bộ', 'chất lượng không khí', 'giảm ùn tắc', 'chính sách hỗ trợ sinh viên', 'phương tiện công cộng', 'ngập úng mùa mưa', 'dịch vụ công trực tuyến', 'văn hóa giao thông'],
    },
    'the-gioi': {
        name: 'Thế giới',
        subs: ['Châu Á', 'Châu Âu', 'Khoa học', 'Văn hóa', 'Kinh tế thế giới'],
        topics: ['hợp tác khu vực', 'khám phá không gian', 'lễ hội truyền thống', 'năng lượng sạch', 'trao đổi sinh viên quốc tế', 'xu hướng tiêu dùng toàn cầu', 'nghiên cứu y học mới', 'di sản văn hóa', 'thị trường lao động quốc tế', 'biến đổi khí hậu', 'công nghệ xanh', 'giao lưu nghệ thuật'],
    },
    'kinh-te': {
        name: 'Kinh tế',
        subs: ['Tài chính', 'Khởi nghiệp', 'Thị trường', 'Việc làm', 'Tiêu dùng'],
        topics: ['quỹ dự phòng', 'thu nhập đầu tiên', 'phỏng vấn xin việc', 'làm thêm cho sinh viên', 'mua sắm thông minh', 'lãi suất tiết kiệm', 'việc làm từ xa', 'lạm phát và chi tiêu', 'khởi nghiệp từ vốn nhỏ', 'kỹ năng nghề nghiệp', 'thương mại điện tử', 'đầu tư cho người mới'],
    },
    'suc-khoe': {
        name: 'Sức khỏe',
        subs: ['Vận động', 'Giấc ngủ', 'Phòng bệnh', 'Dinh dưỡng', 'Tâm lý'],
        topics: ['ngủ đủ giấc', 'ăn uống cân bằng', 'giảm căng thẳng khi thi', 'vận động văn phòng', 'sức khỏe tinh thần', 'phòng cúm mùa lạnh', 'uống đủ nước', 'tư thế ngồi học', 'thiền và hít thở', 'khám sức khỏe định kỳ', 'giảm thời gian màn hình', 'thói quen lành mạnh'],
    },
}

const TITLES = [
    '{T}: những điều bạn cần biết',
    'Vì sao {t} đang được giới trẻ quan tâm?',
    '{T}: 5 gợi ý thiết thực cho sinh viên',
    'Góc nhìn mới về {t}',
    '{T} và những thay đổi trong năm nay',
    'Hỏi – đáp nhanh về {t}',
    'Kinh nghiệm {t} từ những người đi trước',
    '{T}: sai lầm thường gặp và cách tránh',
    'Bắt đầu với {t} như thế nào cho đúng?',
    '{T} – xu hướng đáng chú ý cuối năm',
    'Người trẻ nói gì về {t}?',
    'Lộ trình đơn giản để làm tốt {t}',
]
const SUMMARIES = [
    'Tổng hợp những thông tin cần thiết về {t}, giúp bạn nắm nhanh và áp dụng ngay.',
    'Các chuyên gia và người trong cuộc chia sẻ cách tiếp cận {t} hiệu quả, ít tốn kém.',
    'Từ thực tế đời sống, {t} đang đặt ra nhiều câu hỏi mà người trẻ cần lưu tâm.',
    'Bài viết gợi ý những bước nhỏ nhưng bền vững để làm quen với {t}.',
]
const HEADINGS = ['Những điểm cần lưu ý', 'Gợi ý dành cho bạn', 'Kinh nghiệm thực tế', 'Câu hỏi thường gặp', 'Bước đầu tiên nên làm']
const PARAS = [
    'Trong thời gian gần đây, {t} nhận được sự quan tâm của đông đảo bạn trẻ. Nhiều người bắt đầu tìm hiểu bài bản hơn thay vì làm theo cảm tính.',
    'Theo những người có kinh nghiệm, điều quan trọng nhất là xác định mục tiêu rõ ràng ngay từ đầu. Khi mục tiêu cụ thể, việc chọn cách làm cũng dễ hơn nhiều.',
    'Một sai lầm phổ biến là muốn thay đổi quá nhiều thứ cùng lúc. Chia nhỏ thành từng bước vừa sức sẽ giúp duy trì được lâu dài.',
    'Bạn có thể bắt đầu bằng việc dành mười đến mười lăm phút mỗi ngày để tìm hiểu và thử nghiệm. Sau vài tuần, hiệu quả sẽ thấy rõ hơn.',
    'Ở góc độ chi phí, {t} không nhất thiết đòi hỏi khoản đầu tư lớn. Nhiều lựa chọn miễn phí hoặc giá thấp vẫn mang lại kết quả tốt nếu dùng đúng cách.',
    'Các chuyên gia cũng khuyến nghị nên tham khảo nhiều nguồn thông tin và kiểm chứng trước khi quyết định, đặc biệt với những nội dung dễ bị hiểu sai.',
    'Nhiều bạn trẻ chia sẻ rằng việc trao đổi với bạn bè hoặc tham gia nhóm cùng sở thích giúp họ có thêm động lực và học được cách làm hay.',
    'Đừng quên đánh giá lại sau mỗi giai đoạn. Ghi chú những gì đã làm được và những điểm cần điều chỉnh sẽ giúp bạn tiến bộ đều hơn.',
    'Bên cạnh đó, việc cân bằng giữa học tập, công việc và nghỉ ngơi luôn là yếu tố nền tảng để giữ được sự ổn định trong thời gian dài.',
    'Với những ai mới bắt đầu, lời khuyên chung là kiên nhẫn. Kết quả tốt thường đến từ sự đều đặn hơn là những nỗ lực nhất thời.',
    'Một số nền tảng và cộng đồng trực tuyến cũng cung cấp tài liệu hướng dẫn, giúp người mới tiếp cận {t} dễ dàng hơn.',
    'Nội dung bài viết mang tính tham khảo chung. Tùy hoàn cảnh cụ thể, bạn nên cân nhắc và hỏi thêm ý kiến người có chuyên môn.',
]
const AUTHORS = [
    'Nguyễn Hải Yến', 'Trần Quốc Huy', 'Lê Thu Hà', 'Phạm Gia Bảo', 'Võ Ngọc Lan',
    'Đặng Hoàng Nam', 'Bùi Khánh Linh', 'Hoàng Đức Anh', 'Phan Mai Chi', 'Đỗ Thanh Tùng',
]

const catSlugs = Object.keys(CATS)
const usedTitles = new Set()
const usedSlugs = new Set()
const list = []

for (let i = 0; list.length < COUNT && i < COUNT * 20; i++) {
    const categorySlug = catSlugs[i % catSlugs.length]
    const cat = CATS[categorySlug]
    const sub = cat.subs[Math.floor(i / catSlugs.length) % cat.subs.length]
    const topic = pick(cat.topics)
    const title = pick(TITLES).replace('{T}', cap(topic)).replace('{t}', topic)
    if (usedTitles.has(title)) continue
    usedTitles.add(title)

    let slug = slugify(title).slice(0, 80)
    if (usedSlugs.has(slug)) slug = `${slug}-${list.length}`
    usedSlugs.add(slug)

    const summary = pick(SUMMARIES).replace('{t}', topic)
    const body = shuffle(PARAS).slice(0, 5 + Math.floor(rand() * 3)).map((p) => p.replace(/\{t\}/g, topic))
    const heads = shuffle(HEADINGS).slice(0, 2)
    const content = [summary, `## ${heads[0]}`, body[0], body[1], `## ${heads[1]}`, ...body.slice(2)]

    list.push({
        slug,
        category: sub,
        categorySlug,
        title,
        summary,
        image: `https://picsum.photos/seed/${slug}/1200/800`,
        imageAlt: title,
        author: pick(AUTHORS),
        readTime: `${3 + Math.floor(rand() * 6)} phút đọc`,
        content,
        tags: [...new Set([cap(topic), sub, cat.name])],
        ageHours: Math.floor(rand() * 24 * 90),
        baseViews: Math.floor(200 + rand() ** 3 * 12000),
    })
}

if (list.length !== COUNT) {
    throw new Error(`Chỉ tạo được ${list.length}/${COUNT} bài viết khác nhau.`)
}

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, JSON.stringify(list, null, 2) + '\n', 'utf8')
console.log(`Đã tạo ${list.length} bài -> ${OUT}`)
