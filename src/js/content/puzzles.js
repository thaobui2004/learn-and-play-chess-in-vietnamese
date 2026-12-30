// Puzzles. White to move; `goal` decides what counts as solved.
export const PUZZLES = [
  {
    title: 'Ăn quân không ai giữ',
    goal: 'take',
    answer: ['d2d5'],
    fen: '4k3/8/8/3n4/8/8/3R4/4K3 w - - 0 1',
    hint: 'Mã đen không có quân nào bảo vệ.',
  },
  {
    title: 'Chiếu hết hàng cuối',
    goal: 'mate',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    hint: 'Vua đen không có đường lên.',
  },
  {
    title: 'Hậu được Vua yểm trợ',
    goal: 'mate',
    fen: '7k/8/5K2/8/8/8/6Q1/8 w - - 0 1',
    hint: 'Đặt Hậu sát Vua đen, nơi Vua trắng bảo vệ được.',
  },
  {
    title: 'Đòn chĩa đôi của Mã',
    goal: 'take',
    answer: ['d5c7'],
    fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
    hint: 'Tìm ô Mã vừa chiếu Vua vừa đánh Xe.',
  },
  {
    title: 'Chiếu hết của học trò',
    goal: 'mate',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    hint: 'Ô f7 chỉ có Vua đen giữ.',
  },
  {
    title: 'Xiên quân',
    goal: 'take',
    answer: ['a1a5'],
    fen: '8/8/8/3k3q/8/8/8/R5K1 w - - 0 1',
    hint: 'Chiếu Vua theo hàng ngang: Hậu đứng ngay sau lưng Vua.',
  },
  {
    title: 'Chiếu hết bằng Mã',
    goal: 'mate',
    fen: '6rk/6pp/7N/8/8/8/8/6K1 w - - 0 1',
    hint: 'Vua đen bị quân nhà vây kín.',
  },
  {
    title: 'Hai Xe phối hợp',
    goal: 'mate',
    fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1',
    hint: 'Một Xe giữ hàng 7, Xe kia chiếu.',
  },
];
