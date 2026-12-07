import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FirebaseService } from '../../services/firebase.service';

export type TabAmbiente =
  | 'manualidades'
  | 'limpieza'
  | 'habitos'
  | 'agua'
  | 'trivia'
  | 'ecosistema'
  | 'energia'
  | 'reforestacion';

export interface ManualidadEco {
  id: string;
  titulo: string;
  imagenUrl: string;
  emojiRespaldo: string;
  dificultad: string;
  tiempo: string;
  impactoEcologico: string;
  materiales: string[];
  pasos: string[];
}

export interface ObjetoBosque {
  nombre: string;
  imagenUrl: string;
  emojiRespaldo: string;
  categoriaCorrecta: 'organico' | 'reciclable' | 'peligroso';
}

export interface HabitoEco {
  titulo: string;
  descripcion: string;
  imagenUrl: string;
  emojiRespaldo: string;
  esBueno: boolean;
}

export interface PreguntaJuegoEco {
  tipo?: 'trivia' | 'verdadero_falso' | 'accion';
  enunciado: string;
  pista: string;
  opciones: string[];
  indiceCorrecto: number;
}

@Component({
  selector: 'app-ambiente',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ambiente.html',
  styleUrl: './ambiente.css'
})
export class Ambiente implements OnInit, OnDestroy {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private cdr = inject(ChangeDetectorRef);
  private puntosSub: Subscription | null = null;

  puntosTotales: number = Number(localStorage.getItem('apilando_puntos') || 0);
  puntosSesion: number = 0;
  diasRacha: number = 0;
  comboActual: number = 0;

  tabActiva: TabAmbiente = 'manualidades';

