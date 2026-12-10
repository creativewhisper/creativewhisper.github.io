// B1 · 9-dic-2026 · Datos de prueba del color y el logo por marca (tema-marca.spec.mjs y las capturas de B1).
// Una cuenta con cinco marcas como Álvarez Barba, con las paletas que guarda config.marcas[].colores (las de la maqueta S1).
// Los logos son de prueba (un círculo con un color): no se baja ni se muestra ningún logo real.
import { posts as postsBase, IMG } from './recorrido-datos.mjs';

export const MARCAS = ['BMW', 'MINI', 'BMW Motorrad', 'DIOR', 'Marketplace'];
const COLORES = {
  BMW: { inicial: 'B', colores: { paleta: ['#0B0D10', '#3A3F47', '#8A9099', '#C9CDD2', '#1C69D4'], acento: '#1C69D4', sobre_acento: '#FFFFFF', fondo: '#E9EEF5', avatar: '#0B0D10', sobre_avatar: '#FFFFFF' } },
  MINI: { inicial: 'M', colores: { paleta: ['#D7263D', '#7FD1B9', '#F2C230', '#2E6FDB', '#111111'], acento: '#D7263D', sobre_acento: '#FFFFFF', fondo: '#E8F7F1', avatar: '#D7263D', sobre_avatar: '#FFFFFF' } },
  'BMW Motorrad': { inicial: 'M', colores: { paleta: ['#111214', '#16588E', '#81C4FF', '#E7222E', '#FFFFFF'], acento: '#E7222E', sobre_acento: '#FFFFFF', fondo: '#E7EEF6', avatar: '#16588E', sobre_avatar: '#FFFFFF' } },
  DIOR: { inicial: 'D', colores: { paleta: ['#C8892B', '#B8975A', '#E8C4C0', '#F3E9DC', '#1A1414'], acento: '#B8975A', sobre_acento: '#1A1414', fondo: '#F8EDE6', avatar: '#1A1414', sobre_avatar: '#F3E9DC' } },
  Marketplace: { inicial: 'R', colores: { paleta: ['#2B2F36', '#F5A300', '#8A9099', '#CDBFA6', '#0A0908'], acento: '#F5A300', sobre_acento: '#0A0908', fondo: '#F1EFEA', avatar: '#2B2F36', sobre_avatar: '#FFFFFF' } },
};
// logos: { BMW: 'contener' | 'cubrir', … } pone un logo de prueba a esas marcas.
export const tema = ({ activo = true, logos = {} } = {}) => (activo ? {
  activo: true,
  marcas: MARCAS.map((m) => ({ marca: m, ...COLORES[m], logo: logos[m] ? { url: `${IMG}logo-prueba-${encodeURIComponent(m)}.png`, fuente: logos[m] === 'cubrir' ? 'instagram' : 'archivos', ajuste: logos[m] } : null })),
  todas: { logo: null },
} : { activo: false });

// Las piezas de prueba, repartidas entre las marcas (las dos primeras de BMW, una de MINI, una de DIOR…).
export const posts = () => postsBase().map((p, i) => ({ ...p, marca: ['BMW', 'BMW', 'MINI', 'DIOR', 'BMW Motorrad', null, 'BMW'][i] ?? null }));

export const inicioAB = (base) => ({ ...base, cuenta: { ...base.cuenta, nombre: 'Álvarez Barba', slug: 'alvarez-barba', trato: 'usted' } });

// Lo que se le pasa a montar(page, { cambios }) para una cuenta con varias marcas y el tema (o sin él).
export const cambios = (o = {}) => ({
  cuenta: { inicio: (b, base) => inicioAB(base) },
  panel: { marcas: { marcas: MARCAS, uso: [], yo: 'u:7', tema: tema(o) }, posts: (b, base) => (base ? { ...base, posts: posts(), marcas: MARCAS } : base) },
});

// Un logo de prueba: un círculo y una barra, sin letras ni formas de ninguna marca real.
export const logoPrueba = (url) => {
  const n = decodeURIComponent(url.split('logo-prueba-').pop().replace(/\.png.*/, ''));
  const tono = [...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 11);
  return { contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" fill="#fff"/><circle cx="100" cy="86" r="52" fill="hsl(${tono} 60% 42%)"/><rect x="52" y="150" width="96" height="14" rx="7" fill="#0A0908"/></svg>` };
};
