# Tomas de ElevenLabs de este video (una sola toma por voz) y dónde está cada frase, en segundos
# «abuela» sale de la misma toma de la mujer, un poco más grave
P={'pipo':1.24,'rigo':1.0,'hombre':1.3,'mujer':1.3,'abuela':0.95}; ROL={}; ARCHIVO={'abuela':'mujer'}
# nombre: toma, desde, hasta (s), palabras [(texto, inicio)]
F={
 'leon':('pipo',0.5,2.4,[('¡Mateo',.58),('mandó',1.02),('un león!',1.39)]),
 'ahora':('pipo',2.48,3.95,[('¡Ahora',2.69),('manda él!',3.01)]),
 'cinco':('pipo',4.0,5.6,[('¡Cinco',4.05),('minutos!',4.41)]),
 'pizza':('pipo',6.0,7.75,[('¡Lluvia',6.2),('de pizza!',6.51)]),
 'pasen':('pipo',7.9,9.36,[('¡Que pasen',7.98),('todos!',8.53)]),
 'bailar':('pipo',9.4,11.3,[('¡Y a',9.8),('bailar,',10.05),('jefe!',10.53)]),
 'tres':('pipo',12.02,12.85,[('¡Tres…',12.1)]),
 'dos':('pipo',13.1,14.1,[('dos…',13.15)]),
 'uno':('pipo',14.5,15.3,[('uno!',14.55)]),
 'otro':('pipo',15.62,16.9,[('¿Otro',15.71),('león?',16.01)]),
 'manda':('pipo',17.55,19.0,[('¡Manda',17.6),('tu león…',17.9)]),
 'tu':('pipo',19.15,20.4,[('y manda',19.21),('tú!',19.8)]),
 'entra':('pipo',20.7,22.0,[('¡Entra',20.75),('al live!',21.0)]),
 'rech1':('rigo',0.0,1.02,[('¡RECHAZADO!',.05)]),
 'rech2':('rigo',1.05,2.3,[('¡RECHAZADO!',1.1)]),
 'yo':('rigo',2.42,3.95,[('¡Aquí',2.6),('mando',2.96),('yo!',3.44)]),
 'que':('rigo',4.95,6.7,[('¿Qué…',5.03),('fue eso?',5.69)]),
 'chaqueta':('rigo',7.65,9.32,[('¡Mi',7.76),('chaqueta',7.95),('nueva!',8.52)]),
 'acabo':('rigo',9.4,11.62,[('Se',10.5),('acabó.',10.9)]),
 'vuelvo':('rigo',11.8,13.4,[('Vuelvo',11.91),('a mandar',12.29),('yo.',12.76)]),
 'abuela':('rigo',14.65,16.6,[('¿A…',14.78),('abuela?',15.62)]),
 'favor':('hombre',0.0,1.65,[('¡Por favor,',.05),('jefe!',.76)]),
 'mando':('hombre',2.2,3.6,[('Ahora',2.3),('mando',2.58),('yo.',3.1)]),
 'gracias':('hombre',4.25,6.109,[('¡Gracias,',4.6),('jefecito!',5.34)]),
 'gracias2':('mujer',0.1,2.35,[('¡Gracias,',.86),('jefecito!',1.48)]),
 'rigoberto':('abuela',3.08,4.0,[('¡RIGOBERTO!',3.11)]),
 'tratas':('abuela',4.05,5.7,[('¿Así',4.15),('tratas',4.43),('a la',4.85),('gente?',5.03)]),
 'cuarto':('abuela',6.3,7.16,[('¡A tu',6.39),('cuarto!',6.62)]),
}
