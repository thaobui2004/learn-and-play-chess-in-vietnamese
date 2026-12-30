// Lessons. In a `stars` lesson only White moves and must collect every star.
export const LESSONS = [
  {
    title: 'Bàn cờ và quân cờ',
    kind: 'tour',
    fen: 'start',
    text: [
      'Bàn cờ có 8 × 8 = 64 ô. Cột đánh chữ a đến h, hàng đánh số 1 đến 8. Khi đặt bàn, ô góc bên tay phải của con là ô sáng.',
      'Mỗi bên có 16 quân: 1 Vua, 1 Hậu, 2 Xe, 2 Tượng, 2 Mã, 8 Tốt. Hậu đứng ở ô cùng màu với mình. Trắng đi trước.',
    ],
    tip: 'Chạm vào một quân bất kỳ để thầy giới thiệu.',
  },
  {
    title: 'Xe',
    kind: 'stars',
    fen: '8/8/8/8/8/8/8/R7 w - - 0 1',
    stars: ['a6', 'f6', 'f2'],
    text: [
      'Xe đi thẳng theo hàng ngang hoặc cột dọc, bao nhiêu ô cũng được, nhưng không nhảy qua quân khác.',
      'Hãy dùng Xe lấy hết 3 ngôi sao.',
    ],
    tip: 'Chạm vào Xe để thấy các ô đi được.',
  },
  {
    title: 'Tượng',
    kind: 'stars',
    fen: '8/8/8/8/8/8/8/2B5 w - - 0 1',
    stars: ['f4', 'd6', 'a3'],
    text: [
      'Tượng đi chéo, bao nhiêu ô cũng được. Tượng luôn ở trên một màu ô suốt cả ván.',
      'Lấy hết 3 ngôi sao.',
    ],
    tip: 'Để ý: các ngôi sao đều cùng màu ô với Tượng.',
  },
  {
    title: 'Hậu',
    kind: 'stars',
    fen: '8/8/8/8/8/8/8/3Q4 w - - 0 1',
    stars: ['d7', 'h3', 'b3', 'g8'],
    text: [
      'Hậu là quân mạnh nhất: đi được như Xe và như Tượng.',
      'Lấy hết 4 ngôi sao với càng ít nước càng tốt.',
    ],
    tip: 'Thẳng hoặc chéo đều được.',
  },
  {
    title: 'Vua',
    kind: 'stars',
    fen: '8/8/8/8/8/8/8/4K3 w - - 0 1',
    stars: ['e2', 'f3', 'e4'],
    text: [
      'Vua đi mọi hướng nhưng mỗi lần chỉ 1 ô. Vua là quân quan trọng nhất: mất Vua là thua.',
      'Đưa Vua đến 3 ngôi sao.',
    ],
    tip: 'Chậm mà chắc.',
  },
  {
    title: 'Mã',
    kind: 'stars',
    fen: '8/8/8/8/8/8/PPP5/1N6 w - - 0 1',
    stars: ['c3', 'e4', 'f6'],
    only: 'N',
    text: [
      'Mã đi hình chữ L: 2 ô theo một hướng rồi 1 ô rẽ ngang. Mã là quân duy nhất nhảy qua được quân khác.',
      'Lấy hết 3 ngôi sao.',
    ],
    tip: 'Mã nhảy qua hàng Tốt được đấy.',
  },
  {
    title: 'Tốt',
    kind: 'stars',
    fen: '8/8/8/8/8/8/4P3/8 w - - 0 1',
    stars: ['e4', 'e5', 'e6'],
    text: [
      'Tốt chỉ tiến, không lùi. Mỗi lần 1 ô; riêng nước đầu tiên được tiến 1 hoặc 2 ô.',
      'Đưa Tốt qua hết các ngôi sao.',
    ],
    tip: 'Lần đầu có thể nhảy 2 ô.',
  },
  {
    title: 'Ăn quân',
    kind: 'stars',
    fen: '8/8/4b3/3n4/4p3/3P4/8/8 w - - 0 1',
    stars: ['e4', 'd5', 'e6'],
    only: 'P',
    text: [
      'Đi vào ô có quân đối phương là ăn quân đó. Riêng Tốt đi thẳng nhưng ăn chéo 1 ô.',
      'Dùng Tốt ăn lần lượt cả 3 quân đen.',
    ],
    tip: 'Mỗi lần ăn chéo 1 ô về phía trước.',
  },
  {
    title: 'Chiếu và chiếu hết',
    kind: 'goal',
    goal: 'mate',
    fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
    text: [
      'Chiếu là khi Vua bị đe doạ. Bên bị chiếu phải thoát ngay: chạy Vua, che, hoặc ăn quân chiếu.',
      'Không còn cách thoát là chiếu hết, ván cờ kết thúc. Hãy chiếu hết Vua đen trong 1 nước.',
    ],
    tip: 'Vua đen bị chính Tốt của mình chặn đường.',
  },
  {
    title: 'Hoà cờ',
    kind: 'goal',
    goal: 'mate',
    fen: '7k/8/6K1/8/8/8/5Q2/8 w - - 0 1',
    text: [
      'Ván cờ hoà khi: bên đến lượt không còn nước hợp lệ mà không bị chiếu (hết nước, hay pat); lặp lại thế cờ 3 lần; 50 nước không ăn quân và không đi Tốt; hoặc hai bên không đủ quân để chiếu hết.',
      'Con đang thắng lớn. Hãy chiếu hết, đừng làm đối phương hết nước!',
    ],
    tip: 'Qf7 là hoà đấy. Tìm nước có chiếu.',
  },
  {
    title: 'Nhập thành',
    kind: 'goal',
    goal: 'castle',
    fen: 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1',
    text: [
      'Vua đi 2 ô về phía Xe, Xe nhảy qua đứng cạnh Vua. Chỉ được khi Vua và Xe đó chưa đi lần nào, giữa chúng trống, và Vua không bị chiếu, không đi qua hay đến ô bị tấn công.',
      'Hãy nhập thành, gần hay xa đều được.',
    ],
    tip: 'Chạm Vua rồi chọn ô cách 2 bước.',
  },
  {
    title: 'Bắt tốt qua đường',
    kind: 'goal',
    goal: 'enpassant',
    fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
    text: [
      'Khi Tốt đối phương vừa tiến 2 ô và đứng ngang cạnh Tốt của con, con được ăn nó như thể nó chỉ tiến 1 ô. Quyền này chỉ có ngay ở nước kế tiếp.',
      'Đen vừa đi d7–d5. Hãy bắt nó qua đường.',
    ],
    tip: 'Tốt e5 ăn chéo lên d6.',
  },
  {
    title: 'Phong cấp',
    kind: 'goal',
    goal: 'promote',
    fen: '8/1P4k1/8/8/8/8/6K1/8 w - - 0 1',
    text: [
      'Tốt đi đến hàng cuối sẽ được đổi thành Hậu, Xe, Tượng hoặc Mã. Thường chọn Hậu.',
      'Đưa Tốt b7 lên phong cấp.',
    ],
    tip: 'Chỉ còn 1 bước.',
  },
];
