export const CATEGORIES = ['Электроника', 'Дом', 'Кухня', 'Аксессуары', 'Инструменты', 'Красота'] as const;

export type Category = (typeof CATEGORIES)[number];