  // --- SECCIÓN 1: 21 MANUALIDADES ECOLÓGICAS (RUTAS RELATIVAS SIN "/" INICIAL PARA GITHUB PAGES) ---
  manualidades: ManualidadEco[] = [
    {
      id: 'man1',
      titulo: 'Cesta Tejida con Periódico',
      imagenUrl: 'cesta tejida con periodico.png',
      emojiRespaldo: '🧺',
      dificultad: 'Media',
      tiempo: '35 min',
      impactoEcologico: 'Reutiliza papel periódico viejo para crear organizadores resistentes sin comprar plástico.',
      materiales: [
        'Hojas de periódico o revistas viejas',
        '1 palito de brocheta para enrollar',
        'Pegamento blanco escolar',
        '1 base de cartón circular o cuadrada',
        'Tijeras y pinzas de ropa'
      ],
      pasos: [
        'Corta las hojas de periódico en tiras largas y enróllalas en diagonal usando el palito de brocheta para formar tubitos.',
        'Pega la punta de cada tubito para que no se desenrolle y fabrica unos 25 tubitos.',
        'Pega varios tubitos alrededor del borde de la base de cartón apuntando hacia arriba (serán los postes).',
        'Teje otros tubitos de forma horizontal pasando uno por delante y otro por detrás de los postes.',
        'Al llegar a la altura deseada, dobla las puntas hacia adentro, pégalas y aplica una capa de pegamento diluido para endurecer.'
      ]
    },
    {
      id: 'man2',
      titulo: 'Espejo con Anillas de Latas',
      imagenUrl: 'espejo con anillas de latas.png',
      emojiRespaldo: '🪞',
      dificultad: 'Media',
      tiempo: '30 min',
      impactoEcologico: 'Transforma anillas de aluminio de refresco en un marco decorativo brillante.',
      materiales: [
        '40 a 50 anillas de latas limpias (sin filos)',
        '1 espejo circular pequeño',
        '1 base de cartón grueso más grande que el espejo',
        'Silicón frío o pegamento fuerte (con adulto)',
        'Listón para colgar'
      ],
      pasos: [
        'Recorta un círculo de cartón 6 cm más ancho que el espejo y pega el espejo justo en el centro.',
        'Acomoda una primera fila de anillas de lata alrededor del borde del espejo formando un círculo.',
        'Pega una segunda fila de anillas encima, intercalándolas como escamas o pétalos de flor.',
        'Pega un trozo de listón doblado en la parte trasera del cartón para poder colgarlo en la pared.'
      ]
    },
    {
      id: 'man3',
      titulo: 'Reloj de Pared con Cd Viejo',
      imagenUrl: 'reloj de pared con cd viejo.png',
      emojiRespaldo: '🕒',
      dificultad: 'Media',
      tiempo: '25 min',
      impactoEcologico: 'Evita que los discos compactos rayados contaminen al darles un uso funcional.',
      materiales: [
        '1 CD o DVD viejo que ya no sirva',
        '1 mecanismo de reloj de pila (de un reloj descompuesto)',
        '12 taparroscas pequeñas o botones para los números',
        'Marcador permanente y silicón frío'
      ],
      pasos: [
        'Limpia muy bien la cara brillante del CD viejo.',
        'Pega las 12 taparroscas o botones alrededor de la orilla marcando las horas del 1 al 12.',
        'Escribe los números del 1 al 12 sobre cada taparrosca con marcador permanente.',
        'Introduce el eje del mecanismo de reloj por el agujero central del CD, coloca las manecillas y ponle su pila.'
      ]
    },
    {
      id: 'man4',
      titulo: 'Guitarrilla de Caja de Zapatos',
      imagenUrl: 'guitarrilla de caja de zapatos.png',
      emojiRespaldo: '🎸',
      dificultad: 'Fácil',
      tiempo: '25 min',
      impactoEcologico: 'Fomenta la música y creatividad reutilizando cajas de cartón y ligas.',
      materiales: [
        '1 caja de zapatos con tapa',
        '1 tubo de cartón de rollo de cocina',
        '4 a 6 ligas de hule de diferentes grosores',
        'Tijeras, cinta adhesiva y pinturas de colores'
      ],
      pasos: [
        'Dibuja y recorta un círculo en el centro de la tapa de la caja de zapatos (con ayuda de un adulto).',
        'Estira las ligas a lo largo de la caja pasando por encima del agujero circular para que funcionen como cuerdas.',
        'Haz un agujero en un extremo lateral de la caja e inserta el tubo de cartón como mástil de la guitarra.',
        'Decora tu guitarrilla con colores, afina tensando las ligas y toca tus propias melodías.'
      ]
    },
    {
      id: 'man5',
      titulo: 'Soplador de Burbujas Ecológico',
      imagenUrl: 'soplador de burbujas ecologico.png',
      emojiRespaldo: '🫧',
      dificultad: 'Fácil',
      tiempo: '10 min',
      impactoEcologico: 'Crea diversión al aire libre reutilizando botellas plásticas y calcetines sin par.',
      materiales: [
        '1 botella de plástico pequeña',
        '1 calcetín viejo limpio',
        '1 liga de hule',
        'Agua y jabón líquido biodegradable para trastes'
      ],
      pasos: [
        'Pide a un adulto que corte la base (el fondo) de la botella de plástico.',
        'Cubre la parte ancha cortada de la botella con el calcetín viejo bien estirado.',
        'Sujeta el calcetín alrededor de la botella usando la liga de hule.',
        'Sumerge la tela en agua jabonosa, sopla por la boquilla de la botella y crea serpientes gigantes de espuma.'
      ]
    },
    {
      id: 'man6',
      titulo: 'Cortina de Tapitas de Plástico',
      imagenUrl: 'cortina de tapitas de plastico.png',
      emojiRespaldo: '🌈',
      dificultad: 'Difícil',
      tiempo: '45 min',
      impactoEcologico: 'Reúne decenas de taparroscas para evitar que lleguen a ríos y mares.',
      materiales: [
        '60 o más tapitas de plástico de colores',
        'Hilo resistente, estambre o hilo cáñamo',
        '1 vara de madera o tubo delgado',
        '1 punzón o clavo caliente (solo por un adulto)'
      ],
      pasos: [
        'Lava y clasifica las tapitas por colores para formar un diseño de arcoíris o figuras.',
        'Pide a un adulto que perfore dos agujeros opuestos en los bordes de cada tapita.',
        'Corta varias tiras largas de hilo del mismo tamaño y ensarta las tapitas haciendo un nudo debajo de cada una.',
        'Amarra todas las tiras de tapitas a lo largo de la vara de madera y cuélgala en una puerta o ventana.'
      ]
    },
    {
      id: 'man7',
      titulo: 'Teatro de Marionetas con Calcetín',
      imagenUrl: 'teatro de marionetas con calcetin.png',
      emojiRespaldo: '🧦',
      dificultad: 'Fácil',
      tiempo: '20 min',
      impactoEcologico: 'Dale una nueva historia a calcetines solitarios y cajas de cartón.',
      materiales: [
        '1 calcetín largo limpio',
        '2 botones grandes o tapas para los ojos',
        'Retazos de tela, estambre y cartulina roja',
        'Pegamento blanco o silicón frío'
      ],
      pasos: [
        'Introduce tu mano dentro del calcetín usando el pulgar como mandíbula inferior y los demás dedos arriba.',
        'Recorta un óvalo de cartulina roja y pégalo en el pliegue de la boca como lengua.',
        'Pega los dos botones en la parte superior como ojos saltones.',
        'Agrega mechones de estambre como cabello, ponle nombre a tu personaje y crea una obra ecológica.'
      ]
    },
    {
      id: 'man8',
      titulo: 'Organizador de Tapas de Frascos',
      imagenUrl: 'organizador de tapas de frascos.png',
      emojiRespaldo: '🎨',
      dificultad: 'Fácil',
      tiempo: '20 min',
      impactoEcologico: 'Convierte tapas metálicas o plásticas en compartimentos para útiles pequeños.',
      materiales: [
        '6 tapas grandes de frascos de mermelada o café',
        '1 tabla de madera reciclada o cartón grueso',
        'Silicón frío o pegamento fuerte',
        'Pintura acrílica de colores'
      ],
      pasos: [
        'Lava y seca perfectamente todas las tapas de frascos.',
        'Pinta el interior y exterior de cada tapa con colores alegres y deja secar.',
        'Acomoda las tapas en fila o en forma de flor sobre la base de cartón grueso o madera.',
        'Pégalas firmemente y úsalas para guardar clips, gomas, sacapuntas, monedas o semillas.'
      ]
    },
    {
      id: 'man9',
      titulo: 'Cuadro 3D de Botones Viejos',
      imagenUrl: 'cuadro 3d de botones viejos.png',
      emojiRespaldo: '🖼️',
      dificultad: 'Fácil',
      tiempo: '25 min',
      impactoEcologico: 'Aprovecha botones sueltos de ropa vieja para hacer arte con relieve.',
      materiales: [
        'Botones viejos de distintos tamaños y colores',
        '1 trozo de cartón grueso tamaño carta',
        '1 hoja de papel reciclado blanco o de color',
        'Pegamento blanco y marcadores'
      ],
      pasos: [
        'Forra el cartón grueso con la hoja reciclada para crear el lienzo del cuadro.',
        'Dibuja con marcador el tronco de un árbol, un corazón o una mariposa.',
        'Rellena la copa del árbol o las alas pegando botones de distintos tamaños uno junto a otro.',
        'Encima de los botones más grandes pega botones pequeñitos para lograr un efecto 3D.'
      ]
    },
    {
      id: 'man10',
      titulo: 'Lámpara Sol con Bote de Yogur',
      imagenUrl: 'lampara sol con bote de yogur.png',
      emojiRespaldo: '☀️',
      dificultad: 'Fácil',
      tiempo: '20 min',
      impactoEcologico: 'Reutiliza envases lácteos traslúcidos como difusores de luz segura.',
      materiales: [
        '1 bote grande de yogur limpio y seco',
        '1 vela LED de pila (sin fuego real)',
        'Papel celofán amarillo o naranja reciclado',
        'Tijeras y pegamento'
      ],
      pasos: [
        'Retira todas las etiquetas del bote de yogur y sécalo por completo.',
        'Recorta triángulos de papel amarillo o naranja y pégalos alrededor del borde como rayos de sol.',
        'Dibuja una carita sonriente en el frente del bote con marcador permanente.',
        'Enciende la vela LED de pila, colócala en la mesa y pon el bote boca abajo encima para iluminar tu cuarto.'
      ]
    },
    {
      id: 'man11',
      titulo: 'Macetas Colgantes de Latas',
      imagenUrl: 'macetas colgantes de latas.png',
      emojiRespaldo: '🪴',
      dificultad: 'Media',
      tiempo: '25 min',
      impactoEcologico: 'Reduce residuos metálicos creando un jardín vertical en casa.',
      materiales: [
        '3 latas de conservas limpias sin bordes filosos',
        'Pintura acrílica resistente al agua',
        'Cuerda o mecate resistente',
        'Clavo y martillo (uso por adulto), tierra y plantas'
      ],
      pasos: [
        'Pide a un adulto que haga 3 agujeros en el fondo de cada lata para drenar el agua y 2 agujeros arriba a los lados.',
        'Pinta las latas por fuera con diseños de rayas, puntos o animalitos y deja secar.',
        'Pasa dos tramos largos de cuerda por los agujeros superiores haciendo nudos firmes para unir las 3 latas en vertical.',
        'Llena cada lata con tierra, planta hierbas aromáticas o suculentas y cuélgalas en un lugar con sol.'
      ]
    },
    {
      id: 'man12',
      titulo: 'Estuche de Anteojos de Brik',
      imagenUrl: 'estuche de anteojos de brik.png',
      emojiRespaldo: '👓',
      dificultad: 'Media',
      tiempo: '25 min',
      impactoEcologico: 'Aprovecha el material impermeable de los envases Tetra Brik.',
      materiales: [
        '1 envase Tetra Brik de leche o jugo de 1 litro limpio',
        'Tijeras y regla',
        '1 trozo pequeño de velcro adhesivo',
        'Papel decorativo o tela reciclada'
      ],
      pasos: [
        'Corta la parte superior e inferior del envase Tetra Brik, ábrelo y lávalo muy bien por dentro.',
        'Aplana el cartón y dóblalo en tres partes como si fuera una cartera con solapa triangular arriba.',
        'Pega los bordes laterales con silicón frío o cinta resistente dejando abierto el bolsillo central.',
        'Pega el velcro en la solapa para cerrar el estuche y guarda tus lentes o lápices.'
      ]
    },
    {
      id: 'man13',
      titulo: 'Dominó de Piedras del Río',
      imagenUrl: 'domino de piedras del rio.png',
      emojiRespaldo: '🪨',
      dificultad: 'Fácil',
      tiempo: '30 min',
      impactoEcologico: 'Usa elementos naturales sin plásticos para jugar en familia.',
      materiales: [
        '28 piedras planas y lisas de tamaño parecido',
        'Pintura acrílica blanca y negra (o marcadores de pintura)',
        '1 bolsita de tela reciclada para guardarlas'
      ],
      pasos: [
        'Lava y seca las 28 piedras lisas.',
        'Traza una línea blanca en medio de cada piedra para dividirla en dos mitades.',
        'Pinta los puntos correspondientes a las 28 fichas del dominó tradicional (del 0-0 al 6-6).',
        'Deja secar completamente y reta a tu familia a una partida.'
      ]
    },
    {
      id: 'man14',
      titulo: 'Separador de Cajones de Cartón',
      imagenUrl: 'separador de cajones de carton.png',
      emojiRespaldo: '📦',
      dificultad: 'Fácil',
      tiempo: '20 min',
      impactoEcologico: 'Reutiliza cajas de cereal y envíos para mantener el orden en casa.',
      materiales: [
        '2 cajas de cartón medianas (como cajas de cereal)',
        'Regla, lápiz y tijeras',
        'Cinta adhesiva de papel'
      ],
      pasos: [
        'Mide el largo, ancho y alto del cajón que deseas organizar.',
        'Corta varias tiras de cartón de la misma altura del cajón.',
        'Haz ranuras hasta la mitad en los puntos donde se cruzarán las tiras.',
        'Encaja las tiras entre sí formando una cuadrícula y colócala dentro de tu cajón.'
      ]
    },
    {
      id: 'man15',
      titulo: 'Especiero con Frascos Pequeños',
      imagenUrl: 'especiero con frascos pequenos.png',
      emojiRespaldo: '🫙',
      dificultad: 'Fácil',
      tiempo: '20 min',
      impactoEcologico: 'El vidrio es 100% reutilizable; dale vida como organizador de cocina o escritorio.',
      materiales: [
        '4 a 6 frascos pequeños de vidrio con tapa (tipo papilla o mermelada)',
        'Etiquetas de papel reciclado y plumón',
        'Pintura para pizarrón o acrílica para las tapas'
      ],
      pasos: [
        'Remoja los frascos en agua tibia para quitar etiquetas antiguas y sécalos muy bien.',
        'Pinta las tapas de un color uniforme para que combinen entre sí.',
        'Recorta etiquetas rectangulares, escribe el nombre de cada especia o material y pégalas al frente.',
        'Rellena los frascos con orégano, canela, semillas o cuentas de colores.'
      ]
    },
    {
      id: 'man16',
      titulo: 'Llavero de Corcho de Vino',
      imagenUrl: 'llavero de corcho de vino.png',
      emojiRespaldo: '🔑',
      dificultad: 'Fácil',
      tiempo: '15 min',
      impactoEcologico: 'El corcho es natural, ligero y flota en el agua.',
      materiales: [
        '1 corcho natural limpio',
        '1 armella pequeña (tornillo con argolla)',
        '1 aro metálico para llaves',
        'Pinturas acrílicas de colores'
      ],
      pasos: [
        'Pinta la mitad del corcho con tus colores favoritos o dibújale rayas geométricas.',
        'Con ayuda de un adulto, enrosca la armella justo en el centro de la parte superior del corcho.',
        'Engancha el aro metálico para llaves en la argolla de la armella.',
        'Coloca tus llaves; además de verse genial, si cae al agua ¡flotará!'
      ]
    },
    {
      id: 'man17',
      titulo: 'Macetas de Cascarón de Huevo',
      imagenUrl: 'macetas de cascaron de huevo.png',
      emojiRespaldo: '🥚',
      dificultad: 'Fácil',
      tiempo: '15 min',
      impactoEcologico: 'Semilleros 100% biodegradables que nutren la tierra con calcio.',
      materiales: [
        '6 cascarones de huevo partidos por la mitad superior',
        '1 cartón de huevos vacío como base',
        'Tierra fértil y semillas pequeñas (cilantro, albahaca o frijol)',
        '1 cuchara pequeña y atomizador con agua'
      ],
      pasos: [
        'Enjuaga suavemente los cascarones con agua limpia y haz un pequeño orificio abajo con un palillo.',
        'Acomoda los cascarones dentro del cartón de huevos vacío para que no se caigan.',
        'Llena cada cascarón con tierra húmeda usando la cuchara y siembra 2 o 3 semillas.',
        'Rocía agua todos los días; cuando crezca la plantita, entiérrala con todo y cascarón en una maceta grande.'
      ]
    },
    {
      id: 'man18',
      titulo: 'Organizador de Cables de Tubos',
      imagenUrl: 'organizador de cables de tubos.png',
      emojiRespaldo: '🔌',
      dificultad: 'Fácil',
      tiempo: '15 min',
      impactoEcologico: 'Evita enredos y alarga la vida útil de tus cables reutilizando tubos de cartón.',
      materiales: [
        '6 tubos de cartón de papel higiénico',
        '1 caja pequeña de cartón o tapa de caja de zapatos',
        'Pegamento blanco y etiquetas adhesivas',
        'Papel de regalo reciclado'
      ],
      pasos: [
        'Forra cada tubo de cartón con tiras de papel reciclado de colores.',
        'Acomoda los tubos de pie uno al lado del otro dentro de la caja pequeña.',
        'Enrolla cada cable (audífonos, cargadores, USB) e introdúcelo dentro de un tubo.',
        'Pon una etiqueta en cada tubo para saber qué cable contiene sin enredarlos.'
      ]
    },
    {
      id: 'man19',
      titulo: 'Comedero Flotante para Pajaritos',
      imagenUrl: 'comedero flotante para pajaritos.png',
      emojiRespaldo: '🐦',
      dificultad: 'Fácil',
      tiempo: '20 min',
      impactoEcologico: 'Apoya la biodiversidad local usando botellas retornables o envases ligeros.',
      materiales: [
        '1 botella de plástico transparente limpia',
        '2 palitos de madera o lápices viejos',
        '1 metro de cuerda resistente',
        'Semillas de girasol o alpiste'
      ],
      pasos: [
        'Pide a un adulto que haga dos pares de agujeros frente a frente en la parte baja de la botella.',
        'Atraviesa los palitos de madera por los agujeros para que las aves tengan dónde pararse.',
        'Haz un pequeño corte arriba de cada palito para que salga el alpiste poco a poco.',
        'Amarra la cuerda al cuello de la botella, llénala de semillas y cuélgala en un árbol.'
      ]
    },
    {
      id: 'man20',
      titulo: 'Espantapájaros de Cd Reflector',
      imagenUrl: 'espantapajaros de cd reflector.png',
      emojiRespaldo: '💿',
      dificultad: 'Fácil',
      tiempo: '15 min',
      impactoEcologico: 'Protege huertos escolares de forma natural sin químicos ni daños a las aves.',
      materiales: [
        '4 a 6 CDs viejos brillantes',
        'Hilo nylon o estambre',
        '1 rama seca larga o palo de escoba viejo'
      ],
      pasos: [
        'Ata un trozo de hilo de diferente largo al agujero central de cada CD viejo.',
        'Amarra los hilos a lo largo de la rama seca dejando espacio para que giren libremente con el viento.',
        'Clava la rama junto a tu huerto o macetas.',
        'Los destellos de luz solar en los CDs giratorios ahuyentan suavemente a los pájaros sin lastimarlos.'
      ]
    },
    {
      id: 'man21',
      titulo: 'Prensa de Flores con Libros',
      imagenUrl: 'prensa de flores con libros.png',
      emojiRespaldo: '🌸',
      dificultad: 'Fácil',
      tiempo: '15 min',
      impactoEcologico: 'Conserva hojas caídas y flores silvestres para crear separadores de libros naturales.',
      materiales: [
        'Hojas secas y pétalos caídos en el suelo (sin arrancar plantas vivas)',
        '2 hojas de papel periódico o papel absorbente',
        '2 libros grandes y pesados',
        'Cartulina reciclada para hacer un separador'
      ],
      pasos: [
        'Recolecta únicamente hojas y flores que ya hayan caído al suelo del parque o jardín.',
        'Colócalas bien extendidas sobre una hoja de periódico sin que se encimen unas con otras.',
        'Cúbrelas con la otra hoja de periódico y pon los libros pesados encima durante 5 a 7 días.',
        'Cuando estén planas y secas, pégalas sobre una tira de cartulina para crear tu propio separador botánico.'
      ]
    }
  ];

