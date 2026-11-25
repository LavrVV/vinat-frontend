export interface Characteristic {
  name: string;
  value: string;
  unit?: string;
}

export interface Mark {
  slug: string;
  name: string;
  description: string;
  /** Цена в рублях за тонну (число, без единиц) */
  price: number;
  priceCurrency: string;
  priceUnit: string;
  characteristics: Characteristic[];
  /** Путь к паспорту качества относительно public/ (опционально) */
  pdf?: string;
}

export interface ProductSection {
  title: string;
  text: string;
}

export interface Product {
  slug: string;
  name: string;
  /** Короткое описание для карточки на главной */
  shortDescription: string;
  /** Вводный абзац на странице продукта */
  description: string;
  /** Блоки «область применения», «хранение» и т.п. */
  sections: ProductSection[];
  marks: Mark[];
  /** Отображать на главной и в меню? true по умолчанию */
  visible?: boolean;
}

export interface DocumentItem {
  slug: string;
  /** Заголовок блока документа */
  title: string;
  /** Небольшое описание документа */
  description: string;
  /** Путь к PDF относительно public/ (опционально) */
  pdf?: string;
}

export interface Partner {
  name: string;
  note: string;
  /** Путь к логотипу относительно public/ (опционально) */
  logo?: string;
  /** Путь к логотипу для тёмной темы относительно public/ (опционально) */
  logoDark?: string;
}

export interface Contacts {
  phone: string;
  phoneHref: string;
  email: string;
  address: string;
  hours: string;
}

export interface SiteConfig {
  company: {
    name: string;
    tagline: string;
    description: string;
  };
  contacts: Contacts;
  partners: Partner[];
}
