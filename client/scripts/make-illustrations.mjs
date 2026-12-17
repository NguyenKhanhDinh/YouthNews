import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import * as fa from '@fortawesome/free-solid-svg-icons'

const TOPICS = `
sinh-vien-ung-dung-ai:Robot,GraduationCap,0
bua-sang:MugHot,BreadSlice,1
chuan-bi-bua-trua:BowlFood,Carrot,1
hoi-thao-sinh-vien:MicrophoneLines,Users,0
phan-loai-rac:Recycle,TrashCan,2
nhom-sinh-vien-dua-y-tuong:MobileScreen,Clock,0
quan-ly-chi-tieu:PiggyBank,ChartPie,3
du-lich-bui:PersonHiking,MapLocationDot,4
10-phut-van-dong:PersonWalking,Stopwatch,5
doc-nhan:MagnifyingGlass,Jar,2
chay-bo:PersonRunning,Sun,5
hieu-dung-ve-quyen:FileContract,House,6
5-thiet-lap:BatteryFull,MobileScreen,0
startup-tre:Rocket,HandHoldingDollar,3
sap-xep-goc:Chair,BookOpen,6
ngu-du-giac:Bed,Moon,7
len-lich-trinh:CalendarDays,Route,4
phong-trao-co-vua:Chess,ChessKnight,6
xu-huong-giao-duc-so:LaptopFile,EarthAsia,0
chon-laptop:Laptop,GraduationCap,7
thi-truong-cuoi-nam:CartShopping,ChartLine,3
to-chuc-hoat-dong:HandsHoldingCircle,Users,2
chuyen-mua:HeadSideCough,ShieldVirus,4
chon-phuong-tien:Bus,Bicycle,4
lich-tap:Dumbbell,CalendarCheck,5
nhieu-thanh-pho-chau-au:Bicycle,Leaf,2
bao-ve-tai-khoan:ShieldHalved,Lock,7
ky-nang-nao:Briefcase,UserTie,3
goc-trao-doi:RightLeft,BoxOpen,2
giu-phong-tro:Broom,House,6
nhung-diem-moi:ScrollIcon,GraduationCap,0
nhung-phat-hien:Flask,Atom,7
nhung-chuyen-xe-sach:Truck,Book,1
mua-sam-truc-tuyen:BagShopping,Laptop,3
chia-viec-nha:ListCheck,PeopleRoof,6
chon-den-ban:Lightbulb,BookOpen,1
khong-gian-xanh:Tree,City,2
le-hoi-mua-dong:Snowflake,Gifts,4
cuoi-tuan-cua-gia-dinh:PeopleRoof,Heart,1
an-uong-can-bang:AppleWhole,Book,5
tao-khoang-thoi-gian:Comments,PeopleRoof,7
giai-bong-da:Futbol,Trophy,5
gio-cao-diem:TrafficLight,Car,6
thi-truong-lao-dong:Gears,Robot,3
giam-ap-luc:Spa,Heart,4`.trim().split('\n').map((l) => l.split(/[:,]/))

const COLORS = [['#0b5cad', '#38a3e8'], ['#c2540a', '#f2a93b'], ['#1d6b45', '#5cb87a'], ['#4b3b8f', '#8b74d6'], ['#0e6f7c', '#45b7c2'], ['#a8283f', '#ec6a5e'], ['#5a4636', '#a98763'], ['#1f2a56', '#4a5fa8']]

const icon = (name, x, y, size, opacity) => {
    const def = fa[`fa${name.replace(/Icon$/, '')}`]
    if (!def) throw new Error(`Không có icon ${name}`)
    const [w, h, , , path] = def.icon
    const s = size / Math.max(w, h)
    return `<path fill="#fff" opacity="${opacity}" transform="translate(${x - (w * s) / 2} ${y - (h * s) / 2}) scale(${s})" d="${[path].flat().join(' ')}"/>`
}

const root = new URL('../', import.meta.url)
const file = new URL('scripts/config/image-overrides.json', root)
const slugs = Object.keys(JSON.parse(readFileSync(file, 'utf8')))
mkdirSync(new URL('public/article-images/', root), { recursive: true })
const out = {}
for (const slug of slugs) {
    const t = TOPICS.find(([p]) => slug.startsWith(p))
    if (!t) { console.warn('Chưa có chủ đề:', slug); continue }
    const [, main, side, c] = t
    const [a, b] = COLORS[c]
    writeFileSync(new URL(`public/article-images/${slug}.svg`, root),
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><linearGradient id="g" x2="1" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><rect width="1200" height="800" fill="url(#g)"/><circle cx="600" cy="400" r="270" fill="#fff" opacity=".12"/>${icon(main, 600, 400, 320, 1)}${icon(side, 880, 590, 150, 0.6)}</svg>`)
    out[slug] = `/article-images/${slug}.svg`
}
writeFileSync(file, JSON.stringify(out, null, 2) + '\n')
console.log(`Đã tạo ${Object.keys(out).length}/${slugs.length} ảnh`)
