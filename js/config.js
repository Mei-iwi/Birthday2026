/* =========================================================================
   CẤU HÌNH DỮ LIỆU THIỆP (DỄ DÀNG IMPORT VÀO REACT PROPS/CONTEXT)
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
  // Mã PIN mở khóa (6 số) & mã PIN ẩn Giáng Sinh (251226)
  pinCode: "221205",
  christmasPinCode: "251226",
  pinImageUrl: "./images/pin-cover.jpg",

  birthDate: BIRTH_DATE,
  targetDate: TARGET_DATE,
  age: AGE,

  // Đường dẫn file nhạc nền (sinh nhật & giáng sinh ẩn)
  bgmUrl: "./Shape_Of_My_Heart.mp3",
  christmasBgmUrl: "./Christmas%20.mp3",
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
  //    Ngày sinh & tuổi, các cặp câu lục bát (6-8), câu nhấn riêng và câu cuối Happy Birthday có hoa lá chim
  poeticLines: [
    `${TARGET_DATE}\nSinh nhật tuổi ${AGE}`,
    "Nắng mai rọi sáng khung trời,\nĐất quay trở lại đúng nơi ban đầu.",
    "Tuổi mới rạng rỡ sắc màu,\nChạm tay ước muốn, nhịp cầu hanh thông.",
    "Nụ cười rạng rỡ bên trong,\nĂn ngon ngủ kỹ, thong dong mỗi ngày.",
    "Happy Birthday"
  ],

  // Danh sách tên gọi thân thương & bộ câu chúc đám mây (không nhắc đến sinh nhật)
  cloudNames: ["Lan Anh", "Bé Bi", "Công chúa", "Công chúa nhỏ", "Em bé"],
  cloudWishTemplates: [
    "Mong mọi điều dịu dàng nhất luôn bên {name}!",
    "{name} lúc nào cũng thật rạng rỡ và bình an nhé!",
    "Hôm nay {name} là công chúa xinh đẹp nhất!",
    "Chúc {name} luôn mỉm cười thật tươi mỗi ngày!",
    "Cảm ơn {name} vì đã luôn thật đáng yêu như thế!",
    "Mong {name} đi đâu cũng gặp toàn điều may mắn!",
    "Thế giới trở nên ngọt ngào hơn từ khi có {name}!"
  ],

  // 2. Danh sách ảnh kỷ niệm đa dạng (dùng trong sách lật 3D, cây kỷ niệm 3D & máy bay kéo ảnh)
  polaroidPhotos: [
    { url: "./images/photos/IMG_20261208_210445.jpg", caption: "Tuổi mới rực rỡ" },
    { url: "./images/photos/IMG_20261208_205908.jpg", caption: "Khoảnh khắc ngọt ngào" },
    { url: "./images/photos/IMG_20261208_205725.jpg", caption: "Luôn mỉm cười nhé" },
    { url: "./images/photos/IMG_20261208_205412.jpg", caption: "Điều ước nhiệm màu" },
    { url: "./images/photos/IMG_20261206_215056.jpg", caption: "Ngày thật đặc biệt" },
    { url: "./images/photos/IMG_20261126_033335.jpg", caption: "Kỷ niệm đáng nhớ" },
    { url: "./images/photos/IMG_20261119_121251.jpg", caption: "Hạnh phúc trọn vẹn" },
    { url: "./images/photos/IMG_20261119_120516.jpg", caption: "Mãi bên nhau nhé" },
    { url: "./images/photos/IMG_20260726_174929.jpg", caption: "Nắng mai dịu dàng" },
    { url: "./images/photos/IMG_20260726_174620.jpg", caption: "Rạng ngời mỗi ngày" },
    { url: "./images/photos/IMG_20260724_231056.jpg", caption: "Ánh mắt long lanh" },
    { url: "./images/photos/IMG_20260724_231054.jpg", caption: "Thật nhiều niềm vui" },
    { url: "./images/photos/IMG_20260724_231052.jpg", caption: "Bình an bên em" },
    { url: "./images/photos/Screenshot_2026-08-27-18-17-07-461_com.facebook.orca-edit.jpg", caption: "Thương thật nhiều" },
    { url: "./images/photos/Screenshot_2026-08-27-17-24-15-801_com.ss.android.ugc.trill-edit.jpg", caption: "Mãi đáng yêu nhé" }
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
