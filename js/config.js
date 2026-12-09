/* =========================================================================
   CẤU HÌNH DỮ LIỆU THIỆP SINH NHẬT (DỄ DÀNG IMPORT VÀO REACT PROPS/CONTEXT)
   ========================================================================= */

const BIRTH_DATE = "22/12/2005";
const TARGET_DATE = "22/12/2026";

function calcAge(birthStr, targetStr) {
  const [, , by] = birthStr.split("/").map(Number);
  const [, , ty] = targetStr.split("/").map(Number);
  return Math.max(0, ty - by);
}

const AGE = calcAge(BIRTH_DATE, TARGET_DATE);

export const USER_CONFIG = {
  // Mã PIN mở khóa (6 số) & ảnh hiển thị bên trái khung nhập PIN
  pinCode: "221205",
  pinImageUrl: "./images/pin-cover.jpg",

  birthDate: BIRTH_DATE,
  targetDate: TARGET_DATE,
  age: AGE,

  // Đường dẫn file nhạc nền (đoạn clip 44.56s đã cắt sẵn đoạn cao trào)
  bgmUrl: "./Shape_Of_My_Heart.mp3",
  bgmClimaxStart: 0,

  // Phụ đề lời bài hát đồng bộ theo 44.56s của Shape_Of_My_Heart.mp3
  bgmLyrics: [
    [0.5, "I know that the spades are the swords of a soldier"],
    [6.5, "I know that the clubs are weapons of war"],
    [12.5, "I know that diamonds mean money for this art"],
    [18.5, "But that's not the shape of my heart"],
    [24.5, "That's not the shape, the shape of my heart"],
    [29.5, "And if I told you that I loved you"],
    [35.5, "You'd maybe think there's something wrong"],
    [40.0, "I'm not a man of too many faces"]
  ],

  // 1. Trình tự vẽ chữ bằng hạt 3D:
  //    Ngày sinh & tuổi, tiếp theo là các cặp câu lục bát (6-8) và câu nhấn riêng
  poeticLines: [
    `${BIRTH_DATE}\nSinh nhật tuổi ${AGE}`,
    "Nắng mai rọi sáng khung trời,\nĐất quay trở lại đúng nơi ban đầu.",
    "Chúc bé thuận lợi về sau,\nTìm nơi xứng đáng, khởi đầu vững vàng.",
    "Mai này công việc thênh thang,\nĐừng quên bên cạnh sẵn sàng đồng minh.",
    "Ờm thì ...",
    "Thành tâm thành ý thành tình,\nThành tri kỉ trước rồi mình thành đôi.",
    "Nhé bé! 😘"
  ],

  // Danh sách tên gọi thân thương và mẫu lời chúc ngẫu nhiên khi bấm vào đám mây
  cloudNames: ["Lan Anh", "Bé Bi", "Công chúa", "Công chúa nhỏ", "Em bé"],
  cloudWishTemplates: [
    "Chúc mừng sinh nhật {name} nhé!",
    "{name} tuổi mới thật nhiều niềm vui nha!",
    "Mong mọi điều dịu dàng nhất đến với {name}!",
    "Hôm nay {name} là rạng rỡ nhất!",
    "Chúc {name} luôn mỉm cười thật tươi!",
    "Sinh nhật thật ngọt ngào nhé {name}!"
  ],

  // 2. Danh sách ảnh kỷ niệm (dùng trong hiệu ứng bung ảnh, sách lật 3D & cây kỷ niệm 3D):
  polaroidPhotos: [
    { url: "./images/pin-cover.jpg", caption: "Tuổi mới rực rỡ", theme: 0 },
    { url: "./images/pin-cover.jpg", caption: "Khoảnh khắc ngọt ngào", theme: 1 },
    { url: "./images/pin-cover.jpg", caption: "Luôn mỉm cười nhé", theme: 2 },
    { url: "./images/pin-cover.jpg", caption: "Điều ước nhiệm màu", theme: 3 },
    { url: "./images/pin-cover.jpg", caption: "Ngày thật đặc biệt", theme: 4 },
    { url: "./images/pin-cover.jpg", caption: "Kỷ niệm đáng nhớ", theme: 5 },
    { url: "./images/pin-cover.jpg", caption: "Hạnh phúc trọn vẹn", theme: 6 },
    { url: "./images/pin-cover.jpg", caption: "Mãi bên nhau nhé", theme: 7 }
  ]
};

export const CAKE_STATE = {
  ASSEMBLING: "assembling",
  IDLE: "idle",
  BLOWING_APPROACH: "blowing_approach",
  BLOWN: "blown",
  CONVERGING: "converging",
  FOUNTAIN: "fountain",
  FADING: "fading",
  MODAL: "modal",
  GALLERY: "gallery"
};
