/* 영앤클래식 3D 쇼룸 — 공식 브랜드관 데이터 (네이버 브랜드 커넥트 공식 브랜드 스토어)
   index.html 의 BRAND_HALL · NOTE_BRAND 를 그대로 추출했습니다(브랜드·상품명·할인가·제휴 링크 수정 없음).
   · 2026-12-19 brandconnect.naver.com 에서 쇼핑 커넥트 진행 ON · 실제 발급 링크를 확인한 상품만 담았습니다.
   · price/was 는 확인 시점의 실제 네이버 할인가·판매가(원), rate 는 상품 수수료율입니다. */
var BRAND_HALL = [
  {
    id: 'spao', name: '스파오 스토어', rateLabel: '5%',
    style: '남녀 공용 베이직 캐주얼 · 매시즌 스테디셀러',
    point: '수수료 5% · 리뷰 수천~2만 건의 베이직 기본템, 2만~5만 원대',
    products: [
      { id: 'bh_spao_hood', name: '스파오 씬라이트 후드 재킷', short: '스파오 씬라이트 후드 재킷',
        was: 59900, price: 53910, off: 10, rate: '5%', rating: '4.84', reviews: '2,909',
        img: 'https://shop-phinf.pstatic.net/20261125_277/1795579117403t46ce_PNG/129711929501658189_1624779145.png',
        url: 'https://naver.me/F8lk1cTS' },
      { id: 'bh_spao_fleece', name: '스파오 베이직 퍼플리스 집업', short: '스파오 베이직 퍼플리스 집업',
        was: 29900, price: 24900, off: 16, rate: '5%', rating: '4.85', reviews: '11,012',
        img: 'https://shop-phinf.pstatic.net/20260804_246/1785808912803eS2kY_JPEG/17780534488604779_1883848868.jpg',
        url: 'https://naver.me/GwfvGO4w' },
      { id: 'bh_spao_drawers', name: '스파오 남성 모달 드로즈 6팩', short: '스파오 남성 모달 드로즈 6팩',
        was: 35900, price: 24900, off: 30, rate: '5%', rating: '4.89', reviews: '21,805',
        img: 'https://shop-phinf.pstatic.net/20260226_221/1772062384844hP5Me_JPEG/10598352841892489_347511185.jpg',
        url: 'https://naver.me/I5wp6a6U' }
    ]
  },
  {
    id: 'sakpiens', name: '삭피엔스 브랜드 스토어', rateLabel: '12%~23%',
    style: '무압박 양말·보온 소품 전문',
    point: '수수료 12% · 첫 매출이 난 브랜드, 4천~1만 원대 겨울 양말',
    products: [
      { id: 'bh_sk_cashmere', name: '삭피엔스 프리미엄 캐시미어 울양말 3켤레', short: '삭피엔스 캐시미어 울양말',
        was: 7900, price: 5600, off: 29, rate: '12%', rating: '4.79', reviews: '1,952',
        img: 'https://shop-phinf.pstatic.net/20251016_145/17606038326593SRT4_JPEG/5790328798139990_146859206.jpg',
        url: 'https://naver.me/56XWK4a7' },
      { id: 'bh_sk_cotton', name: '삭피엔스 프리미엄 웜 코튼 무압박 양말 3켤레', short: '삭피엔스 웜 코튼 양말',
        was: 5900, price: 4600, off: 22, rate: '12%', rating: '4.8', reviews: '4,583',
        img: 'https://shop-phinf.pstatic.net/20251002_1/1759363827337NDKmr_JPEG/42270492926435223_723311713.jpg',
        url: 'https://naver.me/GgUno7Ib' },
      { id: 'bh_sk_men8', name: '삭피엔스 남자 기능성 면양말 8켤레', short: '삭피엔스 남자 면양말 8켤레',
        was: 26900, price: 16900, off: 37, rate: '12%', rating: '4.85', reviews: '2,230',
        img: 'https://shop-phinf.pstatic.net/20260910_151/1789018104521jni7W_JPEG/123150938008954055_1648190970.jpg',
        url: 'https://naver.me/G9UkcT2Z' }
    ]
  },
  {
    id: 'decathlon', name: '데카트론 코리아', rateLabel: '5%',
    style: '가성비 스포츠·방한 이너',
    point: '수수료 5% · 리뷰 1,700~3,400건의 방한 러닝 라인, 1만~3만 원대',
    products: [
      { id: 'bh_dc_tee', name: '데카트론 남성 하프집 러닝 긴팔 티 런 웜 100', short: '데카트론 하프집 러닝 티',
        was: 21900, price: 18900, off: 13, rate: '5%', rating: '4.8', reviews: '1,797',
        img: 'https://shop-phinf.pstatic.net/20260825_102/1787633210087EdUYN_JPEG/121765979240040316_956090469.jpeg',
        url: 'https://naver.me/GDQhF2T1' },
      { id: 'bh_dc_pants', name: '데카트론 남성 러닝 바지 방한 런 웜 100', short: '데카트론 방한 러닝 바지',
        was: 34900, price: 31900, off: 8, rate: '5%', rating: '4.82', reviews: '3,433',
        img: 'https://shop-phinf.pstatic.net/20231113_219/1699852090320bHXCT_JPEG/5691389141225111_1851739074.jpg',
        url: 'https://naver.me/GT4Bw3Wg' },
      { id: 'bh_dc_vest', name: '데카트론 남성 러닝 패딩 베스트 런 웜 500', short: '데카트론 러닝 패딩 베스트',
        was: 44900, price: 32900, off: 26, rate: '5%', rating: '4.85', reviews: '3,478',
        img: 'https://shop-phinf.pstatic.net/20260904_32/1788513313235uthVd_JPEG/14280087342729801_1950468865.jpeg',
        url: 'https://naver.me/5CCQf7FU' }
    ]
  },
  {
    id: 'fittingnam', name: '피팅남', rateLabel: '10%',
    style: '남성 밴딩·빅사이즈 팬츠',
    point: '수수료 10% · 허리 편한 기모 코듀로이·데님, 2만 원대',
    products: [
      { id: 'bh_fn_corduroy', name: '피팅남 남자 라드 기모 코듀로이 밴딩팬츠', short: '피팅남 코듀로이 밴딩팬츠',
        was: 33600, price: 25800, off: 23, rate: '10%', rating: '4.81', reviews: '653',
        img: 'https://shop-phinf.pstatic.net/20261020_87/17924780456572F71l_JPEG/60494881761031543_517384300.jpg',
        url: 'https://naver.me/xvCmXDYX' },
      { id: 'bh_fn_denim', name: '피팅남 남자 런우 기모 일자 데님팬츠', short: '피팅남 런우 기모 데님',
        was: 38800, price: 29800, off: 23, rate: '10%', rating: '4.73', reviews: '576',
        img: 'https://shop-phinf.pstatic.net/20261002_199/1790938548609aOy6q_JPEG/30539756622816151_1140840721.jpg',
        url: 'https://naver.me/FyAS3gC7' }
    ]
  }
];

window.YC_BRAND_NOTE = '이 페이지의 쇼핑 링크는 네이버 브랜드 커넥트 활동의 일환으로, 구매 시 수수료를 받을 수 있습니다.';
window.YC_BRAND_HALL = BRAND_HALL;
