# Tomas de ElevenLabs de este video (una sola toma por voz) y dónde está cada frase, en segundos
# «dormido» es la misma toma del hombre, menos aguda: así Pedro no suena igual que Andrés
P={'pipo':1.24,'rigo':1.0,'hombre':1.3,'mujer':1.3,'dormido':1.1}; ROL={}; ARCHIVO={'dormido':'hombre'}
# nombre: toma, desde, hasta (s), palabras [(texto, inicio)]
F={
 'rivales':('pipo',0.0,3.15,[('¡Dos',.13),('rivales…',.38),('y un',1.42),('solo',1.6),('primer',1.88),('puesto!',2.29)]),
 'rosa':('pipo',3.3,5.85,[('¡Andrés',3.45),('manda',3.83),('una',4.13),('rosa',4.31),('y sube',4.62),('un puesto!',5.05)]),
 'tres':('pipo',6.0,7.68,[('¡Lucía',6.18),('manda',6.61),('tres…',6.99)]),
 'atras':('pipo',7.72,9.3,[('y lo',7.91),('deja',8.15),('atrás!',8.48)]),
 'cohete':('pipo',9.45,11.38,[('¡Andrés',9.71),('saca el',10.08),('cohete!',10.42)]),
 'tambien':('pipo',11.5,13.12,[('¡Y',11.71),('Lucía',11.78),('también!',12.17)]),
 'parejos':('pipo',13.25,14.5,[('¡Van',13.43),('parejos!',13.6)]),
 'ganador':('pipo',14.55,16.2,[('¡Y el',14.69),('ganador',14.86),('es…!',15.35)]),
 'meteorito':('pipo',16.45,19.1,[('¿Eso',16.63),('es…',17.0),('un',17.87),('meteorito?',18.02)]),
 'gano':('pipo',19.85,21.8,[('¡Ganó',20.03),('el que',20.32),('estaba',20.49),('dormido!',20.79)]),
 'cualquiera':('pipo',22.05,24.15,[('¡Aquí',22.25),('cualquiera',22.52),('llega',23.11),('primero!',23.4)]),
 'entra':('pipo',24.45,26.35,[('¡Entra',24.67),('y pelea',25.1),('tu',25.67),('puesto!',25.85)]),
 'solo':('rigo',0.0,1.75,[('Solo',.13),('pasa',.45),('el',.82),('primero.',.97)]),
 'bueno':('rigo',1.95,4.05,[('Esto',2.1),('se',2.5),('pone',2.78),('bueno.',3.14)]),
 'siguiente':('rigo',4.3,5.6,[('¡SIGUIENTE!',4.51)]),
 'pasa':('rigo',6.25,8.594,[('Bueno…',6.5),('pasa.',7.9)]),
 'voy':('hombre',0.0,1.1,[('¡Yo',.05),('voy',.21),('primero!',.38)]),
 'guerra':('hombre',1.2,2.65,[('¡Esto',1.35),('es',1.69),('guerra!',1.86)]),
 'toca':('dormido',2.9,4.5,[('¿Ya me',3.09),('toca?',3.46)]),
 'bano':('dormido',4.68,6.609,[('Yo',4.9),('solo',5.04),('quería',5.31),('ir al',5.65),('baño.',5.98)]),
 'suenes':('mujer',0.0,1.86,[('¡Ni',.2),('lo',.41),('sueñes!',.64)]),
 'chau':('mujer',1.92,3.28,[('¡Chau,',2.3),('perdedor!',2.66)]),
}