  manualidadSeleccionada: ManualidadEco | null = null;
  manualidadesCompletadas: Set<string> = new Set<string>();

  // --- JUEGO 1: LIMPIEZA DEL BOSQUE ENCANTADO (18 OBJETOS CON RUTAS RELATIVAS) ---
  objetosBosque: ObjetoBosque[] = [
    { nombre: 'Cáscara de Plátano', imagenUrl: 'residuo1.png', emojiRespaldo: '🍌', categoriaCorrecta: 'organico' },
    { nombre: 'Botella de Plástico PET', imagenUrl: 'residuo2.png', emojiRespaldo: '🧴', categoriaCorrecta: 'reciclable' },
    { nombre: 'Pila Alcalina Usada', imagenUrl: 'residuo3.png', emojiRespaldo: '🔋', categoriaCorrecta: 'peligroso' },
    { nombre: 'Corazón de Manzana', imagenUrl: 'residuo4.png', emojiRespaldo: '🍎', categoriaCorrecta: 'organico' },
    { nombre: 'Caja de Cartón Limpia', imagenUrl: 'residuo5.png', emojiRespaldo: '📦', categoriaCorrecta: 'reciclable' },
    { nombre: 'Lata de Refresco', imagenUrl: 'residuo6.png', emojiRespaldo: '🥫', categoriaCorrecta: 'reciclable' },
    { nombre: 'Hojas Secas y Ramitas', imagenUrl: 'residuo7.png', emojiRespaldo: '🍂', categoriaCorrecta: 'organico' },
    { nombre: 'Foco Fundido', imagenUrl: 'residuo8.png', emojiRespaldo: '💡', categoriaCorrecta: 'peligroso' },
    { nombre: 'Cuaderno Viejo de Papel', imagenUrl: 'residuo9.png', emojiRespaldo: '📓', categoriaCorrecta: 'reciclable' },
    { nombre: 'Cáscaras de Huevo', imagenUrl: 'residuo10.png', emojiRespaldo: '🥚', categoriaCorrecta: 'organico' },
    { nombre: 'Frasco de Vidrio', imagenUrl: 'residuo11.png', emojiRespaldo: '🫙', categoriaCorrecta: 'reciclable' },
    { nombre: 'Aerosol Vacío', imagenUrl: 'residuo12.png', emojiRespaldo: '🧴', categoriaCorrecta: 'peligroso' },
    { nombre: 'Restos de Verduras', imagenUrl: 'residuo13.png', emojiRespaldo: '🥕', categoriaCorrecta: 'organico' },
    { nombre: 'Periódico Doblado', imagenUrl: 'residuo14.png', emojiRespaldo: '📰', categoriaCorrecta: 'reciclable' },
    { nombre: 'Batería de Celular', imagenUrl: 'residuo15.png', emojiRespaldo: '📱', categoriaCorrecta: 'peligroso' },
    { nombre: 'Cáscara de Naranja', imagenUrl: 'residuo16.png', emojiRespaldo: '🍊', categoriaCorrecta: 'organico' },
    { nombre: 'Envase de Leche Limpio', imagenUrl: 'residuo17.png', emojiRespaldo: '🧃', categoriaCorrecta: 'reciclable' },
    { nombre: 'Medicina Caducada', imagenUrl: 'residuo18.png', emojiRespaldo: '💊', categoriaCorrecta: 'peligroso' }
  ];
  indiceBosque: number = 0;
  feedbackBosque: string = '';
  esCorrectoBosque: boolean | null = null;
  aciertosBosque: number = 0;

