// El panel de regalos del juego muestra los regalos de verdad de TikTok: el mismo dibujo y el mismo precio que la gente ve en su bandeja.
// "muestra" en config.json son los números de TikTok de los regalos más conocidos de cada premio. Si uno no está en la bandeja de tu país, se busca otro que cueste parecido.
const dibujo = g => [g.image, g.icon].flatMap(i => i?.url_list || i?.urlList || []).find(u => /^https:/.test(u)) || '';

export function muestras(lista, regalos) {
  const L = (Array.isArray(lista) ? lista : []).map(g => ({ id: Number(g.id), monedas: Number(g.diamond_count ?? g.diamondCount) || 0, imagen: dibujo(g), bandeja: !!g.is_displayed_on_panel })).filter(g => g.monedas && g.imagen);
  const hay = L.some(g => g.bandeja), orden = [...regalos].sort((a, b) => a.desdeMonedas - b.desdeMonedas), salida = [];
  orden.forEach((r, i) => {
    const hasta = orden[i + 1]?.desdeMonedas ?? Infinity, sirven = L.filter(g => g.monedas >= r.desdeMonedas && g.monedas < hasta), a = sirven.filter(g => g.bandeja);
    const conocidos = l => (r.muestra || []).map(id => l.find(g => g.id === id)).find(Boolean), barato = l => [...l].sort((x, y) => x.monedas - y.monedas)[0];
    const g = conocidos(a) || (hay && barato(a)) || conocidos(sirven); if (g) salida.push({ desde: r.desdeMonedas, monedas: g.monedas, imagen: g.imagen });
  });
  return salida;
}
