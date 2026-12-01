/**
 * Las tipografías decorativas del panel admin y del login (Geist Pixel y
 * Changa One) ya NO se cargan en la tienda: se piden recién cuando entrás a
 * esas pantallas. Así la tienda descarga solo 2 fuentes propias.
 */
let loaded = false;

export const loadLegacyFonts = () => {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Changa+One:ital@0;1&family=Geist+Pixel&display=swap';
  document.head.appendChild(link);
};