  // --- JUEGO 2: DESAFÍO BUENOS Y MALOS HÁBITOS (20 HÁBITOS CON RUTAS RELATIVAS) ---
  habitosEco: HabitoEco[] = [
    { titulo: 'Cerrar la llave al cepillarse los dientes', descripcion: 'Evita desperdiciar agua limpia mientras te lavas los dientes.', imagenUrl: 'habito1.png', emojiRespaldo: '🚰', esBueno: true },
    { titulo: 'Tirar envolturas en la calle', descripcion: 'Dejar basura en el suelo contamina ríos y parques.', imagenUrl: 'habito2.png', emojiRespaldo: '🗑️', esBueno: false },
    { titulo: 'Apagar la luz al salir de la habitación', descripcion: 'Ahorra energía eléctrica y cuida el planeta.', imagenUrl: 'habito3.png', emojiRespaldo: '💡', esBueno: true },
    { titulo: 'Usar bolsas de tela reutilizables', descripcion: 'Reduce el consumo de bolsas plásticas de un solo uso.', imagenUrl: 'habito4.png', emojiRespaldo: '🛍️', esBueno: true },
    { titulo: 'Dejar la manguera abierta jugando', descripcion: 'Desperdicia cientos de litros de agua potable.', imagenUrl: 'habito5.png', emojiRespaldo: '🌊', esBueno: false },
    { titulo: 'Separar la basura orgánica e inorgánica', descripcion: 'Facilita el reciclaje y la creación de composta.', imagenUrl: 'habito6.png', emojiRespaldo: '♻️', esBueno: true },
    { titulo: 'Arrancar hojas y flores de los parques', descripcion: 'Daña las plantas que nos dan oxígeno y refugio a insectos.', imagenUrl: 'habito7.png', emojiRespaldo: '🥀', esBueno: false },
    { titulo: 'Ducharse en 5 minutos', descripcion: 'Mantiene tu higiene cuidando las reservas de agua.', imagenUrl: 'habito8.png', emojiRespaldo: '🚿', esBueno: true },
    { titulo: 'Dejar cargadores conectados sin usar', descripcion: 'Consumen energía fantasma todo el día.', imagenUrl: 'habito9.png', emojiRespaldo: '🔌', esBueno: false },
    { titulo: 'Reutilizar hojas de cuaderno por ambos lados', descripcion: 'Salva árboles aprovechando todo el papel disponible.', imagenUrl: 'habito10.png', emojiRespaldo: '📓', esBueno: true },
    { titulo: 'Llevar termo propio a la escuela', descripcion: 'Evita comprar botellas desechables todos los días.', imagenUrl: 'habito11.png', emojiRespaldo: '🍶', esBueno: true },
    { titulo: 'Quemar basura o hojas secas', descripcion: 'Libera humo tóxico que contamina el aire que respiramos.', imagenUrl: 'habito12.png', emojiRespaldo: '🔥', esBueno: false },
    { titulo: 'Plantar árboles y cuidar macetas', descripcion: 'Los árboles limpian el aire y dan sombra fresca.', imagenUrl: 'habito13.png', emojiRespaldo: '🌳', esBueno: true },
    { titulo: 'Tirar aceite de cocina por el fregadero', descripcion: 'Una sola gota contamina miles de litros de agua.', imagenUrl: 'habito14.png', emojiRespaldo: '🛢️', esBueno: false },
    { titulo: 'Donar juguetes y ropa que ya no usas', descripcion: 'Alarga la vida útil de los objetos y ayuda a otros niños.', imagenUrl: 'habito15.png', emojiRespaldo: '🧸', esBueno: true },
    { titulo: 'Dejar el refrigerador abierto pensando qué comer', descripcion: 'Hace que el motor trabaje el doble y gaste mucha luz.', imagenUrl: 'habito16.png', emojiRespaldo: '❄️', esBueno: false },
    { titulo: 'Caminar o usar bicicleta en distancias cortas', descripcion: 'No produce humo y fortalece tu salud.', imagenUrl: 'habito17.png', emojiRespaldo: '🚲', esBueno: true },
    { titulo: 'Tirar pilas en la basura común', descripcion: 'Sus químicos tóxicos filtran y dañan la tierra.', imagenUrl: 'habito18.png', emojiRespaldo: '🪫', esBueno: false },
    { titulo: 'Aprovechar la luz natural del sol', descripcion: 'Abrir las cortinas de día evita encender focos innecesarios.', imagenUrl: 'habito19.png', emojiRespaldo: '☀️', esBueno: true },
    { titulo: 'Hacer composta con restos de frutas', descripcion: 'Convierte desechos orgánicos en abono nutritivo.', imagenUrl: 'habito20.png', emojiRespaldo: '🌱', esBueno: true }
  ];
  indiceHabito: number = 0;
  feedbackHabito: string = '';
  esCorrectoHabito: boolean | null = null;
  aciertosHabitos: number = 0;

