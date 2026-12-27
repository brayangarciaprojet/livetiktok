# Tomas de ElevenLabs de este video (una sola toma por voz) y dónde está cada frase, en segundos
P={'pipo':1.24,'rigo':1.0,'hombre':1.3,'mujer':1.3}; ROL={}
# nombre: toma, desde, hasta (s), palabras [(texto, inicio)]
F={
 'pasa':('pipo',.06,2.05,[('¿PASA…',.15),('o',1.08),('NO PASA?',1.2)]),
 'ultima':('pipo',2.6,4.9,[('La última…',2.7),('¡NADIE',3.82),('la acierta!',4.13)]),
 'caso1':('pipo',5.18,6.25,[('¡CASO UNO!',5.39)]),
 'caso2':('pipo',6.38,7.6,[('¡CASO DOS!',6.45)]),
 'caso3':('pipo',7.96,9.25,[('CASO TRES…',8.12)]),
 'motivo':('pipo',9.44,10.8,[('¿Motivo de',9.51),('su visita?',9.97)]),
 'dicen':('pipo',11.38,12.9,[('Eso dicen',11.51),('TODOS.',12.09)]),
 'nopasa':('pipo',13.12,14.75,[('¡NO PASA!',13.27)]),
 'cuantas':('pipo',15.28,16.6,[('¿Cuántas',15.34),('acertaste?',15.57)]),
 'ven':('pipo',17.05,18.95,[('¡Ven',17.23),('al live',17.33),('y decide',17.88),('TÚ!',18.59)]),
 'que':('rigo',0.02,1.45,[('¿Y usted',.06),('qué quiere?',.62)]),
 'porfin':('rigo',2.15,5.25,[('Por fin…',2.29),('alguien',3.52),('SINCERO.',4.18)]),
 'pasea':('rigo',5.92,6.95,[('PASA…',5.99)]),
 'carcel':('rigo',7.2,8.5,[('¡a la',7.24),('CÁRCEL!',7.55)]),
 'llama':('rigo',9.2,10.6,[('¿Y cómo',9.27),('se llama?',9.81)]),
 'ri':('rigo',11.08,13.05,[('¿Ri…',11.42),('RIGOBERTO?',12.08)]),
 'soyyo':('rigo',13.86,15.62,[('Pipo,',13.91),('soy yo.',14.52)]),
 'abre':('rigo',15.74,16.75,[('ABRE.',15.84)]),
 'quesoy':('rigo',17.42,18.75,[('¡Que',17.5),('SOY YO!',17.61)]),
 'pipooo':('rigo',18.92,20.9,[('¡PIPOOOO!',19.03)]),
 'banco':('hombre',0,1.6,[('¡Vengo a',.07),('ROBAR',.45),('el banco!',.75)]),
 'paso':('hombre',2.15,3.6,[('¿Paso?',2.28),('¡Gracias!',2.68)]),
 'novio':('mujer',.18,2.35,[('Vengo a ver',.23),('a mi novio',.68),('de internet.',1.23)]),
 'rigob':('mujer',2.82,5.4,[('Se llama…',2.95),('RIGOBERTO.',4.28)]),
}
