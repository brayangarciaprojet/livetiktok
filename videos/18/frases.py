# "pipo" es la única toma nueva (sirve a los videos 18 a 21); lo demás son frases ya grabadas del juego
G=['carino','deudas','gym','perro','antojo','siesta','segunda']; P={'pipo':1.24,'extranar':1.3,**{k:1.0 for k in G}}; ROL={'extranar':'hombre',**{k:'rigo' for k in G}}
F={
 'noentran':('pipo',.2,3.9,[('¿Qué cosas',.26),('NO entran…',.93),('al 2027?',1.87)]),
 'ytu':('pipo',4.2,7.75,[('¿Y TÚ',4.25),('qué dejas…',5.11),('en el 2026?',6.22)]),
 'extranar':('extranar',0,9,[('¡Me vas a',0),('EXTRAÑAR!',.46)]),
 'carino':('carino',0,9,[('¡RECHAZADO',0),('con mucho',.84),('CARIÑO!',1.82)]),
 'deudas':('deudas',0,9,[('DEUDAS',0),('ya tengo,',.5),('MUCHAS GRACIAS.',1.24)]),
 'gym':('gym',0,9,[('Muy interesante.',0),('NO me interesa.',1.6)]),
 'perro':('perro',0,9,[('El PERRO',0),('SÍ pasa.',.56),('TÚ NO.',1.52)]),
 'antojo':('antojo',0,9,[('Ese ANTOJO',0),('es SAGRADO.',.8),('Adelante.',2.38)]),
 'siesta':('siesta',0,9,[('SIESTA',0),('aprobada.',.52),('Te tengo',1.8),('ENVIDIA.',2.66)]),
 'segunda':('segunda',0,9,[('SEGUNDA',0),('oportunidad',.48),('CONCEDIDA.',1.04),('No la GASTES.',2.22)]),
}
