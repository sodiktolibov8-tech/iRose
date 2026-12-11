import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

/* ---------- Поддерживаемые языки ---------- */

export const LANGUAGES = [
  { code: "ru", flag: "🇷🇺", name: "Русский" },
  { code: "en", flag: "🇬🇧", name: "English (UK)" },
  { code: "es", flag: "🇪🇨", name: "Español (Ecuador)" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];

/* ---------- Словарь ---------- */

const dict = {
  ru: {
    nav: {
      home: "Главная",
      catalog: "Каталог",
      admin: "Админка",
      menuLabel: "Навигация",
      openMenu: "Открыть меню",
      closeMenu: "Закрыть меню",
    },
    footer: "© 2026 irose — цветочная компания. Свежие цветы с заботой о вас.",
    home: {
      badge: "🌸 цветочная компания irose",
      whatsapp: "WhatsApp",
      telegram: "Telegram",
      title: "irose — язык цветов для ваших чувств",
      subtitle: "Свежие розы, тюльпаны, пионы и орхидеи. Изучите наш каталог, познакомьтесь с каждым цветком и выберите свой букет.",
      openCatalog: "Открыть каталог",
      forAdmin: "Для администратора",
      whyTitle: "Почему нас выбирают",
      whySub: "Четыре причины доверить нам свой букет",
      popularTitle: "Популярное сейчас",
      popularSub: "Выбор наших флористов этой недели",
      seeAll: "Смотреть все цветы →",
      quote: "«Цветы — это молчаливая поэтика, которая говорит громче слов»",
      quoteBy: "— девиз флористов irose",
      catsTitle: "Категории цветов",
      catsSub: "Всего категорий",
      features: [
        { title: "Свежесть 24 часа", text: "Срезаем цветы утром и доставляем в день заказа — никакого склада." },
        { title: "Доставка по городу", text: "Бесплатно от 3000 ₽, курьер бережно везёт букет в термокоробе." },
        { title: "Флористы-чемпионы", text: "Соберём букет по вашему описанию или поможем выбрать готовый." },
        { title: "Фото перед отправкой", text: "Показываем букет до доставки — вы точно знаете, что поедет." },
      ],
    },
    catalog: {
      title: "Каталог цветов",
      subtitle: "Фильтруйте по категориям и ищите по названию",
      all: "Все цветы",
      search: "Поиск по названию…",
      notFound: "Ничего не найдено 😔 Попробуйте другой фильтр.",
    },
    detail: {
      care: "Как ухаживать",
      back: "← В каталог",
      notFoundTitle: "Цветок не найден",
      notFoundText: "Возможно, он был удалён из каталога.",
      toCatalog: "В каталог",
      quantity: "Количество",
      adding: "Добавляем...",
      addToOrders: "Добавить в заказы",
      orderAdded: "Заказ добавлен",
      pcs: "шт.",
      orderError: "Не удалось добавить заказ",
    },
    admin: {
      catsTitle: "➕ Категории",
      catLabel: "Название категории",
      catPlaceholder: "Например: Хризантемы",
      addCat: "Добавить категорию",
      flowersCount: "цветков",
      flowerTitle: "➕ Цветы",
      name: "Название цветка",
      namePlaceholder: "Роза «Freedom»",
      category: "Категория",
      chooseCategory: "— выберите категорию —",
      price: "Цена (₽)",
      image: "URL изображения",
      desc: "Описание (мин. 10 символов)",
      descPlaceholder: "Расскажите о цветке…",
      care: "Уход (необязательно)",
      carePlaceholder: "Как ухаживать за цветком",
      addFlower: "Добавить цветок",
      reset: "Сбросить к стартовым данным",
      toastCat: "Категория добавлена и сохранена ✅",
      toastFlower: "Цветок добавлен и сохранён ✅",
      // --- Дашборд ---
      eyebrow: "Панель управления",
      title: "Администратор",
      statCategories: "Категории",
      statProducts: "Товары",
      statAvgPrice: "Средняя цена",
      dashboardCats: "Категории",
      products: "Товары",
      addProduct: "Добавить товар",
      searchPlaceholder: "Поиск по названию…",
      itemsCount: "товаров",
      itemsCountOne: "товар",
      noCategory: "Без категории",
      rename: "Переименовать",
      delete: "Удалить",
      renameConfirm: "Введите новое название категории:",
      deleteCatConfirm: "Удалить категорию «{name}»?",
      deleteFlowerConfirm: "Удалить «{name}»?",
      editFlower: "Редактировать",
      editModalTitle: "Редактировать товар",
      nameLabel: "Название",
      priceLabel: "Цена (₽)",
      careLabel: "Уход",
      cancel: "Отмена",
      save: "Сохранить",
      saveError: "Не удалось сохранить изменения",
      close: "Закрыть",
      serverError: "Ошибка сервера",
      uploading: "Загрузка...",
      uploadPhoto: "Загрузить фото",
      uploadError: "Не удалось загрузить фото",
    },
    errors: {
      catName: "Название категории обязательно",
      flowerName: "Название цветка обязательно",
      chooseCategory: "Выберите категорию",
      price: "Цена должна быть больше 0",
      image: "Введите корректный URL изображения",
      desc: "Описание минимум 10 символов",
    },
    seedNames: {
      roses: "Розы", tulips: "Тюльпаны", peony: "Пионы", orchid: "Орхидеи",
    },
  },

  en: {
    nav: {
      home: "Home",
      catalog: "Catalog",
      admin: "Admin",
      menuLabel: "Navigation",
      openMenu: "Open menu",
      closeMenu: "Close menu",
    },
    footer: "© 2026 irose — a floral company. Fresh flowers with care for you.",
    home: {
      badge: "🌸 irose floral company",
      whatsapp: "WhatsApp",
      telegram: "Telegram",
      title: "irose — the language of flowers for your feelings",
      subtitle: "Fresh roses, tulips, peonies and orchids. Explore our catalogue, get to know every flower and pick your bouquet.",
      openCatalog: "Open catalogue",
      forAdmin: "Admin panel",
      whyTitle: "Why people choose us",
      whySub: "Four reasons to trust us with your bouquet",
      popularTitle: "Popular right now",
      popularSub: "Our florists' pick of the week",
      seeAll: "See all flowers →",
      quote: "“Flowers are silent poetry that speaks louder than words”",
      quoteBy: "— the irose florists' motto",
      catsTitle: "Flower categories",
      catsSub: "Categories in total",
      features: [
        { title: "24-hour freshness", text: "We cut flowers in the morning and deliver the same day — no warehouse." },
        { title: "City delivery", text: "Free from 3000 ₽, the courier brings your bouquet in a thermal box." },
        { title: "Champion florists", text: "We will build a bouquet from your description or help you choose one." },
        { title: "Photo before delivery", text: "We show you the bouquet before it leaves — you know exactly what arrives." },
      ],
    },
    catalog: {
      title: "Flower catalogue",
      subtitle: "Filter by category and search by name",
      all: "All flowers",
      search: "Search by name…",
      notFound: "Nothing found 😔 Try another filter.",
    },
    detail: {
      care: "How to care",
      back: "← Back to catalogue",
      notFoundTitle: "Flower not found",
      notFoundText: "Perhaps it was removed from the catalogue.",
      toCatalog: "To catalogue",
      quantity: "Quantity",
      adding: "Adding...",
      addToOrders: "Add to orders",
      orderAdded: "Order added",
      pcs: "pcs",
      orderError: "Could not add the order",
    },
    admin: {
      catsTitle: "➕ Categories",
      catLabel: "Category name",
      catPlaceholder: "For example: Chrysanthemums",
      addCat: "Add category",
      flowersCount: "flowers",
      flowerTitle: "➕ Flowers",
      name: "Flower name",
      namePlaceholder: "Rose “Freedom”",
      category: "Category",
      chooseCategory: "— choose a category —",
      price: "Price (₽)",
      image: "Image URL",
      desc: "Description (min. 10 characters)",
      descPlaceholder: "Tell us about the flower…",
      care: "Care (optional)",
      carePlaceholder: "How to care for the flower",
      addFlower: "Add flower",
      reset: "Reset to seed data",
      toastCat: "Category added and saved ✅",
      toastFlower: "Flower added and saved ✅",
      // --- Dashboard ---
      eyebrow: "Control panel",
      title: "Administrator",
      statCategories: "Categories",
      statProducts: "Products",
      statAvgPrice: "Average price",
      dashboardCats: "Categories",
      products: "Products",
      addProduct: "Add product",
      searchPlaceholder: "Search by name…",
      itemsCount: "products",
      itemsCountOne: "product",
      noCategory: "No category",
      rename: "Rename",
      delete: "Delete",
      renameConfirm: "Enter a new category name:",
      deleteCatConfirm: "Delete category “{name}”?",
      deleteFlowerConfirm: "Delete “{name}”?",
      editFlower: "Edit",
      editModalTitle: "Edit product",
      nameLabel: "Name",
      priceLabel: "Price (₽)",
      careLabel: "Care",
      cancel: "Cancel",
      save: "Save",
      saveError: "Could not save changes",
      close: "Close",
      serverError: "Server error",
      uploading: "Uploading...",
      uploadPhoto: "Upload photo",
      uploadError: "Could not upload photo",
    },
    errors: {
      catName: "Category name is required",
      flowerName: "Flower name is required",
      chooseCategory: "Please choose a category",
      price: "Price must be greater than 0",
      image: "Enter a valid image URL",
      desc: "Description must be at least 10 characters",
    },
    seedNames: {
      roses: "Roses", tulips: "Tulips", peony: "Peonies", orchid: "Orchids",
    },
  },

  es: {
    nav: {
      home: "Inicio",
      catalog: "Catálogo",
      admin: "Administración",
      menuLabel: "Navegación",
      openMenu: "Abrir menú",
      closeMenu: "Cerrar menú",
    },
    footer: "© 2026 irose — empresa floral. Flores frescas con cuidado para ti.",
    home: {
      badge: "🌸 empresa floral irose",
      whatsapp: "WhatsApp",
      telegram: "Telegram",
      title: "irose — el idioma de las flores para tus sentimientos",
      subtitle: "Rosas, tulipanes, peonías y orquídeas frescas. Explora nuestro catálogo, conoce cada flor y elige tu ramo.",
      openCatalog: "Abrir catálogo",
      forAdmin: "Para administrador",
      whyTitle: "Por qué nos eligen",
      whySub: "Cuatro razones para confiarnos tu ramo",
      popularTitle: "Popular ahora",
      popularSub: "La elección de nuestros floristas de esta semana",
      seeAll: "Ver todas las flores →",
      quote: "«Las flores son poesía silenciosa que habla más fuerte que las palabras»",
      quoteBy: "— el lema de los floristas de irose",
      catsTitle: "Categorías de flores",
      catsSub: "Total de categorías",
      features: [
        { title: "Frescura de 24 horas", text: "Cortamos las flores por la mañana y entregamos el mismo día — sin almacén." },
        { title: "Entrega en la ciudad", text: "Gratis desde 3000 ₽, el mensajero lleva tu ramo en caja térmica." },
        { title: "Floristas campeones", text: "Armamos un ramo según tu descripción o te ayudamos a elegir uno." },
        { title: "Foto antes de entregar", text: "Te mostramos el ramo antes del envío — sabes exactamente qué llega." },
      ],
    },
    catalog: {
      title: "Catálogo de flores",
      subtitle: "Filtra por categoría y busca por nombre",
      all: "Todas las flores",
      search: "Buscar por nombre…",
      notFound: "No se encontró nada 😔 Prueba otro filtro.",
    },
    detail: {
      care: "Cómo cuidar",
      back: "← Al catálogo",
      notFoundTitle: "Flor no encontrada",
      notFoundText: "Quizás fue eliminada del catálogo.",
      toCatalog: "Al catálogo",
      quantity: "Cantidad",
      adding: "Añadiendo...",
      addToOrders: "Añadir a pedidos",
      orderAdded: "Pedido añadido",
      pcs: "uds.",
      orderError: "No se pudo añadir el pedido",
    },
    admin: {
      catsTitle: "➕ Categorías",
      catLabel: "Nombre de la categoría",
      catPlaceholder: "Por ejemplo: Crisantemos",
      addCat: "Añadir categoría",
      flowersCount: "flores",
      flowerTitle: "➕ Flores",
      name: "Nombre de la flor",
      namePlaceholder: "Rosa «Freedom»",
      category: "Categoría",
      chooseCategory: "— elige una categoría —",
      price: "Precio (₽)",
      image: "URL de la imagen",
      desc: "Descripción (mín. 10 caracteres)",
      descPlaceholder: "Cuéntanos sobre la flor…",
      care: "Cuidado (opcional)",
      carePlaceholder: "Cómo cuidar la flor",
      addFlower: "Añadir flor",
      reset: "Restablecer datos iniciales",
      toastCat: "Categoría añadida y guardada ✅",
      toastFlower: "Flor añadida y guardada ✅",
      // --- Panel ---
      eyebrow: "Panel de control",
      title: "Administrador",
      statCategories: "Categorías",
      statProducts: "Productos",
      statAvgPrice: "Precio medio",
      dashboardCats: "Categorías",
      products: "Productos",
      addProduct: "Añadir producto",
      searchPlaceholder: "Buscar por nombre…",
      itemsCount: "productos",
      itemsCountOne: "producto",
      noCategory: "Sin categoría",
      rename: "Renombrar",
      delete: "Eliminar",
      renameConfirm: "Introduce el nuevo nombre de la categoría:",
      deleteCatConfirm: "¿Eliminar la categoría «{name}»?",
      deleteFlowerConfirm: "¿Eliminar «{name}»?",
      editFlower: "Editar",
      editModalTitle: "Editar producto",
      nameLabel: "Nombre",
      priceLabel: "Precio (₽)",
      careLabel: "Cuidado",
      cancel: "Cancelar",
      save: "Guardar",
      saveError: "No se pudo guardar los cambios",
      close: "Cerrar",
      serverError: "Error del servidor",
      uploading: "Subiendo...",
      uploadPhoto: "Subir foto",
      uploadError: "No se pudo subir la foto",
    },
    errors: {
      catName: "El nombre de la categoría es obligatorio",
      flowerName: "El nombre de la flor es obligatorio",
      chooseCategory: "Elige una categoría",
      price: "El precio debe ser mayor que 0",
      image: "Introduce una URL de imagen válida",
      desc: "La descripción debe tener al menos 10 caracteres",
    },
    seedNames: {
      roses: "Rosas", tulips: "Tulipanes", peony: "Peonías", orchid: "Orquídeas",
    },
  },
} as const;

export type Dict = (typeof dict)["ru"];

const STORAGE_KEY = "irose-lang";

/* ---------- Контекст ---------- */

interface I18nContextValue {
  lang: LangCode;
  t: Dict;
  setLang: (code: LangCode) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [lang, setLangState] = useState<LangCode>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "en" || saved === "es" || saved === "ru" ? saved : "ru";
  });

  const setLang = useCallback((code: LangCode): void => {
    setLangState(code);
    localStorage.setItem(STORAGE_KEY, code);
    document.documentElement.lang = code;
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <I18nContext.Provider value={{ lang, t: dict[lang] as Dict, setLang }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
export function localizeSeedCategory(id: string, fallback: string, lang: LangCode): string {
  if (lang === "en") {
    return { "cat-roses": "Roses", "cat-tulips": "Tulips", "cat-peony": "Peonies", "cat-orchid": "Orchids" }[id] ?? fallback;
  }
  if (lang === "es") {
    return { "cat-roses": "Rosas", "cat-tulips": "Tulipanes", "cat-peony": "Peonías", "cat-orchid": "Orquídeas" }[id] ?? fallback;
  }
  return { "cat-roses": "Розы", "cat-tulips": "Тюльпаны", "cat-peony": "Пионы", "cat-orchid": "Орхидеи" }[id] ?? fallback;
}

export function localizeSeedFlower(
  id: string,
  seed: { name: string; description: string; care: string },
  lang: LangCode,
): { name: string; description: string; care: string } {
  if (lang === "ru") return seed;
  const names: Record<string, Record<"en" | "es", string>> = {
    "fl-red-rose": { en: "Red rose \u00abGrand Prix\u00bb", es: "Rosa roja \u00abGrand Prix\u00bb" },
    "fl-white-rose": { en: "White rose \u00abAvalanche\u00bb", es: "Rosa blanca \u00abAvalanche\u00bb" },
    "fl-tulip-yellow": { en: "Orange tulip \u00abBloom Tech\u00bb", es: "Tulipán naranja \u00abBloom Tech\u00bb" },
    "fl-tulip-pink": { en: "Pink tulip \u00abMystic van Eijk\u00bb", es: "Tulipán rosa \u00abMystic van Eijk\u00bb" },
    "fl-peony-pink": { en: "Pink peony \u00abSarah Bernhardt\u00bb", es: "Peonía rosa \u00abSarah Bernhardt\u00bb" },
    "fl-orchid-white": { en: "White orchid \u00abPhalaenopsis\u00bb", es: "Orquídea blanca \u00abPhalaenopsis\u00bb" },
  };
  return { ...seed, name: names[id]?.[lang === "es" ? "es" : "en"] ?? seed.name };
}