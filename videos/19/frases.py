# "pipo" es la toma compartida con el video 18; "pipo5" es la del video 5; lo demás son frases ya grabadas del juego
G=['pagaste','dieta','colesterol','gasta','respira','furia']; P={'pipo':1.24,'pipo5':1.24,'logre':1.3,**{k:1.0 for k in G}}; ROL={'pipo5':'pipo','logre':'mujer',**{k:'rigo' for k in G}}
F={
 'propositos':('pipo',8.3,13.1,[('¡PROPÓSITOS',8.39),('de AÑO NUEVO!',8.98),('Día UNO…',10.2),('contra',11.2),('DÍA TRES.',11.77)]),
 'cuanto':('pipo',13.5,15.65,[('¿Cuánto te duró',13.58),('EL TUYO?',14.28)]),
 'minutitos':('pipo5',0.1,2.3,[('Cinco',.3),('MINUTITOS',.72),('más…',1.4)]),
 'pagaste':('pagaste',0,9,[('Pagaste EL AÑO',0),('y fuiste',.78),('UN DÍA.',1.3)]),
 'dieta':('dieta',0,9,[('La DIETA',0),('empieza HOY.',.46),('De nada.',1.78)]),
 'colesterol':('colesterol',0,9,[('Pasa,',0),('que el COLESTEROL',.34),('no se sube SOLO.',1.52)]),
 'logre':('logre',0,9,[('¡SÍÍÍ!',0),('¡Lo LOGRÉ!',.68)]),
 'gasta':('gasta',0,9,[('Gasta con',0),('CUIDADO.',.64),('Mentira:',1.62),('¡gasta TODO!',2.72)]),
 'respira':('respira',0,9,[('RESPIRA.',0),('Cuenta',.98),('hasta DIEZ.',1.32),('Ahora PASA.',2.64)]),
 'furia':('furia',0,9,[('¡Se ACABÓ',0),('mi PACIENCIA!',.68),('¡Hoy NO PASA',1.82),('NADIE!',2.34)]),
}
