# Una toma nueva del hombre ("¿Era… gratis?"); lo demás son frases ya grabadas del juego
P={'hombre':1.3,'nooo':1.3,'entre':1.3,'vacap':1.0,'intento':1.0,'celda':1.0,'robot':1.0,'moneda':1.0,'favorita':1.0,'gratis':1.24,'adelante':1.0}
ROL={'nooo':'hombre','entre':'mujer','vacap':'rigo','intento':'rigo','celda':'rigo','robot':'rigo','moneda':'rigo','favorita':'rigo','gratis':'pipo','adelante':'rigo'}
F={
 'nooo':('nooo',0,9,[('¡NOOOOO!',0)]),
 'vaca':('vacap',0,9,[('Una VACA',0),('sin PASAPORTE.',.78),('Lo que me',2.08),('FALTABA.',2.58)]),
 'buen':('intento',0,1.3,[('BUEN INTENTO.',0)]),
 'pesimo':('intento',1.55,9,[('PÉSIMO',1.66),('PASAPORTE.',2.26)]),
 'celda':('celda',0,9,[('¿ESCAPAR?',0),('Te GUARDÉ',1.16),('una CELDA',1.58),('con VISTA.',1.95)]),
 'marca':('robot',0,2.75,[('Marca la',0),('CASILLA:',.46),('no soy un',1.38),('ROBOT.',2.06)]),
 'fallaste':('robot',3.25,9,[('FALLASTE.',3.4)]),
 'moneda':('moneda',0,9,[('FIN',0),('del JUEGO.',.3),('INSERTA',1.18),('otra MONEDA.',1.5)]),
 'gratis':('gratis',0,9,[('¡ESCRIBAN',0),('a qué VIENEN!',.4),('¡Es GRATIS',1.42),('y yo me',2.1),('ABURRO!',2.4)]),
 'entre':('entre',0,9,[('¡MAMÁ,',0),('ya ENTRÉ!',.45)]),
 'era':('hombre',.9,1.7,[('¿ERA…',1.01)]),
 'gratisp':('hombre',1.9,3.0,[('GRATIS?',2.02)]),
 'favorita':('favorita',0,9,[('GRATIS',0),('es mi PALABRA',.44),('FAVORITA.',1.04),('¡ADELANTE!',2.04)]),
 'mundo':('adelante',0,9,[('NIVEL',0),('COMPLETADO.',.34),('SIGUIENTE',1.4),('MUNDO.',1.94)]),
}
