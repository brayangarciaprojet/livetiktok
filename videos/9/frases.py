# Tomas de ElevenLabs de este video (una sola toma por voz) y dónde está cada frase, en segundos
P={'pipo':1.24,'rigo':1.0,'hombre':1.3,'mujer':1.0}; ROL={'mujer':'gps'} # aquí la mujer es la voz del GPS
# nombre: toma, desde, hasta (s), palabras [(texto, inicio)]
F={
 'sonrie':('pipo',0.0,1.8,[('¡SONRÍE!',.18),('¡Estás',.74),('EN VIVO!',1.09)]),
 'toca':('pipo',2.05,3.5,[('¡Te toca,',2.14),('TE TOCA!',2.67)]),
 'tupas':('pipo',4.05,6.1,[('Tu',4.12),('pasaporte…',4.22),('¡RÁPIDO!',5.26)]),
 'pasaste':('pipo',6.85,7.85,[('¡PASASTE!',6.99)]),
 'tuque':('pipo',8.52,9.75,[('¿Y TÚ',8.63),('qué le dirías?',8.85)]),
 'dilo':('pipo',10.4,11.5,[('¡Dilo en',10.55),('EL LIVE!',10.84)]),
 'aque':('rigo',.08,2.25,[('¿Y TÚ…',.18),('a qué vienes?',1.12)]),
 'avienes':('rigo',1.05,2.25,[('¿A QUÉ',1.12),('VIENES?',1.49)]),
 'rech':('rigo',2.65,3.88,[('¡RECHAZADO!',2.79)]),
 'sig':('rigo',3.88,4.95,[('¡SIGUIENTE!',3.95)]),
 'galleta':('rigo',5.8,8.2,[('Esto…',6.0),('es una',6.93),('GALLETA.',7.36)]),
 'mmm':('rigo',8.95,9.8,[('Mmm…',9.1)]),
 'pasa':('rigo',9.95,10.85,[('PASA.',10.08)]),
 'vigilo':('rigo',11.35,13.12,[('Te estoy',11.45),('VIGILANDO.',12.0)]),
 'cien':('mujer',.12,2.7,[('En cien metros…',.21),('te van a',1.55),('RECHAZAR.',1.97)]),
 'recal':('mujer',3.55,4.7,[('Recalculando.',3.7)]),
 'llegado':('mujer',5.28,6.82,[('Has llegado.',5.42),('Suerte.',6.2)]),
 'robar':('hombre',.02,3.62,[('Vengo a…',.1),('este…',1.68),('¡A ROBAR!',2.84)]),
 'aaah':('hombre',3.85,5.35,[('¡AAAAAH!',3.95)]),
}
