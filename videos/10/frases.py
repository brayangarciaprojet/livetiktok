# Tomas de ElevenLabs de este video (una sola toma por voz) y dónde está cada frase, en segundos
P={'pipo':1.24,'rigo':1.0,'hombre':1.06,'mujer':1.3}; ROL={'hombre':'fantasma'} # aquí el hombre es el fantasma, con eco
# nombre: toma, desde, hasta (s), palabras [(texto, inicio)]
F={
 'tres':('pipo',.1,3.5,[('A las TRES',.23),('de la mañana…',.83),('nunca viene',1.95),('NADIE.',2.96)]),
 'quien':('pipo',4.6,6.35,[('¿Quién…',4.74),('anda ahí?',5.78)]),
 'manejando':('pipo',7.08,9.4,[('No hay nadie…',7.21),('MANEJANDO.',8.52)]),
 'aaap':('pipo',10.15,11.0,[('¡AAAAH!',10.27)]),
 'fantasma':('pipo',11.25,13.2,[('Jefe…',11.4),('¡un FANTASMA!',12.04)]),
 'entra':('pipo',14.18,17.0,[('Entra',14.3),('al live…',14.57),('si te ATREVES.',15.95)]),
 'aaar':('rigo',.05,1.0,[('¡AAAAAH!',.1)]),
 'leche':('rigo',1.15,3.5,[('¡Solo vine',1.3),('por',2.06),('mi LECHE!',2.32)]),
 'pasaporte':('rigo',4.1,5.0,[('¿Pasaporte?',4.24)]),
 'vencio':('rigo',5.45,8.95,[('Venció…',5.6),('en mil',6.95),('ochocientos',7.43),('VEINTE.',8.27)]),
 'rech':('rigo',9.15,10.4,[('¡RECHAZADO!',9.3)]),
 'estabien':('rigo',11.36,12.4,[('Está bien…',11.5)]),
 'pasa':('rigo',12.54,13.25,[('PASA.',12.66)]),
 'vengo':('hombre',0.0,4.75,[('Veeengoooo…',.1),('del más',2.5),('ALLÁÁÁ…',3.5)]),
 'solo':('hombre',5.32,8.6,[('Yo solo',5.45),('quería…',5.97),('BAILAR.',7.5)]),
 'cancion':('hombre',8.98,10.4,[('¡ESA es',9.08),('mi canción!',9.39)]),
 'atras':('mujer',.05,2.0,[('¡PIPO!',.12),('¡ATRÁS de ti!',.75)]),
}
