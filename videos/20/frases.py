# "pipo" es la toma compartida con el video 18; lo demás son frases ya grabadas del juego
G=['ruido','barriga','plato']; P={'pipo':1.24,**{k:1.0 for k in G}}; ROL={k:'rigo' for k in G}
F={
 'despierta':('pipo',15.9,19.05,[('Si haces RUIDO…',15.99),('se DESPIERTA.',17.29)]),
 'imposible':('pipo',19.2,21.75,[('¿Qué COMIDA',19.3),('es IMPOSIBLE?',19.9)]),
 'ruido':('ruido',0,9,[('¿Qué fue',0),('ese RUIDO?',.28),('¡Que NADIE',.95),('se MUEVA!',2.18)]),
 'barriga':('barriga',0,9,[('Tu BARRIGA',0),('habló más FUERTE',.68),('que TÚ.',1.6),('PASA.',2.8)]),
 'plato':('plato',0,9,[('Pasa,',0),('pero tráeme',.64),('un PLATO',1.22),('a MÍ también.',1.64)]),
}
