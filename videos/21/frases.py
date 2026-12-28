# "pipo" es la toma compartida con el video 18; "hombre", "mujer" y "pipo12" son las del capítulo 1 (video 12); lo demás son frases ya grabadas del juego
G=['casi','conpina','detalles']; P={'pipo':1.24,'pipo12':1.24,'hombre':1.3,'mujer':1.3,'tiktok':1.3,**{k:1.0 for k in G}}; ROL={'pipo12':'nene','tiktok':'esposa',**{k:'rigo' for k in G}}
F={
 'hijo':('hombre',0.0,2.75,[('¿POR QUÉ',0.02),('MI HIJO…',.8)]),
 'pina':('hombre',2.75,5.0,[('es una',2.92),('¿PIÑA?',3.85)]),
 'adn':('pipo',22.15,24.75,[('¡Llegó',22.2),('la prueba',22.48),('de ADN!',23.04)]),
 'quien':('pipo',25.05,28.08,[('¿Con quién',25.14),('se queda?',25.53),('¿PLÁTANO…',26.36),('o PIZZA?',27.3)]),
 'noes':('mujer',.1,2.3,[('¡NO es',.3),('lo que',.7),('PARECE!',1.1)]),
 'casi':('casi',0,9,[('CASI',0),('me convences.',.4),('CASI.',1.9)]),
 'conpina':('conpina',0,9,[('Dijiste',0),('CON PIÑA.',.64),('Lo escuché',1.74),('CLARITO.',2.36)]),
 'papa':('pipo12',1.75,3.25,[('¿PAPÁ?',1.8)]),
 'tiktok':('tiktok',0,9,[('¡Esto lo SABRÁ',0),('todo TIKTOK!',.68)]),
 'detalles':('detalles',0,9,[('Pasa,',0),('y me cuentas TODO',.6),('con DETALLES.',1.98)]),
}