  // --- BANCO AMPLIADO DE JUEGOS Y TRIVIAS INTERACTIVAS DINÁMICAS ---
  juegosNuevosData: Record<
    'agua' | 'trivia' | 'ecosistema' | 'energia' | 'reforestacion',
    {
      icono: string;
      titulo: string;
      subtitulo: string;
      preguntas: PreguntaJuegoEco[];
    }
  > = {
    agua: {
      icono: '💧',
      titulo: 'Guardianes del Agua (Misión Interactiva)',
      subtitulo: 'Resuelve situaciones reales, retos relámpago y protege cada gota.',
      preguntas: [
        { tipo: 'accion', enunciado: 'Notas que una llave del baño gotea sin parar ("plic, plic"). ¿Qué haces?', pista: 'Una llave goteando pierde hasta 30 litros al día.', opciones: ['Avisar a un adulto para cambiar el empaque', 'Ignorarla porque es solo una gotita', 'Poner un juguete debajo'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: Regar el jardín al mediodía con sol fuerte ahorra más agua.', pista: 'El calor del mediodía evapora el agua antes de que llegue a las raíces.', opciones: ['Verdadero', 'Falso (Es mejor temprano o al anochecer)'], indiceCorrecto: 1 },
        { tipo: 'accion', enunciado: 'Vas a lavar una manzana y una pera. ¿Cómo ahorras más agua?', pista: 'No dejes correr el chorro sin parar.', opciones: ['En un recipiente con agua limpia', 'Bajo el chorro abierto 5 minutos', 'Con manguera'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué porcentaje del agua de nuestro planeta es agua dulce disponible para beber?', pista: 'Casi toda el agua de la Tierra es salada en los océanos.', opciones: ['Más del 80%', 'Menos del 3%', 'La mitad exacta (50%)'], indiceCorrecto: 1 },
        { tipo: 'accion', enunciado: 'Si llueve fuerte en tu casa, ¿cómo puedes aprovechar esa agua?', pista: 'El agua pluvial es excelente para limpieza y riego.', opciones: ['Recolectándola en cubetas limpias', 'Dejándola ir toda por la coladera', 'Mezclándola con basura'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: Cerrar la llave mientras te enjabonas las manos ahorra hasta 12 litros por minuto.', pista: 'Solo necesitas abrirla para mojar y enjuagar.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Cómo se llama el viaje continuo del agua entre océanos, nubes y ríos?', pista: 'Incluye evaporación, condensación y precipitación.', opciones: ['Ciclo del Agua', 'Efecto Invernadero', 'Fotosíntesis'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: 'Tu familia va a lavar el coche el sábado. ¿Cuál es la forma más responsable?', pista: 'Una manguera abierta gasta más de 200 litros.', opciones: ['Usar una cubeta y esponja', 'Dejar la manguera abierta media hora', 'Lavar el coche dos veces al día'], indiceCorrecto: 0 }
      ]
    },
    trivia: {
      icono: '🌍',
      titulo: 'Triviaventura Climática (16 Retos Dinámicos)',
      subtitulo: 'Supera trivias, retos relámpago y misiones sobre la Tierra, los bosques y el clima.',
      preguntas: [
        { tipo: 'trivia', enunciado: '¿Qué gas absorben los árboles para ayudarnos a limpiar el aire?', pista: 'Es el gas que exhalamos al respirar.', opciones: ['Dióxido de carbono (CO2)', 'Helio', 'Vapor de oro'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué significan las "3 R" de la ecología en orden de prioridad?', pista: 'Son tres acciones clave para generar menos basura.', opciones: ['Correr, Reír y Remar', 'Reducir, Reutilizar y Reciclar', 'Romper, Regar y Recoger'], indiceCorrecto: 1 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: El vidrio y el aluminio pueden reciclarse infinitas veces sin perder su calidad.', pista: 'Por eso los frascos de vidrio y latas son súper reciclables.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Por qué son tan importantes las abejas y mariposas para los ecosistemas?', pista: 'Viajan de flor en flor llevando polen.', opciones: ['Porque polinizan flores y cultivos de alimentos', 'Porque fabrican plástico', 'Porque comen hojas secas'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué capa de la atmósfera nos protege de los rayos ultravioleta del Sol?', pista: 'Está muy arriba en el cielo.', opciones: ['Capa de Ozono', 'Capa de Nubes bajas', 'Corteza terrestre'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Cuánto tiempo tarda una botella de plástico en degradarse en la naturaleza?', pista: 'Dura muchísimas generaciones humanas.', opciones: ['Unos 2 meses', 'Entre 100 y 500 años', 'Una semana'], indiceCorrecto: 1 },
        { tipo: 'trivia', enunciado: '¿Qué animal marino suele confundir las bolsas de plástico flotando con medusas?', pista: 'Tienen caparazón y viajan miles de kilómetros por los océanos.', opciones: ['Tortugas marinas', 'Tiburones blancos', 'Estrellas de mar'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: Una sola pila alcalina tirada en la tierra puede contaminar miles de litros de agua.', pista: 'Contienen metales pesados como mercurio o zinc.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Cuál es el pulmón verde más grande de América del Sur?', pista: 'Es una selva tropical gigante atravesada por un río caudaloso.', opciones: ['La Selva Amazónica', 'El Desierto de Atacama', 'La Cordillera Blanca'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: 'Vas al supermercado con tu familia. ¿Cuál es la decisión más ecológica?', pista: 'Evita envases innecesarios.', opciones: ['Llevar bolsas de tela y elegir frutas sueltas', 'Pedir doble bolsa plástica para todo', 'Comprar botellas individuales'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué se obtiene al compostar cáscaras de frutas, verduras y hojas secas?', pista: 'Es un nutriente natural excelente para macetas y huertos.', opciones: ['Abono orgánico rico en nutrientes', 'Plástico biodegradable', 'Vidrio templado'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: Casi la mitad de la basura de una casa es materia orgánica que puede hacerse composta.', pista: 'Incluye restos de comida, cáscaras y hojas.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué color de techo ayuda a mantener más fresca una casa sin aire acondicionado?', pista: 'Refleja hasta el 80% de la luz solar.', opciones: ['Blanco o colores claros', 'Negro mate', 'Gris oscuro'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: 'Encuentras una tortuga o lagartija en un parque natural. ¿Qué debes hacer?', pista: 'Los animales silvestres viven mejor en su hábitat.', opciones: ['Observarla sin molestarla y dejarla libre', 'Meterla en una caja para llevarla a casa', 'Darle dulces y refresco'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué porcentaje de energía se ahorra al reciclar una lata de aluminio frente a fabricarla nueva?', pista: 'Es casi el total de la energía.', opciones: ['Hasta un 95% de energía', 'Solo el 5%', 'Ningún ahorro'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: El residuo más ecológico es siempre el que evitamos generar desde el principio (Reducir).', pista: 'Por eso "Reducir" es la primera de las 3R.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 }
      ]
    },
    ecosistema: {
      icono: '🦋',
      titulo: 'Cadena de Vida (Ecosistemas)',
      subtitulo: 'Identifica el papel de cada ser vivo en el equilibrio natural.',
      preguntas: [
        { tipo: 'trivia', enunciado: '¿Cómo fabrican su propio alimento las plantas verdes?', pista: 'Necesitan luz solar, agua y aire.', opciones: ['Mediante la fotosíntesis', 'Cazando insectos grandes', 'Comiendo piedras'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: 'Los hongos y lombrices transforman hojas muertas en tierra fértil. Son:', pista: 'Cierran el ciclo devolviendo nutrientes al suelo.', opciones: ['Descomponedores', 'Depredadores marinos', 'Herbívoros'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: Los arrecifes de coral son ecosistemas marinos que albergan miles de especies.', pista: 'Funcionan como guarderías del océano.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: 'Un conejo que come únicamente pasto y zanahorias es un animal:', pista: 'Se alimenta solo de vegetales.', opciones: ['Herbívoro', 'Carnívoro', 'Descomponedor'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: '¿Qué ocurre en un bosque si desaparecen todos los depredadores naturales?', pista: 'Se rompe el equilibrio de población.', opciones: ['Aumentan demasiado los herbívoros y se acaban las plantas', 'No pasa absolutamente nada', 'Crecen más árboles mágicamente'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Cuál es el hogar natural donde viven juntos seres vivos y su entorno?', pista: 'Puede ser un bosque, un desierto o un arrecife.', opciones: ['Ecosistema', 'Laboratorio', 'Fábrica'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué tipo de ecosistema acumula agua dulce o salobre y sirve de hogar a aves migratorias y ranas?', pista: 'Actúan como esponjas naturales contra inundaciones.', opciones: ['Humedales y manglares', 'Dunas de arena seca', 'Glaciares polares'], indiceCorrecto: 0 }
      ]
    },
    energia: {
      icono: '⚡',
      titulo: 'Detector de Energía Verde',
      subtitulo: 'Elige fuentes de energía limpia que no contaminen la atmósfera.',
      preguntas: [
        { tipo: 'trivia', enunciado: '¿Qué energía limpia aprovecha la fuerza del viento con grandes molinos?', pista: 'Su nombre viene de Eolo, dios del viento.', opciones: ['Energía Eólica', 'Energía de Carbón', 'Energía de Gasolina'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: 'Los paneles colocados en los techos capturan luz para hacer electricidad. Es:', pista: 'Proviene de nuestra estrella más cercana.', opciones: ['Energía Solar', 'Energía Nuclear', 'Energía Fósil'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: Los aparatos apagados pero enchufados siguen consumiendo "energía vampiro".', pista: 'Desconectar cargadores que no se usan ahorra electricidad.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Qué energía aprovecha el movimiento del agua de los ríos y presas?', pista: '"Hidro" significa agua.', opciones: ['Energía Hidroeléctrica', 'Energía Térmica de carbón', 'Energía Química'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: '¿Cuál de estas acciones ayuda a reducir el consumo eléctrico en casa?', pista: 'Piensa en la eficiencia energética.', opciones: ['Usar focos LED ahorradores', 'Prender todas las luces de día', 'Dejar la TV encendida sin verla'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Por qué el carbón y el petróleo se llaman combustibles fósiles no renovables?', pista: 'Tardaron millones de años en formarse bajo tierra.', opciones: ['Porque se agotan y contaminan al quemarse', 'Porque crecen en los árboles', 'Porque son infinitos'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: '¿Cómo se llama la energía que aprovecha el calor natural del interior de la Tierra?', pista: '"Geo" significa Tierra y "térmica" calor.', opciones: ['Energía Geotérmica', 'Energía Mareomotriz', 'Energía Mecánica'], indiceCorrecto: 0 }
      ]
    },
    reforestacion: {
      icono: '🌲',
      titulo: 'Misión Reforestación (Paso a Paso)',
      subtitulo: 'Completa cada etapa para plantar y cuidar un árbol desde cero.',
      preguntas: [
        { tipo: 'accion', enunciado: 'Paso 1: Vas a plantar un árbol en tu comunidad. ¿Qué especie debes elegir?', pista: 'Debe adaptarse al clima y fauna del lugar.', opciones: ['Un árbol nativo de tu región', 'Una planta de plástico', 'Cualquier árbol sin raíces'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: 'Paso 2: ¿De qué tamaño debe ser el hoyo en la tierra para plantar el arbolito?', pista: 'Las raíces necesitan espacio suelto para crecer.', opciones: ['El doble de ancho que el cepellón de raíces', 'De apenas 1 centímetro', 'Sin hacer hoyo, encima del cemento'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: 'Paso 3: ¿Qué debes colocar alrededor del tronco para conservar la humedad?', pista: 'Protege la tierra del sol directo.', opciones: ['Hojas secas o acolchado orgánico (mulch)', 'Bolsas de plástico', 'Sal de cocina'], indiceCorrecto: 0 },
        { tipo: 'verdadero_falso', enunciado: '⚡ RETO RELÁMPAGO: Un árbol maduro puede absorber hasta 22 kg de CO2 al año y producir oxígeno.', pista: 'Por eso reforestar combate el cambio climático.', opciones: ['Verdadero', 'Falso'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: 'Paso 4: Durante su primer año de vida, ¿qué necesita el arbolito joven?', pista: 'Aún no tiene raíces muy profundas.', opciones: ['Riego constante y protección contra pisoteos', 'Que le corten todas sus hojas', 'Nada de luz solar'], indiceCorrecto: 0 },
        { tipo: 'trivia', enunciado: 'Paso 5: Cuando el árbol crece adulto, ¿qué beneficio nos regala cada día?', pista: 'Es un pulmón natural para la ciudad.', opciones: ['Produce oxígeno, da sombra y hogar a aves', 'Consume todo el oxígeno', 'Produce humo'], indiceCorrecto: 0 },
        { tipo: 'accion', enunciado: 'Paso Extra: ¿Cuál es la mejor época del año para reforestar en campo abierto?', pista: 'Así los arbolitos reciben agua natural desde el inicio.', opciones: ['Al comenzar la temporada de lluvias', 'En plena sequía sin agua', 'Durante una helada fuerte'], indiceCorrecto: 0 }
      ]
    }
  };

  // Preguntas barajadas dinámicamente para la partida en curso
  preguntasPartidaActual: PreguntaJuegoEco[] = [];
  indiceJuegoNuevo: number = 0;
  feedbackJuegoNuevo: string = '';
  esCorrectoJuegoNuevo: boolean | null = null;
  mostrarPistaJuego: boolean = false;
  aciertosJuegoNuevo: number = 0;

  async ngOnInit(): Promise<void> {
    this.puntosSub = this.firebaseService.puntos$.subscribe((pts) => {
      this.puntosTotales = pts;
      this.cdr.detectChanges();
    });

    const nube = await this.firebaseService.obtenerDatosUsuario();
    if (nube) {
      this.puntosTotales = Number(nube.puntos ?? this.puntosTotales ?? 0);
      this.diasRacha = Number(nube.racha ?? nube.rachaDias ?? 0);
      if (Array.isArray(nube.manualidadesCompletadas)) {
        nube.manualidadesCompletadas.forEach((id: string) =>
          this.manualidadesCompletadas.add(id)
        );
      }
      this.cdr.detectChanges();
      return;
    }

    const rachaGuardada = localStorage.getItem('apilando_racha');
    if (rachaGuardada !== null) {
      this.diasRacha = Number(rachaGuardada);
    }
  }

  ngOnDestroy(): void {
    if (this.puntosSub) {
      this.puntosSub.unsubscribe();
    }
  }

  cambiarTab(tab: TabAmbiente): void {
    this.tabActiva = tab;
    this.indiceJuegoNuevo = 0;
    this.feedbackJuegoNuevo = '';
    this.esCorrectoJuegoNuevo = null;
    this.mostrarPistaJuego = false;
    this.aciertosJuegoNuevo = 0;

    if (
      tab === 'agua' ||
      tab === 'trivia' ||
      tab === 'ecosistema' ||
      tab === 'energia' ||
      tab === 'reforestacion'
    ) {
      this.prepararPartidaDinamica(tab);
    }
  }

  // Baraja tanto las preguntas como las opciones A/B/C para que cada ronda sea única
  prepararPartidaDinamica(
    tab: 'agua' | 'trivia' | 'ecosistema' | 'energia' | 'reforestacion'
  ): void {
    const base = this.juegosNuevosData[tab].preguntas;
    const preguntasMezcladas = [...base].sort(() => Math.random() - 0.5);

    this.preguntasPartidaActual = preguntasMezcladas.map((p) => {
      const textoCorrecto = p.opciones[p.indiceCorrecto];
      const opcionesMezcladas =
        p.tipo === 'verdadero_falso'
          ? [...p.opciones]
          : [...p.opciones].sort(() => Math.random() - 0.5);

      return {
        ...p,
        opciones: opcionesMezcladas,
        indiceCorrecto: opcionesMezcladas.indexOf(textoCorrecto)
      };
    });

    this.indiceJuegoNuevo = 0;
    this.feedbackJuegoNuevo = '';
    this.esCorrectoJuegoNuevo = null;
    this.mostrarPistaJuego = false;
  }

  // --- CARGA SEGURA DE IMÁGENES DESDE /public ---
  obtenerUrlPublic(ruta: string): string {
    const limpia = ruta.replace(/^\/+/, '');
    return encodeURI(limpia);
  }

  manejarErrorImagen(event: Event, rutaOriginal: string): void {
    const img = event.target as HTMLImageElement;
    const limpia = rutaOriginal.replace(/^\/+/, '');
    const baseSinExt = limpia.replace(/\.(png|jpg|jpeg|webp)$/i, '');

    if (!img.dataset['intentadoJpg']) {
      img.dataset['intentadoJpg'] = 'true';
      img.src = encodeURI(`${baseSinExt}.jpg`);
      return;
    }

    if (!img.dataset['intentadoWebp']) {
      img.dataset['intentadoWebp'] = 'true';
      img.src = encodeURI(`${baseSinExt}.webp`);
      return;
    }

    if (!img.dataset['intentadoJpeg']) {
      img.dataset['intentadoJpeg'] = 'true';
      img.src = encodeURI(`${baseSinExt}.jpeg`);
      return;
    }

    img.style.display = 'none';
    const fallback = img.nextElementSibling as HTMLElement | null;
    if (fallback) {
      fallback.style.display = 'flex';
    }
  }

  // --- MANUALIDADES ---
  abrirManualidad(item: ManualidadEco): void {
    this.manualidadSeleccionada = item;
  }

  cerrarManualidad(): void {
    this.manualidadSeleccionada = null;
  }

  marcarManualidadHecha(item: ManualidadEco): void {
    if (!this.manualidadesCompletadas.has(item.id)) {
      this.manualidadesCompletadas.add(item.id);
      this.sumarPuntos(25);
      this.lanzarConfeti();
      this.cerrarManualidad();
    }
  }

  // --- LÓGICA JUEGO 1: BOSQUE ENCANTADO CON COMBOS ---
  clasificarResiduo(categoria: 'organico' | 'reciclable' | 'peligroso'): void {
    if (this.esCorrectoBosque !== null) return;
    const actual = this.objetosBosque[this.indiceBosque];

    if (categoria === actual.categoriaCorrecta) {
      this.esCorrectoBosque = true;
      this.aciertosBosque++;
      this.comboActual++;
      const bonoCombo = this.comboActual >= 3 ? 5 : 0;
      const ganado = 10 + bonoCombo;
      this.sumarPuntos(ganado);
      this.feedbackBosque =
        bonoCombo > 0
          ? `🔥 ¡COMBO x${this.comboActual}! "${actual.nombre}" en ${categoria.toUpperCase()} (+${ganado} Pts)`
          : `✅ ¡Excelente! "${actual.nombre}" va en ${categoria.toUpperCase()} (+10 Pts)`;
      this.lanzarConfeti();
    } else {
      this.esCorrectoBosque = false;
      this.comboActual = 0;
      this.feedbackBosque = `❌ ¡Ups! "${actual.nombre}" pertenece al contenedor ${actual.categoriaCorrecta.toUpperCase()}.`;
    }

    setTimeout(() => {
      this.esCorrectoBosque = null;
      this.feedbackBosque = '';
      this.indiceBosque = (this.indiceBosque + 1) % this.objetosBosque.length;
      this.cdr.detectChanges();
    }, 1300);
  }

  // --- LÓGICA JUEGO 2: BUENOS Y MALOS HÁBITOS CON COMBOS ---
  evaluarHabito(esBuenoElegido: boolean): void {
    if (this.esCorrectoHabito !== null) return;
    const actual = this.habitosEco[this.indiceHabito];

    if (esBuenoElegido === actual.esBueno) {
      this.esCorrectoHabito = true;
      this.aciertosHabitos++;
      this.comboActual++;
      const bonoCombo = this.comboActual >= 3 ? 5 : 0;
      const ganado = 10 + bonoCombo;
      this.sumarPuntos(ganado);
      this.feedbackHabito =
        bonoCombo > 0
          ? `🔥 ¡RACHA x${this.comboActual}! ¡Muy bien identificado, Guardián! (+${ganado} Pts)`
          : '✅ ¡Muy bien identificado, Guardián! (+10 Pts)';
      this.lanzarConfeti();
    } else {
      this.esCorrectoHabito = false;
      this.comboActual = 0;
      this.feedbackHabito = actual.esBueno
        ? '💡 En realidad este es un Hábito Bueno que ayuda al planeta.'
        : '⚠️ ¡Cuidado! Este es un Hábito Malo que debemos evitar.';
    }

    setTimeout(() => {
      this.esCorrectoHabito = null;
      this.feedbackHabito = '';
      this.indiceHabito = (this.indiceHabito + 1) % this.habitosEco.length;
      this.cdr.detectChanges();
    }, 1300);
  }

  // --- LÓGICA DE LOS 5 JUEGOS DINÁMICOS ---
  get juegoNuevoActivo() {
    if (
      this.tabActiva === 'agua' ||
      this.tabActiva === 'trivia' ||
      this.tabActiva === 'ecosistema' ||
      this.tabActiva === 'energia' ||
      this.tabActiva === 'reforestacion'
    ) {
      if (this.preguntasPartidaActual.length === 0) {
        this.prepararPartidaDinamica(this.tabActiva);
      }
      return {
        ...this.juegosNuevosData[this.tabActiva],
        preguntas: this.preguntasPartidaActual
      };
    }
    return null;
  }

  mezclarJuegoActual(): void {
    if (
      this.tabActiva === 'agua' ||
      this.tabActiva === 'trivia' ||
      this.tabActiva === 'ecosistema' ||
      this.tabActiva === 'energia' ||
      this.tabActiva === 'reforestacion'
    ) {
      this.prepararPartidaDinamica(this.tabActiva);
      this.aciertosJuegoNuevo = 0;
    }
  }

  responderJuegoNuevo(indiceOpcion: number): void {
    const juego = this.juegoNuevoActivo;
    if (!juego || this.esCorrectoJuegoNuevo !== null) return;

    const pregunta = juego.preguntas[this.indiceJuegoNuevo];
    if (indiceOpcion === pregunta.indiceCorrecto) {
      this.esCorrectoJuegoNuevo = true;
      this.aciertosJuegoNuevo++;
      this.comboActual++;
      const bonoCombo = this.comboActual >= 3 ? 5 : 0;
      const ganado = 15 + bonoCombo;
      this.sumarPuntos(ganado);
      this.feedbackJuegoNuevo =
        bonoCombo > 0
          ? `🔥 ¡COMBO x${this.comboActual}! ¡Respuesta correcta, Guardián! (+${ganado} Pts)`
          : '✅ ¡Respuesta correcta, Guardián Ambiental! (+15 Pts)';
      this.lanzarConfeti();
    } else {
      this.esCorrectoJuegoNuevo = false;
      this.comboActual = 0;
      this.feedbackJuegoNuevo = `❌ La respuesta correcta era: "${pregunta.opciones[pregunta.indiceCorrecto]}"`;
    }

    setTimeout(() => {
      this.esCorrectoJuegoNuevo = null;
      this.feedbackJuegoNuevo = '';
      this.mostrarPistaJuego = false;
      const siguiente = this.indiceJuegoNuevo + 1;
      if (siguiente >= juego.preguntas.length) {
        // Al completar toda la ronda, vuelve a barajar automáticamente para una nueva partida
        this.mezclarJuegoActual();
      } else {
        this.indiceJuegoNuevo = siguiente;
      }
      this.cdr.detectChanges();
    }, 1400);
  }

  private async sumarPuntos(cantidad: number): Promise<void> {
    this.puntosSesion += cantidad;
    const progEco = Number(localStorage.getItem('apilando_progreso_eco') || 0);
    const nuevoProgEco = Math.min(21, progEco + 1);
    localStorage.setItem('apilando_progreso_eco', String(nuevoProgEco));

    const porcentajeAmbiente = Math.min(100, Math.round((nuevoProgEco / 21) * 100));
    localStorage.setItem('apilando_progreso_ambiente', String(porcentajeAmbiente));

    const actualizado = await this.firebaseService.registrarActividadCompletada(
      cantidad,
      {
        progresoEco: nuevoProgEco,
        manualidadesCompletadas: Array.from(this.manualidadesCompletadas)
      } as any,
      'Ambiente'
    );

    if (actualizado) {
      this.puntosTotales = Number(actualizado.puntos ?? this.puntosTotales);
      if (actualizado.racha !== undefined) {
        this.diasRacha = Number(actualizado.racha);
      }
    } else {
      this.puntosTotales = await this.firebaseService.sumarPuntos(cantidad);
    }

    this.cdr.detectChanges();
  }

  private lanzarConfeti(): void {
    const confettiFn = (window as any).confetti;
    if (typeof confettiFn === 'function') {
      confettiFn({
        particleCount: 75,
        spread: 65,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#10b981', '#facc15', '#38bdf8']
      });
    }
  }

  volverAlPanel(): void {
    this.router.navigate(['/panel']);
  }
}
