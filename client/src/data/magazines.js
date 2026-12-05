// Ảnh minh họa SVG nằm trong public/magazines/. Muốn dùng ảnh thật: đặt tệp vào thư mục đó rồi đổi tên/đuôi ở đây.
const img = (name) => `/magazines/${name}.svg`

export const magazines = [
    {
        id: 'm1', slug: 'mot-hoc-ky-o-ky-tuc-xa', categorySlug: 'giao-duc', category: 'Đời sống sinh viên',
        title: 'Một học kỳ ở ký túc xá',
        deck: 'Những điều không có trong sổ tay sinh viên: giờ giấc, bữa cơm chung và những cuộc thương lượng nhỏ giữa tám người xa lạ.',
        author: 'Nhóm Magazine YouthNews', publishedAt: '2026-11-23T08:00:00',
        cover: img('ky-tuc-xa-cover'), coverCaption: 'Dãy phòng ký túc xá lúc sáu giờ sáng, khi đèn hành lang còn sáng.',
        tags: ['Sinh viên', 'Ký túc xá', 'Longform'],
        sections: [
            {
                id: 'dem-dau-tien', heading: 'Đêm đầu tiên',
                paragraphs: [
                    'Minh kéo vali lên tầng ba lúc trời đã tối. Căn phòng có bốn chiếc giường tầng, tám chiếc tủ sắt và một chiếc quạt trần quay chậm. Không ai nói nhiều, chỉ có tiếng dây kéo balo và vài câu chào ngượng nghịu.',
                    'Đến gần nửa đêm, cậu vẫn chưa ngủ. Từ giường bên cạnh, ai đó khẽ hỏi: “Cậu cũng nhớ nhà à?”. Câu hỏi ấy hóa ra là cách nhanh nhất để cả phòng bắt đầu nói chuyện.',
                ],
            },
            {
                id: 'quy-tac-khong-ghi-tren-giay', heading: 'Quy tắc không ghi trên giấy',
                paragraphs: [
                    'Nội quy dán ở cửa chỉ có mười dòng. Còn lại là những thỏa thuận mà mỗi phòng tự đặt ra: ai được mở đèn đến mấy giờ, ai đổ rác, ai phải xin lỗi trước sau một cuộc cãi vã.',
                    'Lan, sinh viên năm hai ở dãy bên cạnh, gọi đó là “luật bất thành văn”. Theo chị, phòng nào sớm nói thẳng với nhau về giờ ngủ thì cả học kỳ ít mâu thuẫn hơn hẳn.',
                ],
                quote: 'Sống chung không khó vì khác nhau, mà khó vì không ai chịu nói ra điều mình cần.',
            },
            {
                id: 'bua-com-chung', heading: 'Bữa cơm chung',
                paragraphs: [
                    'Cuối tuần, căn bếp tập thể ở tầng trệt đông nhất. Người nấu mì, người rán trứng, người mang nồi cơm điện từ quê lên. Mùi hành phi lan khắp hành lang.',
                    'Những bữa ăn ấy hiếm khi đủ chất, nhưng đủ ấm. Có bạn nói chính ở đó mình học cách nấu ăn, cách chia tiền chợ và cả cách lắng nghe người khác kể chuyện nhà.',
                ],
                image: { src: img('bua-com-chung'), caption: 'Căn bếp tập thể vào chiều chủ nhật.' },
            },
            {
                id: 'tien-gio-giac-thuong-luong', heading: 'Tiền, giờ giấc và những cuộc thương lượng',
                paragraphs: [
                    'Chi phí ký túc xá rẻ hơn nhà trọ, nhưng không phải ai cũng thấy nhẹ nhõm. Có người đi làm thêm ca tối, về lúc mười một giờ khi cả phòng đã tắt đèn.',
                    'Phòng của Minh thống nhất một quy ước: ai về muộn thì dùng đèn bàn nhỏ, ai ngủ sớm thì đeo bịt tai. Không bên nào hoàn toàn hài lòng, nhưng cả hai đều chấp nhận được.',
                ],
            },
            {
                id: 'dieu-o-lai', heading: 'Điều ở lại',
                paragraphs: [
                    'Đến tuần thi cuối kỳ, những chiếc giường tầng gần như thành bàn học. Người này mượn vở của người kia, người kia pha cà phê cho cả phòng.',
                    'Ngày thu dọn, Minh nhận ra thứ cậu mang về không phải là điểm số mà là bảy người bạn và một thói quen: hỏi han nhau trước khi tắt đèn.',
                ],
            },
        ],
    },
    {
        id: 'm2', slug: 'hanh-trinh-san-hoc-bong-lan-thu-hai', categorySlug: 'giao-duc', category: 'Hướng nghiệp',
        title: 'Lần thứ hai nộp hồ sơ học bổng',
        deck: 'Ba sinh viên từng bị từ chối kể lại cách họ viết lại câu chuyện của mình, và vì sao con số điểm không nói hết mọi thứ.',
        author: 'Nhóm Magazine YouthNews', publishedAt: '2026-11-20T09:30:00',
        cover: img('san-hoc-bong-cover'), coverCaption: 'Bàn học với chồng hồ sơ và bản nháp thư động lực.',
        tags: ['Học bổng', 'Hướng nghiệp', 'Longform'],
        sections: [
            {
                id: 'ho-so-dau-tien-bi-tu-choi', heading: 'Hồ sơ đầu tiên bị từ chối',
                paragraphs: [
                    'Thư báo kết quả đến vào một buổi sáng thứ Ba, chỉ gồm ba dòng ngắn. An đọc đi đọc lại, như thể câu chữ sẽ thay đổi nếu nhìn lâu hơn.',
                    'Cô đã chuẩn bị gần ba tháng: dịch bảng điểm, xin thư giới thiệu, viết đi viết lại bài luận. Cảm giác hụt hẫng không đến từ việc trượt, mà từ việc không biết mình đã sai ở đâu.',
                ],
            },
            {
                id: 'ba-nguoi-ba-cach-viet', heading: 'Ba người, ba cách viết',
                paragraphs: [
                    'An chọn kể về một dự án dạy tiếng Anh cho trẻ em ở quê. Bình viết về lần thất bại khi tổ chức câu lạc bộ khoa học. Chi chỉ đơn giản mô tả một ngày làm thêm ở quán cơm của gia đình.',
                    'Điểm chung của cả ba bài luận ở lần nộp thứ hai là có chi tiết cụ thể: một con số, một cái tên, một khoảnh khắc. Hội đồng chấm hàng trăm hồ sơ mỗi mùa, và chi tiết là thứ họ nhớ.',
                ],
                quote: 'Đừng viết điều bạn nghĩ hội đồng muốn nghe. Hãy viết điều chỉ bạn mới kể được.',
            },
            {
                id: 'mua-phong-van', heading: 'Mùa phỏng vấn',
                paragraphs: [
                    'Vòng phỏng vấn kéo dài hai mươi phút nhưng chuẩn bị mất hai tuần. Bình luyện nói trước gương, ghi âm rồi nghe lại, và nhờ bạn đóng vai người hỏi khó tính.',
                    'Cậu nói điều làm mình tiến bộ nhất không phải là học thuộc câu trả lời, mà là tập dừng lại một nhịp trước khi nói để sắp xếp ý.',
                ],
                image: { src: img('mua-phong-van'), caption: 'Buổi luyện phỏng vấn nhóm trong thư viện trường.' },
            },
            {
                id: 'con-so-khong-noi-het', heading: 'Con số không nói hết',
                paragraphs: [
                    'Điểm trung bình thường là thứ đầu tiên người ta nhìn vào, nhưng hiếm khi là thứ cuối cùng quyết định. Nhiều quỹ học bổng nói rõ họ tìm người có động lực và khả năng đóng góp cho cộng đồng.',
                    'Điều đó không có nghĩa điểm số không quan trọng. Nó chỉ nhắc rằng hồ sơ là một câu chuyện, và điểm số mới chỉ là một chương.',
                ],
            },
            {
                id: 'lan-thu-hai', heading: 'Lần thứ hai',
                paragraphs: [
                    'Mùa sau, An nộp lại cùng một chương trình. Cô không đổi mục tiêu, chỉ đổi cách kể. Kết quả vẫn chưa được công bố khi bài viết này lên trang.',
                    'Nhưng khi được hỏi sau này cô nghĩ gì, An nói bản hồ sơ năm nay là lần đầu cô thấy mình viết về chính mình, chứ không phải về một ứng viên lý tưởng.',
                ],
            },
        ],
    },
    {
        id: 'm3', slug: 'tro-ly-ai-trong-phong-hoc', categorySlug: 'cong-nghe', category: 'Công nghệ & học tập',
        title: 'Trợ lý AI trong phòng học: bạn chép bài hay bạn học bài?',
        deck: 'Một học kỳ thử nghiệm ở lớp lập trình đại cương: khi sinh viên được phép dùng trợ lý AI, ranh giới giữa hỏi để hiểu và hỏi để xong việc nằm ở đâu.',
        author: 'Nhóm Magazine YouthNews', publishedAt: '2026-12-02T08:30:00',
        cover: img('tro-ly-ai-cover'), coverCaption: 'Màn hình phòng máy lúc gần hết giờ nộp bài.',
        tags: ['Trí tuệ nhân tạo', 'Học tập', 'Longform'],
        sections: [
            {
                id: 'bai-tap-luc-muoi-mot-gio-dem', heading: 'Bài tập lúc mười một giờ đêm',
                paragraphs: [
                    'Còn bốn mươi phút nữa là hết hạn nộp. Khoa dán đề bài vào khung chat của trợ lý AI và nhận về một đoạn mã chạy được ngay lần đầu. Cậu chép, nộp, rồi tắt máy đi ngủ.',
                    'Sáng hôm sau, thầy hỏi một câu rất đơn giản: vì sao vòng lặp này dừng ở phần tử thứ ba. Khoa im lặng. Đoạn mã đúng, nhưng người nộp nó thì không biết nó đúng vì đâu.',
                ],
            },
            {
                id: 'luat-choi-cua-thay-hung', heading: 'Luật chơi của thầy Hưng',
                paragraphs: [
                    'Thầy Hưng, giảng viên môn lập trình đại cương, không cấm trợ lý AI. Thầy đặt ra hai điều kiện: sinh viên phải lưu lại những câu đã hỏi, và phải giải thích bằng lời của mình đoạn mã cuối cùng nộp lên.',
                    'Thầy nói cấm thì sinh viên vẫn dùng, chỉ là dùng lén và dùng không ai góp ý. Cho dùng có điều kiện ít nhất buộc người học phải dừng lại và đọc kết quả.',
                ],
                quote: 'Công cụ nào cũng trả lời được. Việc của người học là biết mình đang hỏi để làm gì.',
            },
            {
                id: 'hoi-de-hieu-hoi-de-xong', heading: 'Hỏi để hiểu, hỏi để xong',
                paragraphs: [
                    'Vy để ý hai kiểu câu hỏi trong lịch sử trò chuyện của mình. Kiểu thứ nhất là “giải giúp mình bài này”. Kiểu thứ hai là “vì sao dòng này lại chạy chậm khi danh sách dài”.',
                    'Cô nhận ra sau mỗi câu hỏi kiểu thứ hai, mình nhớ bài lâu hơn. Từ đó Vy tự đặt cho mình một thói quen: viết trước hướng giải bằng lời, rồi mới hỏi trợ lý xem hướng đó có hợp lý không.',
                ],
                image: { src: img('tro-ly-ai-hoi'), caption: 'Một đoạn lịch sử câu hỏi được sinh viên lưu lại để nộp kèm bài.' },
            },
            {
                id: 'nhung-loi-tro-ly-khong-bao', heading: 'Những lỗi trợ lý không báo',
                paragraphs: [
                    'Có lần trợ lý trả lời rất tự tin về một hàm không hề tồn tại. Nếu chỉ đọc lướt, đoạn mã trông hoàn toàn hợp lý.',
                    'Vy phát hiện ra vì cô chạy thử với vài bộ dữ liệu nhỏ do chính mình tự nghĩ. Từ đó cả lớp thêm vào quy ước chung: không tin một đáp án khi chưa tự kiểm chứng nó ít nhất một lần.',
                ],
            },
            {
                id: 'mot-hoc-ky-sau', heading: 'Một học kỳ sau',
                paragraphs: [
                    'Cuối học kỳ, thầy Hưng không thấy bài nộp nào “đẹp” hơn hẳn, nhưng phần giải thích bằng lời tốt lên rõ rệt. Nhiều sinh viên thừa nhận họ hỏi ít đi nhưng hỏi kỹ hơn.',
                    'Chưa ai tin rằng đây là đáp án cuối cùng. Cả lớp chỉ đồng ý một điều: quy định rõ ràng, minh bạch về việc dùng công cụ thì công bằng hơn là mỗi người tự dùng một kiểu trong im lặng.',
                ],
            },
        ],
    },
    {
        id: 'm4', slug: 'cho-do-cu-cuoi-tuan-cua-sinh-vien', categorySlug: 'doi-song', category: 'Cộng đồng',
        title: 'Chợ đồ cũ cuối tuần của sinh viên',
        deck: 'Từ chiếc quạt tích điện đến giáo trình photo, một dãy gian hàng nhỏ trước cổng trường cho thấy cách người trẻ trao nhau những thứ vẫn còn dùng được.',
        author: 'Nhóm Magazine YouthNews', publishedAt: '2026-11-28T07:45:00',
        cover: img('cho-do-cu-cover'), coverCaption: 'Những gian hàng dựng vội trước cổng trường vào sáng chủ nhật.',
        tags: ['Cộng đồng', 'Sống xanh', 'Longform'],
        sections: [
            {
                id: 'sau-gio-sang-truoc-cong-truong', heading: 'Sáu giờ sáng trước cổng trường',
                paragraphs: [
                    'Chị Hà, sinh viên năm cuối, là người đến sớm nhất. Chị trải tấm bạt, xếp lên đó một chiếc đèn bàn, hai nồi cơm điện nhỏ và một túi quần áo đã giặt sạch.',
                    'Phiên chợ không có ban quản lý. Ai đến trước chọn chỗ đẹp, ai đến sau xếp vào cuối dãy. Điều duy nhất được nhắc ở nhóm chung là mang theo túi để dọn rác trước khi về.',
                ],
            },
            {
                id: 'cai-gia-cua-do-cu', heading: 'Cái giá của đồ cũ',
                paragraphs: [
                    'Giá ở đây thường chỉ bằng một phần ba hàng mới, nhưng người mua vẫn trả giá. Chị Hà nói trả giá không phải để rẻ hơn, mà để cả hai bên cảm thấy công bằng.',
                    'Có những món người bán không nỡ định giá, như chiếc áo khoác đã theo một người suốt bốn năm đại học. Họ chỉ nói: “Ai cần thì lấy, cho em xin ít tiền cà phê”.',
                ],
                quote: 'Đồ cũ không mất giá. Nó chỉ chờ người kế tiếp cần đến nó.',
            },
            {
                id: 'giao-trinh-di-tiep', heading: 'Giáo trình đi tiếp',
                paragraphs: [
                    'Gian sách là nơi đông nhất vào đầu mỗi học kỳ. Tuấn, sinh viên năm hai, mua được trọn bộ giáo trình của năm nhất với giá bằng một bữa ăn trưa.',
                    'Người bán thường kẹp thêm tờ ghi chú: chương nào quan trọng, thầy cô hay hỏi gì. Có những cuốn đã qua tay bốn khóa, lề giấy kín chữ viết tay của nhiều người khác nhau.',
                ],
                image: { src: img('cho-do-cu-giao-trinh'), caption: 'Gian giáo trình vào tuần đầu của học kỳ mới.' },
            },
            {
                id: 'chuyen-o-lai-sau-moi-phien', heading: 'Chuyện ở lại sau mỗi phiên',
                paragraphs: [
                    'Cuối buổi, những món không bán được không bị bỏ lại. Nhóm tổ chức gom chúng vào hai thùng lớn để gửi cho câu lạc bộ thiện nguyện của trường.',
                    'Nhờ vậy, mỗi phiên chợ kết thúc bằng hai việc: dọn sạch con đường và nhẹ đi một chút cho những người đang cần.',
                ],
            },
            {
                id: 'phien-cho-tiep-theo', heading: 'Phiên chợ tiếp theo',
                paragraphs: [
                    'Nhóm đang bàn việc tìm một khoảng sân cố định có mái che, vì mùa mưa sắp tới. Chưa ai biết có xin được không, nhưng danh sách người muốn đăng ký gian hàng đã dài hơn số chỗ trống.',
                    'Chị Hà sẽ ra trường sau hai tháng nữa. Chị nói điều mong nhất là có một bạn khóa dưới nhận lại tấm bạt, để phiên chợ tiếp tục mà không cần ai nhắc.',
                ],
            },
        ],
    },
    {
        id: 'm5', slug: 'giu-nhip-mua-thi', categorySlug: 'suc-khoe', category: 'Sức khỏe tinh thần',
        title: 'Giữ nhịp mùa thi',
        deck: 'Thức khuya, cà phê và những lời hứa “sau kỳ thi sẽ nghỉ”: ba sinh viên kể cách họ giữ sức mà vẫn không bỏ mục tiêu.',
        author: 'Nhóm Magazine YouthNews', publishedAt: '2026-12-01T09:00:00',
        cover: img('giu-nhip-cover'), coverCaption: 'Một góc bàn học sau nửa đêm trong tuần thi cuối kỳ.',
        tags: ['Sức khỏe tinh thần', 'Mùa thi', 'Longform'],
        sections: [
            {
                id: 'tuan-thi-tuan-lech-gio', heading: 'Tuần thi, tuần lệch giờ',
                paragraphs: [
                    'Nga bắt đầu ôn từ chín giờ tối và thường dừng lúc hai giờ sáng. Cô uống ba ly cà phê một ngày và tự nhủ chỉ cần chịu đựng thêm một tuần nữa.',
                    'Đến ngày thứ tư, Nga nhận ra mình đọc một trang giáo trình hai lần mà vẫn không nhớ mình vừa đọc gì. Cô gọi đó là lúc “đầu như bị kẹt số”.',
                ],
            },
            {
                id: 'ke-hoach-ba-muoi-phut', heading: 'Kế hoạch ba mươi phút',
                paragraphs: [
                    'Nga chia buổi ôn thành từng khối ba mươi phút, giữa mỗi khối nghỉ năm phút để đứng dậy, uống nước hoặc nhìn ra cửa sổ. Ban đầu cô thấy mình “phí thời gian”.',
                    'Sau hai ngày, cô thấy số trang đã đọc không giảm mà đầu óc tỉnh táo hơn. Điều thay đổi lớn nhất là cô không còn ngồi nhìn trang sách trong trạng thái đã mệt mà vẫn cố.',
                ],
            },
            {
                id: 'ngu-khong-phai-phan-thuong', heading: 'Ngủ không phải phần thưởng',
                paragraphs: [
                    'Một cán bộ tư vấn của trường nói với các bạn rằng ngủ đủ giấc trước ngày thi không phải là điều xa xỉ. Chị khuyên đặt giờ đi ngủ như đặt giờ vào phòng thi: một mốc cố định.',
                    'Duy, bạn cùng phòng của Nga, ban đầu không tin. Cậu thử một tuần ngủ trước nửa đêm và thừa nhận buổi sáng làm bài trôi chảy hơn những lần thức trắng trước đó.',
                ],
                quote: 'Mình từng nghĩ thức khuya là cố gắng. Hóa ra có khi nó chỉ là mệt hơn.',
                image: { src: img('giu-nhip-nghi'), caption: 'Một ly nước ấm và mười phút nghỉ giữa hai buổi ôn.' },
            },
            {
                id: 'khi-ap-luc-khong-con-la-dong-luc', heading: 'Khi áp lực không còn là động lực',
                paragraphs: [
                    'Áp lực vừa phải có thể giúp tập trung, nhưng nếu nó khiến bạn không ăn nổi, không ngủ nổi hoặc hoảng sợ kéo dài thì đó là dấu hiệu cần dừng lại.',
                    'Nếu cảm thấy kiệt sức kéo dài, hãy trao đổi với phòng tư vấn của trường hoặc một cơ sở y tế. Bài viết này chỉ chia sẻ trải nghiệm, không thay thế lời khuyên của chuyên gia.',
                ],
            },
            {
                id: 'sau-ky-thi', heading: 'Sau kỳ thi',
                paragraphs: [
                    'Kết quả của ba người không giống nhau, và không ai nói đó là nhờ “công thức” nào. Nhưng cả ba đều nhắc đến cảm giác hôm cuối cùng ra khỏi phòng thi mà vẫn còn sức để cười.',
                    'Nga vẫn uống cà phê, chỉ là ít hơn. Cô còn giữ tờ giấy nhắn dán trên bàn học: “Nghỉ năm phút cũng là một phần của ôn thi”.',
                ],
            },
        ],
    },
    {
        id: 'm6', slug: 'doi-bong-khoa-mot-mua-giai', categorySlug: 'the-thao', category: 'Thể thao sinh viên',
        title: 'Đội bóng khoa và một mùa giải',
        deck: 'Không sân cỏ nhân tạo, không nhà tài trợ lớn: một đội bóng gồm sinh viên năm nhất đến năm cuối học cách thua trước khi biết thắng.',
        author: 'Nhóm Magazine YouthNews', publishedAt: '2026-12-03T17:30:00',
        cover: img('doi-bong-cover'), coverCaption: 'Sân bóng của trường lúc năm giờ chiều, khi buổi tập sắp bắt đầu.',
        tags: ['Thể thao sinh viên', 'Bóng đá', 'Longform'],
        sections: [
            {
                id: 'buoi-tap-dau-tien', heading: 'Buổi tập đầu tiên',
                paragraphs: [
                    'Mười bốn người đến sân, nhưng chỉ có chín đôi giày đá bóng. Số còn lại mang giày chạy bộ hoặc giày vải. Có người quên mang nước, có người quên cả tên đồng đội mới.',
                    'Đội trưởng Khải, sinh viên năm ba, không giảng giải gì nhiều. Cậu chia hai đội, thả bóng giữa sân và để mọi người tự làm quen bằng những đường chuyền hỏng.',
                ],
            },
            {
                id: 'huan-luyen-vien-la-chi-thu-quy', heading: 'Huấn luyện viên là chị thủ quỹ',
                paragraphs: [
                    'Đội không có huấn luyện viên chuyên nghiệp. Người đứng bên đường biên mỗi buổi tập là chị Thu, thủ quỹ của đoàn khoa, từng chơi bóng đá phong trào nhiều năm.',
                    'Chị không dạy chiến thuật phức tạp. Chị chỉ yêu cầu hai điều: ai đến muộn phải báo trước, và không ai được chê đồng đội khi họ vừa mắc lỗi.',
                ],
                quote: 'Thua một trận thì buồn một buổi. Nhưng chê nhau thì buồn cả mùa.',
            },
            {
                id: 'thua-ba-tran-lien-tiep', heading: 'Thua ba trận liên tiếp',
                paragraphs: [
                    'Ba trận đầu mùa giải, đội thua với các tỉ số khiến cả nhóm lặng đi. Sau trận thứ ba, có người nhắn vào nhóm chung rằng mình sẽ nghỉ để tập trung học.',
                    'Khải không trả lời ngay. Hôm sau, cậu gọi từng người một, không hỏi chuyện bóng đá, chỉ hỏi dạo này học hành ra sao. Phần lớn ở lại.',
                ],
                image: { src: img('doi-bong-thua'), caption: 'Bảng tỉ số cuối trận thứ ba của mùa giải.' },
            },
            {
                id: 'tien-san-tien-ao', heading: 'Tiền sân, tiền áo',
                paragraphs: [
                    'Mỗi trận đấu, đội phải góp tiền thuê sân và mua nước. Khoản thu từ quỹ đoàn khoa chỉ đủ cho một nửa, phần còn lại do từng người tự đóng.',
                    'Chiếc áo đồng phục được thiết kế bởi một bạn năm hai học mỹ thuật, in với giá rẻ nhất có thể. Không phải ai cũng mua đủ ngay, nên thủ quỹ cho phép trả dần theo từng tháng.',
                ],
            },
            {
                id: 'tran-cuoi-mua', heading: 'Trận cuối mùa',
                paragraphs: [
                    'Đội kết thúc mùa giải ở nửa dưới bảng xếp hạng. Trận cuối họ hòa, và đó là lần đầu tiên cả sân đứng lên hò reo vì một kết quả hòa.',
                    'Khải sắp ra trường. Cậu nói điều cậu nhớ nhất không phải bàn thắng nào, mà là hình ảnh mười bốn người ngồi trên bậc thềm, chia nhau chai nước cuối cùng sau trận đấu.',
                ],
            },
        ],
    },
    {
        id: 'm7', slug: 'dong-luong-lam-them-dau-tien', categorySlug: 'kinh-te', category: 'Việc làm thêm',
        title: 'Đồng lương làm thêm đầu tiên',
        deck: 'Hai triệu rưỡi một tháng đi về đâu? Ba sinh viên chia sẻ cách họ chi tiêu, để dành và học cách nói “không” với những khoản không cần thiết.',
        author: 'Nhóm Magazine YouthNews', publishedAt: '2026-12-04T08:00:00',
        cover: img('luong-dau-cover'), coverCaption: 'Một bảng ghi chép thu chi viết tay của sinh viên năm hai.',
        tags: ['Việc làm thêm', 'Tài chính cá nhân', 'Longform'],
        sections: [
            {
                id: 'thang-luong-dau', heading: 'Tháng lương đầu',
                paragraphs: [
                    'Linh nhận khoản tiền đầu tiên từ công việc phục vụ quán cà phê vào một chiều thứ Sáu. Con số không lớn, nhưng cô đứng nhìn tin nhắn báo tiền về khá lâu.',
                    'Câu đầu tiên cô nghĩ đến là mời cả phòng đi ăn. Câu thứ hai, đến muộn hơn một chút, là: “Mình có biết số tiền này phải dùng vào những việc gì không?”.',
                ],
            },
            {
                id: 'chia-thanh-bon-phan', heading: 'Chia thành bốn phần',
                paragraphs: [
                    'Linh chia tiền thành bốn phần: chi phí cố định, ăn uống, khoản dành cho việc học và một khoản nhỏ để dành. Cô viết con số vào sổ tay vào ngày đầu tháng.',
                    'Cách chia không hoàn hảo, nhưng giúp cô biết mình đã tiêu bao nhiêu vào giữa tháng thay vì chỉ ngạc nhiên vào cuối tháng.',
                ],
            },
            {
                id: 'nhung-khoan-vat', heading: 'Những khoản vặt',
                paragraphs: [
                    'Điều khiến ví nhẹ đi nhanh nhất không phải những khoản lớn mà là những lần mua nhỏ: ly trà sữa, món đồ giảm giá, đơn hàng “chỉ vài chục nghìn”.',
                    'Bình, bạn của Linh, thử ghi lại mọi khoản chi trong hai tuần. Cuối kỳ ghi chép, cậu ngạc nhiên vì tổng những lần mua nhỏ lớn hơn cả tiền trọ.',
                ],
                quote: 'Tiền không biến mất. Nó chỉ chia nhỏ ra đến mức mình không còn nhìn thấy.',
            },
            {
                id: 'lan-dau-tu-choi', heading: 'Lần đầu từ chối',
                paragraphs: [
                    'Học cách nói “không” khó hơn học cách tiết kiệm. Có lần nhóm bạn rủ đi chơi xa, Linh phải thật sự suy nghĩ mới trả lời được rằng tháng này mình không đi.',
                    'Cô nói bạn bè không giận, như cô từng sợ. Có người còn nhắn lại rằng họ cũng đang cố làm điều tương tự nhưng ngại nói ra.',
                ],
                image: { src: img('luong-dau-tu-choi'), caption: 'Chiếc ví và bảng chi tiêu viết tay của Linh.' },
            },
            {
                id: 'dieu-chua-tinh-den', heading: 'Điều chưa tính đến',
                paragraphs: [
                    'Có hai điều Linh ước mình biết sớm hơn: đọc kỹ thỏa thuận làm việc, kể cả khi chỉ là lời hẹn miệng, và không bao giờ đóng tiền “phí giữ chỗ” cho một công việc chưa gặp mặt.',
                    'Nếu bạn cần việc làm thêm, hãy hỏi rõ mức lương, ca làm, thời gian thanh toán và người chịu trách nhiệm. Một nơi đáng tin sẽ không ngại trả lời những câu hỏi đó.',
                ],
            },
        ],
    },
]
