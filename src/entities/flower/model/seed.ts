import type { Flower } from "../model/types";

/** Стартовые цветы (seed), используются когда localStorage пуст. */
export const seedFlowers: Flower[] = [
  {
    id: "fl-red-rose",
    name: "Роза красная «Grand Prix»",
    categoryId: "cat-roses",
    price: 350,
    image: "https://images.unsplash.com/photo-1494972308805-463bc619d34e?w=800",
    description:
      "Классическая красная роза с крупным бутоном и бархатными лепестками. Символ страсти и любви, идеальна для романтических поводов.",
    care: "Подрезать стебли под углом, менять воду каждые 2 дня, держать в прохладе.",
  },
  {
    id: "fl-white-rose",
    name: "Роза белая «Avalanche»",
    categoryId: "cat-roses",
    price: 320,
    image: "https://images.unsplash.com/photo-1495231916356-a86217efff12?w=800",
    description:
      "Элегантная белая роза с плотным бутоном. Часто используется в свадебных букетах и нежных композициях.",
    care: "Свежая вода, удаление нижних листьев, избегать прямого солнца.",
  },
  {
    id: "fl-tulip-yellow",
    name: "Тюльпан оранжевый «Bloom Tech»",
    categoryId: "cat-tulips",
    price: 90,
    image: "https://images.unsplash.com/photo-1747227824874-552f24ea17bf?w=800",
    description:
      "Яркий жёлтый тюльпан с крепким стеблем. Весеннее настроение и символ радости.",
    care: "Ставить в холодную воду, стебли продолжают расти — подрезать при необходимости.",
  },
  {
    id: "fl-tulip-pink",
    name: "Тюльпан розовый «Mystic van Eijk»",
    categoryId: "cat-tulips",
    price: 95,
    image: "https://images.unsplash.com/photo-1520763185298-1b434c919102?w=800",
    description:
      "Нежный розовый тюльпан с крупным бутоном и лёгким ароматом. Отлично смотрится в массовых посадках букета.",
    care: "Холодная вода, прохладное место, вода по мере испарения.",
  },
  {
    id: "fl-peony-pink",
    name: "Пион розовый «Sarah Bernhardt»",
    categoryId: "cat-peony",
    price: 480,
    image: "https://images.unsplash.com/photo-1782231472585-43845cd1ba8c?w=800",
    description:
      "Пышный махровый пион с нежно-розовыми лепестками и пьянящим ароматом. Один из самых популярных пионов в мире.",
    care: "Раскрыть бутон: подрезать стебель и поставить в тёплую воду на пару часов.",
  },
  {
    id: "fl-orchid-white",
    name: "Орхидея белая «Phalaenopsis»",
    categoryId: "cat-orchid",
    price: 1200,
    image: "https://images.unsplash.com/photo-1636075802683-64fc84a0dd81?w=800",
    description:
      "Грациозная фаленопсис в горшке. Цветёт до нескольких месяцев, неприхотлива в уходе.",
    care: "Полив раз в неделю, рассеянный свет, не переувлажнять корни.",
  },
];
