// A3 · Archivos de prueba con la forma de Álvarez Barba (5 marcas, ~20 por marca, 10-dic-2026): nombres como los de la cuenta,
// sin enlaces reales (las imágenes se sirven en la prueba). P = portada de un video.
const F = [
  [431, 'foto', 'BMW', 'iX3 · perfil lateral (fondo oscuro)'], [432, 'foto', 'BMW', 'iX3 · lateral en una colina con flores'], [433, 'foto', 'BMW', 'iX3 · Ocean Wave Blue, frente 3/4 (estudio)'],
  [434, 'foto', 'BMW', 'iX3 · interior con asientos'], [435, 'foto', 'BMW', 'iX3 · Panoramic Vision en el tablero'], [436, 'foto', 'BMW', 'iX3 · Ocean Wave Blue, trasera 3/4 (estudio)'],
  [437, 'foto', 'BMW', 'iX3 · frente 3/4 en carretera de montaña'], [439, 'foto', 'BMW', 'iX3 · color Mineral White (estudio)'], [441, 'foto', 'BMW', 'iX3 · trasera de noche con luces'],
  [461, 'foto', 'BMW', 'BMW Nuevo X5 · asiento delantero en cuero'], [465, 'foto', 'BMW', 'BMW 330e · cargando junto al mar'], [467, 'foto', 'BMW', 'BMW X3 azul · perfil'],
  [472, 'foto', 'BMW', 'BMW X3 · frente entre montañas'], [480, 'foto', 'BMW', 'BMW X3 · tablero y pantalla curva'], [481, 'foto', 'BMW', 'BMW Nuevo X5 · 3/4 en carretera de montaña'],
  [536, 'video', 'BMW', 'Video · BMW Nuevo X5: techo panorámico (vertical)'], [537, 'foto', 'BMW', 'Portada · Video · BMW Nuevo X5: techo panorámico (vertical)', 'P'],
  [538, 'video', 'BMW', 'Video · BMW X3: cabina de noche con luz ambiental'], [540, 'video', 'BMW', 'Video · BMW X3: asientos traseros'],
  [448, 'foto', 'MINI', 'MINI Countryman rojo · frente (estudio)'], [450, 'foto', 'MINI', 'MINI Countryman rojo · 3/4 desde arriba (estudio)'], [462, 'foto', 'MINI', 'MINI Cooper eléctrico · perfil'],
  [464, 'foto', 'MINI', 'MINI Countryman · lodo en el desierto'], [470, 'foto', 'MINI', 'MINI Cooper negro · frente y rin (showroom)'], [473, 'foto', 'MINI', 'MINI Countryman eléctrico · perfil'],
  [477, 'foto', 'MINI', 'MINI Cooper verde · calle'], [483, 'foto', 'MINI', 'MINI Aceman eléctrico · perfil'], [521, 'foto', 'MINI', 'MINI Aceman verde · 3/4 frente (estacionado)'],
  [532, 'video', 'MINI', 'Video · MINI Aceman: asientos (interior)'], [534, 'video', 'MINI', 'Video · MINI Cooper eléctrico: rin y costado'],
  [446, 'foto', 'BMW Motorrad', 'BMW R 1300 GS · frente 3/4 junto a un puerto'], [447, 'foto', 'BMW Motorrad', 'BMW R 1250 GS Adventure blanca · bosque'], [459, 'foto', 'BMW Motorrad', 'BMW S 1000 RR · en pista'],
  [463, 'foto', 'BMW Motorrad', 'BMW F 900 R · perfil'], [468, 'foto', 'BMW Motorrad', 'BMW CE 04 · scooter eléctrico'], [469, 'foto', 'BMW Motorrad', 'BMW R 1300 GS Adventure · cañón del desierto'],
  [528, 'foto', 'BMW Motorrad', 'BMW R 1300 GS · altiplano con nevados'], [542, 'video', 'BMW Motorrad', 'Video · BMW S 1000 RR estacionada (vertical)'],
  [445, 'foto', 'DIOR', 'Miss Dior EDP · frasco, fondo claro'], [449, 'foto', 'DIOR', 'DIOR Sauvage EDP · frasco con gotas'], [453, 'foto', 'DIOR', 'DIOR Sauvage EDP · frasco, luz azul (estudio)'],
  [507, 'foto', 'DIOR', "J'adore EDP y leche corporal · fondo oscuro"], [515, 'foto', 'DIOR', 'Miss Dior Blooming Bouquet · frasco con lazo'], [526, 'foto', 'DIOR', 'Portada · Reel Miss Dior', 'P'],
  [546, 'video', 'DIOR', 'Video · ambiente de perfume, fondo rojo (frasco sin marca)'],
  [451, 'foto', 'Marketplace', 'Rin BMW M negro · primer plano'], [454, 'foto', 'Marketplace', 'Rin BMW M original con llanta · rueda entera'], [460, 'foto', 'Marketplace', 'BMW Care · brillo para neumáticos'],
  [471, 'foto', 'Marketplace', 'Rin BMW original de aleación'], [479, 'foto', 'Marketplace', 'Juego de moquetas delanteras BMW (caucho)'], [550, 'video', 'Marketplace', 'Video · rin BMW clásico (E30) en primer plano'],
  [600, 'foto', null, 'Foto sin marca del showroom'], [601, 'foto', null, 'Evento de fin de año'],
];
export const MARCAS = ['BMW', 'MINI', 'BMW Motorrad', 'DIOR', 'Marketplace'];
const COL = { BMW: ['#1C69D4', '#FFFFFF'], MINI: ['#0A0908', '#FFFFFF'], 'BMW Motorrad': ['#E2001A', '#FFFFFF'], DIOR: ['#8A6D3B', '#FFFFFF'], Marketplace: ['#3EA398', '#0A0908'] };
export const marcas = () => MARCAS.map((m) => ({ marca: m, inicial: m.slice(0, 1), colores: { paleta: [COL[m][0], '#FFFFFF', '#0A0908'], acento: COL[m][0], sobre_acento: COL[m][1], fondo: '#FFFFFF', avatar: COL[m][0], sobre_avatar: COL[m][1] }, logo: null }));
export const IMG = 'https://ejemplo.test/';
export function archivos() {
  return F.map(([id, tipo, marca, titulo, p]) => ({ id, tipo, marca, titulo, nombre: titulo, carpeta_id: null, en_uso: id === 431 ? 1 : 0, origen: 'cw', url: tipo === 'video' ? null : `${IMG}f${id}.jpg`, ...(p ? { etiquetas: ['portada'] } : {}) }));
}
