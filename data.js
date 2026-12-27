/**
 * DỮ LIỆU HỒ SƠ CV — NGUYỄN LÊ THIÊN Á
 * ------------------------------------------------------------
 * Bạn có thể chỉnh sửa trực tiếp các thông tin trong file này
 * (như tên từng show âm nhạc, mô tả chi tiết, kỹ năng, liên hệ)
 * mà không cần sửa HTML hay CSS. Lưu lại và tải lại trang là xong!
 */
window.CV_DATA = {
  meta: {
    variantCode: "TVA-030405-NA",
    division: "PHÒNG ĐIỀU PHỐI SỰ KIỆN & TRUYỀN THÔNG",
    timelineBranch: "NHÁNH CHÍNH // NHA TRANG - VN",
    clearanceLevel: "BIẾN THỂ ĐƯỢC CẤP QUYỀN",
    statusText: "DÒNG THỜI GIAN ỔN ĐỊNH"
  },

  profile: {
    fullName: "Nguyễn Lê Thiên Á",
    roleHeadline: "Tổ Chức Sự Kiện • Hậu Cần & Sân Khấu • Quản Trị Marketing",
    dob: "03/04/2005",
    dobIso: "2005-04-03",
    school: "Đại học Khánh Hòa (từ 2023)",
    major: "Quản trị Marketing",
    targetRole: "Tổ chức sự kiện / Sales Marketing",
    availability: "Đang tìm việc",
    location: "Nha Trang, Khánh Hòa",
    tvaPortrait: "assets/tva-portrait.webp",
    tvaPortraitFallback: "assets/tva-portrait.png",
    formalPortrait: "assets/formal-portrait.jpg",
    summary:
      "Sinh viên ngành Quản trị Marketing tại Đại học Khánh Hòa, kết hợp tư duy truyền thông với kinh nghiệm hậu cần thực chiến tại Azumi Cosplay Nha Trang và bản lĩnh sân khấu qua 3 lần biểu diễn guitar điện trong các show âm nhạc. Chủ động sử dụng CapCut và Code AI để tăng tốc sản xuất nội dung và công cụ vận hành sự kiện. Đang tìm vị trí Tổ chức sự kiện hoặc Sales Marketing."
  },

  timeline: [
    {
      id: "azumi-cosplay",
      code: "SỰ KIỆN #01 // NEXUS-COSPLAY",
      period: "Kinh nghiệm thực chiến",
      variance: "+0.28 ΔT // HẬU CẦN",
      branchType: "Vận hành & Hậu cần",
      title: "Tổ Chức Sự Kiện — Azumi Cosplay Nha Trang",
      role: "Phụ trách Hậu cần (Event Logistics)",
      location: "Nha Trang, Khánh Hòa",
      badge: "HẬU CẦN HIỆN TRƯỜNG",
      teaser: "Lo vật tư, hậu trường, check-in và xử lý phát sinh tại hiện trường.",
      summary:
        "Tham gia đội ngũ tổ chức sự kiện cộng đồng cosplay & văn hóa Nhật Bản tại Nha Trang, đảm bảo khâu hậu cần vận hành thông suốt từ khâu chuẩn bị đến khi kết thúc chương trình.",
      highlights: [
        "Chuẩn bị, kiểm kê và phân bổ vật tư, khu vực chức năng tại địa điểm tổ chức.",
        "Hỗ trợ điều phối hậu trường cho cosplayer, khách mời và khu vực check-in/hoạt động.",
        "Phối hợp xử lý nhanh các tình huống phát sinh tại hiện trường để giữ đúng tiến độ chương trình."
      ],
      tags: ["Hậu cần sự kiện", "Điều phối hiện trường", "Làm việc nhóm"]
    },
    {
      id: "music-shows",
      code: "SỰ KIỆN #02 // NEXUS-STAGE-X3",
      period: "03 Lần Biểu Diễn",
      variance: "+0.46 ΔT // SÂN KHẤU",
      branchType: "Sân khấu & Âm nhạc",
      title: "Nghệ Sĩ Biểu Diễn Show Âm Nhạc (Guitar Điện)",
      role: "Guitarist — Trình diễn sân khấu (3 Shows)",
      location: "Nha Trang",
      badge: "03 SHOW ÂM NHẠC",
      teaser: "Acoustic Night tại Kh'om Coffee, 08/06/2025. Có poster và ảnh.",
      summary:
        "Trực tiếp đứng trên sân khấu biểu diễn guitar điện qua 3 chương trình âm nhạc, tích lũy cảm quan sân khấu sắc bén và khả năng phối hợp nhịp nhàng cùng ban tổ chức và đội kỹ thuật âm thanh.",
      highlights: [
        "Biểu diễn tại Acoustic Night, Kh'om Coffee × Lông Bông band (08/06/2025).",
        "Tham gia tổng duyệt (soundcheck), canh chỉnh tín hiệu nhạc cụ và phối hợp cue sân khấu cùng bộ phận âm thanh – ánh sáng.",
        "Giữ vững tâm lý, khuấy động không khí và kết nối cảm xúc khán giả trong môi trường biểu diễn trực tiếp.",
        "Hiểu rõ trải nghiệm của người đứng trên sân khấu để hỗ trợ nghệ sĩ tốt hơn khi đứng ở vai trò ban tổ chức."
      ],
      subEvents: [
        {
          label: "Acoustic Night — 08/06/2025",
          detail: "Kh'om Coffee × Lông Bông band • 8/24 Nguyễn Thiện Thuật • 19:00 – 21:00",
          image: "assets/show-khom-acoustic-night.jpg",
          alt: "Poster Acoustic Night của Kh'om Coffee và Lông Bông band, tối Chủ nhật 08/06/2025"
        },
        {
          label: "Tư liệu biểu diễn",
          detail: "Đêm nhạc acoustic trong không gian nhỏ",
          image: "assets/show-bieu-dien.jpg",
          alt: "Ban nhạc biểu diễn acoustic trong nhà, gồm guitar, bass và giọng hát"
        }
      ],
      tags: ["Guitar điện", "Soundcheck", "Bản lĩnh sân khấu"]
    },
    {
      id: "khu-marketing",
      code: "HỌC VẤN #03 // SACRED-ACADEMICS",
      period: "2023 – nay",
      variance: "+0.08 ΔT // HỌC THUẬT",
      branchType: "Học thuật & Chiến lược",
      title: "Đại Học Khánh Hòa (Nha Trang)",
      role: "Sinh viên ngành Quản trị Marketing",
      location: "Nha Trang, Khánh Hòa",
      badge: "QUẢN TRỊ MARKETING",
      teaser: "Từ 2023. Truyền thông sự kiện, dựng video CapCut, làm web bằng Code AI.",
      summary:
        "Trang bị nền tảng bài bản về hành vi khách hàng, chiến lược thương hiệu và truyền thông tích hợp để biến mỗi sự kiện thành một điểm chạm thương hiệu hiệu quả.",
      highlights: [
        "Xây dựng kế hoạch truyền thông trước – trong – sau sự kiện nhằm thu hút đúng tệp khán giả mục tiêu.",
        "Kết hợp dựng video ngắn bằng CapCut và ứng dụng Code AI để tạo landing page, công cụ hỗ trợ nhanh cho chiến dịch."
      ],
      tags: ["Quản trị Marketing", "Truyền thông sự kiện", "Tư duy chiến lược"]
    }
  ],

  skills: [
    {
      name: "Hậu Cần & Vận Hành Sự Kiện",
      category: "events",
      categoryLabel: "Sự kiện & Hậu cần",
      level: 5,
      rank: "THỰC CHIẾN",
      description:
        "Chuẩn bị vật tư, sắp xếp khu vực, điều phối hậu trường và giữ nhịp vận hành thực tế như tại Azumi Cosplay Nha Trang."
    },
    {
      name: "Điều Phối Sân Khấu & Soundcheck",
      category: "events",
      categoryLabel: "Sự kiện & Hậu cần",
      level: 4,
      rank: "VỮNG TAY",
      description:
        "Am hiểu quy trình backstage, kỹ thuật âm thanh – nhạc cụ và cue chương trình nhờ kinh nghiệm trực tiếp diễn show."
    },
    {
      name: "Quản Trị Marketing & Truyền Thông",
      category: "marketing",
      categoryLabel: "Marketing & Sân khấu",
      level: 4,
      rank: "CHUYÊN NGÀNH",
      description:
        "Nắm bắt tâm lý người tham dự, lập kế hoạch thu hút khách và truyền thông sự kiện bài bản theo chuyên ngành học."
    },
    {
      name: "Biểu Diễn Guitar Điện (03 Shows)",
      category: "marketing",
      categoryLabel: "Marketing & Sân khấu",
      level: 5,
      rank: "BẢN LĨNH",
      description:
        "Tự tin trình diễn trước đám đông, đọc không khí khán giả và xử lý tình huống trực tiếp trên sân khấu."
    },
    {
      name: "Dựng Video & Media với CapCut",
      category: "tech",
      categoryLabel: "Công cụ & Code AI",
      level: 4,
      rank: "THÀNH THẠO",
      description:
        "Biên tập recap sự kiện, clip teaser truyền thông nhanh, bắt nhịp âm nhạc và xu hướng mạng xã hội."
    },
    {
      name: "Code AI & Xây Dựng Công Cụ Số",
      category: "tech",
      categoryLabel: "Công cụ & Code AI",
      level: 4,
      rank: "CHỦ ĐỘNG",
      description:
        "Ứng dụng AI để code nhanh web sự kiện, form check-in, trang giới thiệu và tự động hóa tác vụ tổ chức."
    }
  ],

  advantages: [
    {
      code: "GÓC NHÌN 360°",
      title: "Hậu Trường + Sân Khấu",
      description:
        "Vừa từng chạy hậu cần ở Azumi Cosplay, vừa từng là nghệ sĩ guitar điện trên sân khấu 3 lần — hiểu rõ nỗi lo của cả ban tổ chức lẫn người biểu diễn."
    },
    {
      code: "MARKETING + SỰ KIỆN",
      title: "Tổ Chức Có Tư Duy Tiếp Thị",
      description:
        "Không chỉ chạy vận hành cho xong việc, mà biết gắn sự kiện với mục tiêu truyền thông, trải nghiệm khách tham dự và giá trị thương hiệu."
    },
    {
      code: "SẢN XUẤT NHANH",
      title: "CapCut + Code AI",
      description:
        "Tự chủ được từ clip truyền thông nhanh bằng CapCut đến việc dùng Code AI dựng công cụ web hỗ trợ sự kiện mà không bị phụ thuộc."
    }
  ],

  contacts: [
    {
      id: "email",
      label: "Thư Điện Tử (Email)",
      value: "otochinhlanh12@gmail.com",
      href: "mailto:otochinhlanh12@gmail.com",
      copyable: true
    },
    {
      id: "phone",
      label: "Đường Dây Nóng (SĐT)",
      value: "0788206721",
      href: "tel:0788206721",
      copyable: true
    },
    {
      id: "facebook",
      label: "Mạng Xã Hội (Facebook)",
      value: "facebook.com/seep.docter",
      href: "https://www.facebook.com/seep.docter",
      copyable: true
    },
    {
      id: "location",
      label: "Căn Cứ Hoạt Động",
      value: "Nha Trang, Khánh Hòa",
      href: null,
      copyable: false
    }
  ]
};
