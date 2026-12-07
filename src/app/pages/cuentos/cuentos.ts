import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FirebaseService } from '../../services/firebase.service';

export type CategoriaLectura = 'Cuentos' | 'Fábulas' | 'Poemas' | 'Leyendas';
export type NivelEdad = '6-7' | '8-9' | '10-12';

export interface PreguntaLectura {
  pregunta: string;
  opciones: string[];
  correcta: number;
}

export interface LecturaItem {
  id: string;
  titulo: string;
  categoria: CategoriaLectura;
  imagenUrl: string;
  resumen: string;
  introduccion: string;
  nudo: string;
  desenlace: string;
  moraleja: string;
  versosPoema?: string[];
  quiz: PreguntaLectura[];
}

@Component({
  selector: 'app-cuentos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './cuentos.html',
  styleUrl: './cuentos.css'
})
export class Cuentos implements OnInit, OnDestroy {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private cdr = inject(ChangeDetectorRef);
  private subs: Subscription[] = [];

  puntos: number = 0;
  diasRacha: number = 0;
  edadNino: number = 7;
  nivelSeleccionado: NivelEdad = '6-7';
  lecturasCompletadasIds: string[] = [];

  categoriaActiva: 'Todas' | CategoriaLectura = 'Todas';
  lecturaActiva: LecturaItem | null = null;
  parrafosActivos: string[] = [];
  tamanoFuentePx: number = 18;
  leyendoEnVozAlta: boolean = false;
  mensajeBloqueoLeyendas: string = '';

  respuestasUsuario: Record<number, number> = {};
  quizEnviado: boolean = false;
  aciertosQuiz: number = 0;

  catalogoLecturas: LecturaItem[] = [
    // ==================== 10 CUENTOS (7 PREGUNTAS C/U) ====================
    {
      id: 'c1',
      titulo: 'Los Tres Cerditos',
      categoria: 'Cuentos',
      imagenUrl: 'los tres cerditos.png',
      resumen: 'Tres hermanos construyen sus casas con distintos materiales y descubren el valor del esfuerzo.',
      introduccion: 'Había una vez tres hermanos cerditos que decidieron construir sus propias casas en el claro de un bosque frondoso para protegerse del frío y del astuto lobo feroz.',
      nudo: 'El cerdito menor levantó su cabaña con paja en una sola tarde para irse a jugar; el hermano mediano usó tablas de madera; mientras que el hermano mayor trabajó con paciencia colocando ladrillos resistentes y cemento firme.',
      desenlace: 'Cuando llegó el lobo hambriento, derribó con un soplido la casa de paja y con dos la de madera, pero al soplar frente a la casa de ladrillos no logró mover ni una sola piedra y terminó huyendo lejos del bosque.',
      moraleja: 'El trabajo bien hecho, la constancia y la dedicación siempre nos brindan seguridad y tranquilidad.',
      quiz: [
        { pregunta: '¿De qué material construyó su casa el cerdito menor?', opciones: ['De ladrillos', 'De paja', 'De piedra'], correcta: 1 },
        { pregunta: '¿Qué material utilizó el hermano mediano?', opciones: ['Tablas de madera', 'Hojas secas', 'Barro'], correcta: 0 },
        { pregunta: '¿Cuál de las tres casas resistió los soplidos del lobo?', opciones: ['La de paja', 'La de madera', 'La de ladrillos'], correcta: 2 },
        { pregunta: '¿Por qué el cerdito menor terminó su casa tan rápido?', opciones: ['Porque quería irse a jugar pronto', 'Porque tenía muchas herramientas', 'Porque le ayudó el lobo'], correcta: 0 },
        { pregunta: '¿Qué enseñanza principal deja esta historia?', opciones: ['Que el esfuerzo y la paciencia valen la pena', 'Que es mejor no construir casas', 'Que el lobo era amistoso'], correcta: 0 },
        { pregunta: '¿Dónde decidieron construir sus casas los tres hermanos?', opciones: ['En el claro de un bosque frondoso', 'En una playa', 'En una cueva'], correcta: 0 },
        { pregunta: '¿Qué hizo el lobo al no poder derribar la casa de ladrillos?', opciones: ['Terminó huyendo lejos del bosque', 'Se quedó a dormir afuera', 'Construyó su propia casa'], correcta: 0 }
      ]
    },
    {
      id: 'c2',
      titulo: 'Hansel y Gretel',
      categoria: 'Cuentos',
      imagenUrl: 'hansel y gretel.png',
      resumen: 'Dos hermanos unidos usan su ingenio para superar dificultades en el bosque y volver a casa.',
      introduccion: 'Dos hermanos muy unidos llamados Hansel y Gretel vivían junto al bosque y siempre se cuidaban mutuamente ante cualquier dificultad.',
      nudo: 'Al perder el camino de regreso entre los árboles altos, encontraron una casita hecha de pan de jengibre y caramelos habitada por una bruja malvada que quiso atraparlos.',
      desenlace: 'Manteniendo la calma y trabajando en equipo, Gretel logró liberar a Hansel y ambos encontraron el sendero de vuelta para abrazar nuevamente a su padre.',
      moraleja: 'La unión entre hermanos y mantener la calma frente a los problemas nos ayuda a superarlos.',
      quiz: [
        { pregunta: '¿Cómo era la relación entre Hansel y Gretel?', opciones: ['Muy unidos y solidarios', 'Siempre discutían', 'No se conocían'], correcta: 0 },
        { pregunta: '¿Dónde se perdieron los dos hermanos?', opciones: ['En una ciudad', 'Entre los árboles altos del bosque', 'En una playa'], correcta: 1 },
        { pregunta: '¿De qué estaba hecha la casita que encontraron?', opciones: ['De hielo', 'De pan de jengibre y caramelos', 'De barro'], correcta: 1 },
        { pregunta: '¿Quién vivía dentro de la casita de dulces?', opciones: ['Una bruja malvada', 'Un hada buena', 'Tres osos'], correcta: 0 },
        { pregunta: '¿Cómo lograron escapar y volver con su padre?', opciones: ['Manteniendo la calma y trabajando en equipo', 'Esperando a que lloviera', 'Durmiendo todo el día'], correcta: 0 },
        { pregunta: '¿Quién logró liberar a Hansel?', opciones: ['Su hermana Gretel', 'Un leñador', 'Un pájaro azul'], correcta: 0 },
        { pregunta: '¿A quién abrazaron al encontrar el sendero de vuelta?', opciones: ['A su padre', 'Al rey del bosque', 'A un pastor'], correcta: 0 }
      ]
    },
    {
      id: 'c3',
      titulo: 'El Baile en el Palacio',
      categoria: 'Cuentos',
      imagenUrl: 'el baile en el palacio.png',
      resumen: 'La bondad y la esperanza transforman la vida de una joven trabajadora durante una noche mágica.',
      introduccion: 'A pesar de realizar todas las tareas difíciles del hogar, una joven bondadosa conservaba siempre una sonrisa amable y trataba con cariño a los animalitos del jardín.',
      nudo: 'Cuando llegó la invitación al gran baile en el palacio, su hada madrina transformó una calabaza en carruaje y le obsequió zapatillas de cristal con la condición de regresar antes de las doce campanadas.',
      desenlace: 'Al sonar la medianoche dejó una zapatilla en la escalinata del palacio, gracias a la cual el príncipe recorrió el reino hasta encontrarla y reconocer su noble corazón.',
      moraleja: 'La bondad genuina y la esperanza siempre brillan más que cualquier apariencia.',
      quiz: [
        { pregunta: '¿Cómo trataba la joven a los animalitos del jardín?', opciones: ['Con cariño y amabilidad', 'Con indiferencia', 'Los asustaba'], correcta: 0 },
        { pregunta: '¿En qué transformó el hada madrina una calabaza?', opciones: ['En un vestido', 'En un carruaje', 'En un castillo'], correcta: 1 },
        { pregunta: '¿De qué material eran las zapatillas que recibió?', opciones: ['De cristal', 'De oro', 'De plata'], correcta: 0 },
        { pregunta: '¿A qué hora terminaba el encantamiento del hada?', opciones: ['A las doce de la noche', 'Al amanecer', 'A las seis de la tarde'], correcta: 0 },
        { pregunta: '¿Qué objeto dejó en la escalinata al salir del palacio?', opciones: ['Un guante de seda', 'Una zapatilla de cristal', 'Un abanico'], correcta: 1 },
        { pregunta: '¿Quién recorrió el reino buscando a la dueña de la zapatilla?', opciones: ['El príncipe', 'El guardia real', 'El cochero'], correcta: 0 },
        { pregunta: '¿Qué cualidad brilla más que cualquier apariencia según la moraleja?', opciones: ['La bondad genuina y la esperanza', 'La ropa elegante', 'Las joyas'], correcta: 0 }
      ]
    },
    {
      id: 'c4',
      titulo: 'Caperucita Roja',
      categoria: 'Cuentos',
      imagenUrl: 'caperucita roja.png',
      resumen: 'Una niña atraviesa el bosque para llevar alimentos a su abuela y aprende a no confiar en extraños.',
      introduccion: 'En una aldea rodeada de pinos vivía una niña muy querida a quien todos llamaban Caperucita Roja por la hermosa capa que le había tejido su abuelita.',
      nudo: 'Un día su mamá le pidió llevar una cesta con pan y miel a casa de la abuela, advirtiéndole que no se desviara del sendero; sin embargo, un lobo astuto la distrajo hablándole de flores silvestres para adelantarse a la cabaña.',
      desenlace: 'Gracias a la rápida ayuda de un leñador atento que escuchó los ruidos en la cabaña, Caperucita y su abuela quedaron a salvo y celebraron juntas compartiendo la merienda.',
      moraleja: 'Escuchar los consejos de quienes nos cuidan y no hablar con desconocidos nos mantiene protegidos.',
      quiz: [
        { pregunta: '¿Quién le había tejido su capa a Caperucita Roja?', opciones: ['Su abuelita', 'Su vecina', 'Un sastre'], correcta: 0 },
        { pregunta: '¿Qué llevaba Caperucita dentro de su cesta?', opciones: ['Libros de historia', 'Pan y miel para su abuela', 'Juguetes de madera'], correcta: 1 },
        { pregunta: '¿Qué consejo le dio su mamá antes de salir?', opciones: ['Que corriera muy rápido', 'Que no se desviara del sendero', 'Que cortara muchas flores'], correcta: 1 },
        { pregunta: '¿Cómo distrajo el lobo a Caperucita en el bosque?', opciones: ['Hablándole de flores silvestres', 'Cantando una canción', 'Pidiéndole ayuda con una piedra'], correcta: 0 },
        { pregunta: '¿Quién acudió a ayudar a Caperucita y a su abuela?', opciones: ['Un leñador atento', 'Un marinero', 'Un panadero'], correcta: 0 },
        { pregunta: '¿De qué árboles estaba rodeada la aldea de Caperucita?', opciones: ['De pinos', 'De palmeras', 'De cactus'], correcta: 0 },
        { pregunta: '¿Qué hicieron Caperucita y su abuela al quedar a salvo?', opciones: ['Celebraron juntas compartiendo la merienda', 'Se mudaron a la ciudad', 'Salieron a buscar al lobo'], correcta: 0 }
      ]
    },
    {
      id: 'c5',
      titulo: 'El Patito Feo',
      categoria: 'Cuentos',
      imagenUrl: 'el patito feo.png',
      resumen: 'Una pequeña ave rechazada por ser diferente descubre al crecer que es un majestuoso cisne.',
      introduccion: 'Junto a un estanque cristalino nacieron varios patitos amarillos, pero el último cascarón tardó más en abrirse y de él salió un polluelo grande, gris y de cuello largo.',
      nudo: 'Al verse distinto a sus hermanos, muchos animales de la granja se burlaban de él, por lo que emprendió un largo viaje a través de lagunas y estaciones buscando un lugar donde fuera aceptado.',
      desenlace: 'Al llegar la primavera, vio su reflejo en el agua tranquila y descubrió con emoción que se había transformado en un hermoso cisne blanco, rodeado de compañeros que lo recibieron con alegría.',
      moraleja: 'Cada persona tiene su propio tiempo para florecer; nuestras diferencias nos hacen únicos y especiales.',
      quiz: [
        { pregunta: '¿Cómo era el polluelo que salió del último cascarón?', opciones: ['Pequeño y azul', 'Grande, gris y de cuello largo', 'Con plumas rojas'], correcta: 1 },
        { pregunta: '¿Por qué decidió irse de la granja?', opciones: ['Porque quería conocer el mar', 'Porque se burlaban de él por ser diferente', 'Porque no había comida'], correcta: 1 },
        { pregunta: '¿En qué estación del año descubrió su verdadera apariencia?', opciones: ['En invierno', 'En primavera', 'En otoño'], correcta: 1 },
        { pregunta: '¿En qué ave se transformó al crecer?', opciones: ['En un águila', 'En un cisne blanco', 'En un flamenco'], correcta: 1 },
        { pregunta: '¿Dónde vio su reflejo al final del cuento?', opciones: ['En un espejo', 'En el agua tranquila del estanque', 'En una ventana'], correcta: 1 },
        { pregunta: '¿De qué color eran los primeros patitos que nacieron?', opciones: ['Amarillos', 'Negros', 'Verdes'], correcta: 0 },
        { pregunta: '¿Cómo lo recibieron los demás cisnes al final?', opciones: ['Con alegría', 'Con indiferencia', 'Con enojo'], correcta: 0 }
      ]
    },
    {
      id: 'c6',
      titulo: 'Don Quijote de la Mancha',
      categoria: 'Cuentos',
      imagenUrl: 'don quijote de la mancha.png',
      resumen: 'Un caballero soñador recorre los caminos junto a su fiel amigo Sancho Panza defendiendo la justicia.',
      introduccion: 'En un lugar de La Mancha vivía un hidalgo apasionado por los libros de caballería que decidió salir a recorrer el mundo en su caballo Rocinante para ayudar a los más necesitados.',
      nudo: 'Acompañado por su leal escudero Sancho Panza, su enorme imaginación lo llevó a confundir grandes molinos de viento con gigantes de largos brazos en medio de las llanuras.',
      desenlace: 'Aunque sufrió caídas y divertidos enredos, Don Quijote nunca perdió su noble ideal de defender la justicia, la amistad y los sueños generosos.',
      moraleja: 'Los ideales nobles y la amistad leal hacen que cada aventura valga la pena.',
      quiz: [
        { pregunta: '¿Cómo se llamaba el caballo de Don Quijote?', opciones: ['Rocinante', 'Babieca', 'Pegaso'], correcta: 0 },
        { pregunta: '¿Quién acompañaba a Don Quijote como su fiel escudero?', opciones: ['Sancho Panza', 'Gulliver', 'Guillermo Tell'], correcta: 0 },
        { pregunta: '¿Con qué confundió Don Quijote los molinos de viento?', opciones: ['Con dragones', 'Con gigantes de largos brazos', 'Con barcos'], correcta: 1 },
        { pregunta: '¿Qué le gustaba leer mucho a Don Quijote?', opciones: ['Libros de caballería', 'Recetas de cocina', 'Mapas del mar'], correcta: 0 },
        { pregunta: '¿Qué valores defendía siempre Don Quijote?', opciones: ['La justicia y la amistad', 'El egoísmo', 'La pereza'], correcta: 0 },
        { pregunta: '¿En qué región vivía este hidalgo soñador?', opciones: ['En La Mancha', 'En los Alpes', 'En Londres'], correcta: 0 },
        { pregunta: '¿Para qué decidió salir a recorrer el mundo?', opciones: ['Para ayudar a los más necesitados', 'Para buscar oro', 'Para comprar molinos'], correcta: 0 }
      ]
    },
    {
      id: 'c7',
      titulo: 'El Flautista de Hamelin',
      categoria: 'Cuentos',
      imagenUrl: 'el flautista de hamelin.png',
      resumen: 'Un músico misterioso libra a una ciudad de una plaga y enseña la importancia de cumplir las promesas.',
      introduccion: 'La hermosa ciudad de Hamelín sufría una invasión de ratones que entraban en todas las despensas sin que nadie supiera cómo alejarlos.',
      nudo: 'Un joven vestido con ropa de colores ofreció resolver el problema tocando una melodía mágica con su flauta a cambio de una recompensa, pero cuando cumplió su parte los gobernantes se negaron a pagarle lo acordado.',
      desenlace: 'Tras darles una valiosa lección sobre el valor de la palabra dada, los habitantes comprendieron que cumplir las promesas es esencial para vivir en armonía.',
      moraleja: 'Las promesas hechas con honor siempre deben cumplirse con gratitud y justicia.',
      quiz: [
        { pregunta: '¿Qué problema sufría la ciudad de Hamelín?', opciones: ['Una sequía', 'Una invasión de ratones', 'Una tormenta de nieve'], correcta: 1 },
        { pregunta: '¿Qué instrumento tocaba el joven visitante?', opciones: ['Un violín', 'Una flauta', 'Un tambor'], correcta: 1 },
        { pregunta: '¿Qué hicieron los gobernantes después de que el flautista ayudó a la ciudad?', opciones: ['Se negaron a pagarle la recompensa acordada', 'Le regalaron un castillo', 'Hicieron una fiesta'], correcta: 0 },
        { pregunta: '¿Qué lección aprendieron los habitantes de Hamelín?', opciones: ['Que las promesas siempre deben cumplirse', 'Que los ratones son mascotas', 'Que no hay que escuchar música'], correcta: 0 },
        { pregunta: '¿Cómo vestía el flautista al llegar a la ciudad?', opciones: ['Con ropa de colores', 'Con armadura de hierro', 'Todo de negro'], correcta: 0 },
        { pregunta: '¿Dónde entraban los ratones antes de llegar el flautista?', opciones: ['En todas las despensas', 'Solo en el río', 'En los barcos'], correcta: 0 },
        { pregunta: '¿Qué se necesita para vivir en armonía según el desenlace?', opciones: ['Cumplir las promesas con honor', 'Tener muchas flautas', 'No hacer tratos'], correcta: 0 }
      ]
    },
    {
      id: 'c8',
      titulo: 'Heidi en los Alpes',
      categoria: 'Cuentos',
      imagenUrl: 'heidi en los alpes.png',
      resumen: 'Una niña alegre llena de cariño la cabaña de su abuelo en las montañas nevadas.',
      introduccion: 'Heidi subió a vivir con su abuelo a una acogedora cabaña en lo alto de los Alpes suizos, rodeada de pinos, flores silvestres y aire puro.',
      nudo: 'Con su sonrisa sincera y su amor por las cabritas y las montañas, ablandó el corazón serio de su abuelo y ayudó a su amiga Clara a recuperar la alegría y la fuerza.',
      desenlace: 'Entre cumbres soleadas y praderas verdes, Heidi demostró que la amistad y el contacto con la naturaleza sanan el espíritu.',
      moraleja: 'La alegría sencilla, el amor a la naturaleza y la amistad transforman vidas.',
      quiz: [
        { pregunta: '¿Dónde vivía el abuelo de Heidi?', opciones: ['Junto a la playa', 'En lo alto de los Alpes suizos', 'En una gran ciudad'], correcta: 1 },
        { pregunta: '¿Qué animales cuidaba Heidi en las montañas?', opciones: ['Cabritas', 'Ovejas negras', 'Caballos'], correcta: 0 },
        { pregunta: '¿Cómo se llamaba la amiga a quien Heidi ayudó con su cariño?', opciones: ['Clara', 'Sofía', 'Elena'], correcta: 0 },
        { pregunta: '¿Cómo cambió el carácter del abuelo gracias a Heidi?', opciones: ['Se volvió más amable y cariñoso', 'Se fue de viaje', 'Se mudó a la ciudad'], correcta: 0 },
        { pregunta: '¿Qué valores destaca la historia de Heidi?', opciones: ['El amor a la naturaleza y la amistad sincera', 'El lujo y la riqueza', 'El miedo a las montañas'], correcta: 0 },
        { pregunta: '¿De qué estaba rodeada la cabaña del abuelo?', opciones: ['De pinos, flores silvestres y aire puro', 'De edificios altos', 'De dunas de arena'], correcta: 0 },
        { pregunta: '¿Qué logró recuperar Clara gracias al cariño de Heidi y las montañas?', opciones: ['La alegría y la fuerza', 'Un tesoro perdido', 'Un barco'], correcta: 0 }
      ]
    },
    {
      id: 'c9',
      titulo: 'Guillermo Tell',
      categoria: 'Cuentos',
      imagenUrl: 'guillermo tell.png',
      resumen: 'La valentía y serenidad de un padre arquero inspiran la libertad de todo un pueblo.',
      introduccion: 'En las montañas de Suiza vivía Guillermo Tell, un hombre justo, valiente y reconocido como el mejor arquero de toda la comarca.',
      nudo: 'Un gobernador injusto lo obligó a realizar una prueba difícil para defender su dignidad; manteniendo una calma admirable y confiando en su pulso firme, Guillermo superó el reto sin dudar.',
      desenlace: 'Su valentía inspiró a los habitantes de las aldeas vecinas a unirse pacíficamente para defender su libertad y justicia.',
      moraleja: 'La serenidad, la valentía y el amor por la familia nos ayudan a superar pruebas difíciles.',
      quiz: [
        { pregunta: '¿En qué habilidad destacaba Guillermo Tell?', opciones: ['Era un gran arquero', 'Era un famoso pintor', 'Era marinero'], correcta: 0 },
        { pregunta: '¿En qué país ocurre la historia de Guillermo Tell?', opciones: ['En Suiza', 'En Egipto', 'En Japón'], correcta: 0 },
        { pregunta: '¿Qué cualidad permitió a Guillermo superar la difícil prueba?', opciones: ['Su serenidad y pulso firme', 'La suerte', 'La ayuda de un mago'], correcta: 0 },
        { pregunta: '¿Qué inspiró su valentía en los habitantes de las aldeas?', opciones: ['Unirse para defender su libertad y justicia', 'Mudarse lejos', 'Dejar de trabajar'], correcta: 0 },
        { pregunta: '¿Qué enseñanza transmite este relato?', opciones: ['Que la calma y el valor vencen la injusticia', 'Que es mejor rendirse', 'Que las montañas son peligrosas'], correcta: 0 },
        { pregunta: '¿Quién lo obligó a realizar la prueba difícil?', opciones: ['Un gobernador injusto', 'Su mejor amigo', 'Un viajero'], correcta: 0 },
        { pregunta: '¿De qué forma se unieron los habitantes de las aldeas vecinas?', opciones: ['Pacíficamente', 'Con peleas', 'Huyendo al mar'], correcta: 0 }
      ]
    },
    {
      id: 'c10',
      titulo: 'El Principito y la Rosa',
      categoria: 'Cuentos',
      imagenUrl: 'el principito y la rosa.png',
      resumen: 'Un pequeño viajero de otro planeta descubre que lo esencial es invisible a los ojos.',
      introduccion: 'En un diminuto asteroide llamado B-612 vivía un niño de cabellos dorados que cuidaba sus volcanes y regaba cada mañana una hermosa rosa única en su planeta.',
      nudo: 'Tras visitar varios planetas y conocer a un sabio zorro en la Tierra, el Principito comprendió que el tiempo y el cariño que dedicamos a nuestra rosa es lo que la hace verdaderamente especial.',
      desenlace: 'Con esa valiosa lección guardada en el corazón, miró las estrellas sabiendo que los lazos de amistad permanecen para siempre.',
      moraleja: 'Solo se ve bien con el corazón; lo esencial es invisible a los ojos.',
      quiz: [
        { pregunta: '¿Cómo se llamaba el asteroide donde vivía el Principito?', opciones: ['B-612', 'Marte', 'Saturno'], correcta: 0 },
        { pregunta: '¿Qué flor cuidaba con tanto esmero el Principito?', opciones: ['Una rosa', 'Un girasol', 'Un clavel'], correcta: 0 },
        { pregunta: '¿Qué animal sabio le enseñó el secreto de la amistad en la Tierra?', opciones: ['Un zorro', 'Un león', 'Un águila'], correcta: 0 },
        { pregunta: '¿Qué hace que la rosa sea tan especial para el Principito?', opciones: ['El tiempo y el cariño que le dedicó', 'Su tamaño gigante', 'Que era de oro'], correcta: 0 },
        { pregunta: '¿Cuál es la frase más famosa de esta historia?', opciones: ['Lo esencial es invisible a los ojos', 'El oro lo compra todo', 'Nadie necesita amigos'], correcta: 0 },
        { pregunta: '¿Qué cuidaba el Principito en su asteroide además de la rosa?', opciones: ['Sus volcanes', 'Un bosque de pinos', 'Un castillo'], correcta: 0 },
        { pregunta: '¿Cómo se ve bien según la enseñanza del zorro?', opciones: ['Con el corazón', 'Con binoculares', 'Con lupa'], correcta: 0 }
      ]
    },

    // ==================== 10 FÁBULAS (7 PREGUNTAS C/U) ====================
    {
      id: 'f1',
      titulo: 'La Tortuga y la Liebre',
      categoria: 'Fábulas',
      imagenUrl: 'la tortuga y la liebre.png',
      resumen: 'La constancia silenciosa de una tortuga supera la arrogancia de una liebre veloz.',
      introduccion: 'En una pradera verde, una liebre presumía ante todos los animales de ser la corredora más rápida del bosque y se burlaba del paso lento de la tortuga.',
      nudo: 'Cansada de las burlas, la tortuga aceptó competir en una carrera hasta el roble lejano; la liebre salió disparada y, sintiéndose ganadora, se acostó a dormir una siesta bajo un árbol.',
      desenlace: 'Mientras la liebre dormía confiada, la tortuga avanzó paso a paso sin detenerse jamás hasta cruzar la meta entre los aplausos de todo el bosque.',
      moraleja: 'La constancia y la humildad llegan más lejos que el talento acompañado de arrogancia.',
      quiz: [
        { pregunta: '¿De qué presumía la liebre ante los animales del bosque?', opciones: ['De ser la corredora más rápida', 'De cantar muy bonito', 'De tener la casa más grande'], correcta: 0 },
        { pregunta: '¿Hasta qué punto debían llegar en la carrera?', opciones: ['Hasta el río', 'Hasta el roble lejano', 'Hasta la montaña'], correcta: 1 },
        { pregunta: '¿Qué hizo la liebre a mitad del camino?', opciones: ['Se acostó a dormir una siesta', 'Ayudó a la tortuga', 'Se perdió en el bosque'], correcta: 0 },
        { pregunta: '¿Cómo logró ganar la tortuga?', opciones: ['Avanzando paso a paso sin detenerse', 'Usando una bicicleta', 'Tomando un atajo'], correcta: 0 },
        { pregunta: '¿Cuál es la moraleja de esta fábula?', opciones: ['La constancia vence a la arrogancia', 'Correr rápido siempre gana', 'Dormir en carreras es bueno'], correcta: 0 },
        { pregunta: '¿Por qué aceptó competir la tortuga?', opciones: ['Porque estaba cansada de las burlas', 'Porque quería ganar oro', 'Porque le gustaba dormir'], correcta: 0 },
        { pregunta: '¿Cómo reaccionaron los animales del bosque cuando cruzó la meta?', opciones: ['Con aplausos de alegría', 'Se fueron a dormir', 'Se enojaron'], correcta: 0 }
      ]
    },
    {
      id: 'f2',
      titulo: 'El León y el Ratón',
      categoria: 'Fábulas',
      imagenUrl: 'el leon y el raton.png',
      resumen: 'Un pequeño ratón devuelve un favor salvando al poderoso rey de la selva.',
      introduccion: 'Un pequeño ratón despertó accidentalmente a un enorme león que dormía bajo la sombra de una acacia, pero el león decidió perdonarle la vida y dejarlo marchar.',
      nudo: 'Días después, el león cayó atrapado en una gruesa red de cazadores y sus rugidos de auxilio resonaron por toda la sabana.',
      desenlace: 'El ratón acudió de inmediato y royó con paciencia cada cuerda de la red hasta liberar por completo al león, demostrando que la gratitud no entiende de tamaños.',
      moraleja: 'Ningún acto de bondad es pequeño; todos podemos ayudarnos sin importar nuestro tamaño.',
      quiz: [
        { pregunta: '¿Dónde dormía el león cuando el ratón lo despertó?', opciones: ['Bajo la sombra de una acacia', 'Dentro de una cueva', 'Junto a un río'], correcta: 0 },
        { pregunta: '¿Qué decidió hacer el león con el pequeño ratón?', opciones: ['Perdonarle la vida y dejarlo marchar', 'Encerrarlo', 'Rugirle muy fuerte'], correcta: 0 },
        { pregunta: '¿En qué trampa cayó atrapado el león días después?', opciones: ['En un pozo profundo', 'En una gruesa red de cazadores', 'En una jaula de hierro'], correcta: 1 },
        { pregunta: '¿Cómo liberó el ratón al león?', opciones: ['Llamando a los elefantes', 'Royendo con paciencia las cuerdas de la red', 'Buscando una llave'], correcta: 1 },
        { pregunta: '¿Qué nos enseña esta fábula?', opciones: ['Que todos podemos ayudar sin importar nuestro tamaño', 'Que los leones no duermen', 'Que los ratones viven en redes'], correcta: 0 },
        { pregunta: '¿Cómo supo el ratón que el león estaba en peligro?', opciones: ['Escuchó sus rugidos de auxilio en la sabana', 'Leyó un cartel', 'Se lo contó un ave'], correcta: 0 },
        { pregunta: '¿Qué valor demostró el ratón al regresar a salvar al león?', opciones: ['La gratitud', 'El orgullo', 'La pereza'], correcta: 0 }
      ]
    },
    {
      id: 'f3',
      titulo: 'La Cigarra y la Hormiga',
      categoria: 'Fábulas',
      imagenUrl: 'la cigarra y la hormiga.png',
      resumen: 'La previsión y el trabajo en verano aseguran alimento cuando llega el invierno.',
      introduccion: 'Durante todo el caluroso verano, una cigarra cantaba alegremente bajo el sol mientras observaba a una fila de hormigas cargar granos de trigo hacia su hormiguero.',
      nudo: 'Al llegar el frío invierno y cubrirse el campo de escarcha, la cigarra no encontró ni una migaja para comer y acudió tiritando a pedir ayuda a las hormigas.',
      desenlace: 'Las hormigas compartieron un poco de abrigo y alimento con ella, recordándole la importancia de equilibrar el juego con la preparación para el futuro.',
      moraleja: 'Hay tiempo para cantar y divertirse, y tiempo para trabajar y ser previsores.',
      quiz: [
        { pregunta: '¿Qué hacía la cigarra durante todo el verano?', opciones: ['Cantaba alegremente bajo el sol', 'Construía un refugio', 'Guardaba semillas'], correcta: 0 },
        { pregunta: '¿Qué cargaban las hormigas hacia su hormiguero?', opciones: ['Hojas secas', 'Granos de trigo', 'Piedras brillantes'], correcta: 1 },
        { pregunta: '¿Qué ocurrió cuando llegó el invierno?', opciones: ['El campo se cubrió de escarcha y no había comida', 'Salió más sol', 'Florecieron los árboles'], correcta: 0 },
        { pregunta: '¿Cómo reaccionaron las hormigas cuando la cigarra pidió ayuda?', opciones: ['Compartieron abrigo y alimento con ella', 'Cerraron la puerta', 'Se fueron de viaje'], correcta: 0 },
        { pregunta: '¿Qué valor destaca esta fábula?', opciones: ['La previsión y el trabajo responsable', 'Cantar sin descansar', 'Dormir todo el verano'], correcta: 0 },
        { pregunta: '¿Cómo llegó la cigarra al hormiguero en invierno?', opciones: ['Tiritando de frío y sin comida', 'Cantando y bailando', 'Cargando trigo'], correcta: 0 },
        { pregunta: '¿Qué debemos equilibrar según la moraleja?', opciones: ['La diversión con la preparación para el futuro', 'Solo dormir', 'No hablar con vecinos'], correcta: 0 }
      ]
    },
    {
      id: 'f4',
      titulo: 'El Pastorcito Mentiroso',
      categoria: 'Fábulas',
      imagenUrl: 'el pastorcito mentiroso.png',
      resumen: 'Quien engaña por diversión pierde la confianza de los demás cuando dice la verdad.',
      introduccion: 'Un joven pastor cuidaba su rebaño en la colina y, aburrido de pasar las tardes en silencio, decidió gastar una broma gritando que venía un lobo.',
      nudo: 'Los aldeanos subieron corriendo con palos para ayudarlo, pero solo encontraron al pastor riéndose; repitió la falsa alarma dos veces más hasta que nadie quiso creerle.',
      desenlace: 'Cuando un lobo apareció de verdad entre las ovejas, sus gritos de auxilio no fueron escuchados y el joven comprendió el daño de perder la confianza.',
      moraleja: 'La confianza es un tesoro frágil: si decimos mentiras, nadie nos creerá cuando digamos la verdad.',
      quiz: [
        { pregunta: '¿Qué animales cuidaba el joven pastor en la colina?', opciones: ['Un rebaño de ovejas', 'Un grupo de caballos', 'Unas gallinas'], correcta: 0 },
        { pregunta: '¿Por qué gritó la primera vez que venía un lobo?', opciones: ['Porque estaba aburrido y quiso gastar una broma', 'Porque vio una sombra', 'Porque se perdió'], correcta: 0 },
        { pregunta: '¿Qué hicieron los aldeanos las primeras veces?', opciones: ['Subieron corriendo con palos para ayudarlo', 'No le hicieron caso', 'Llamaron al rey'], correcta: 0 },
        { pregunta: '¿Por qué no subieron cuando apareció el lobo de verdad?', opciones: ['Porque creyeron que era otra mentira', 'Porque estaban durmiendo', 'Porque llovía fuerte'], correcta: 0 },
        { pregunta: '¿Cuál es la enseñanza principal de esta fábula?', opciones: ['Que mentir hace perder la confianza de los demás', 'Que los lobos son buenos', 'Que cuidar ovejas es aburrido'], correcta: 0 },
        { pregunta: '¿Qué encontraron los aldeanos al subir la primera vez?', opciones: ['Solo al pastor riéndose', 'A tres lobos', 'Un tesoro'], correcta: 0 },
        { pregunta: '¿Cómo describe la moraleja a la confianza?', opciones: ['Como un tesoro frágil', 'Como algo sin importancia', 'Como un juego'], correcta: 0 }
      ]
    },
    {
      id: 'f5',
      titulo: 'La Zorra y las Uvas',
      categoria: 'Fábulas',
      imagenUrl: 'la zorra y las uvas.png',
      resumen: 'Una zorra aprende a aceptar con sinceridad cuando algo está fuera de su alcance.',
      introduccion: 'Paseando por un viñedo soleado, una zorra hambrienta descubrió un racimo de uvas moradas y jugosas colgando de una parra muy alta.',
      nudo: 'Saltó una y otra vez con todas sus fuerzas intentando alcanzarlas, pero las uvas estaban demasiado arriba y terminó agotada.',
      desenlace: 'Para ocultar su frustración dijo en voz alta que seguramente estaban verdes, aunque en el fondo aprendió que es mejor aceptar nuestros límites con humildad.',
      moraleja: 'No desprecies aquello que no logras alcanzar; acepta los retos con humildad y sinceridad.',
      quiz: [
        { pregunta: '¿Dónde paseaba la zorra hambrienta?', opciones: ['Por un viñedo soleado', 'Por un desierto', 'Por una playa'], correcta: 0 },
        { pregunta: '¿Qué fruta colgaba de la parra alta?', opciones: ['Manzanas rojas', 'Un racimo de uvas moradas', 'Peras dulces'], correcta: 1 },
        { pregunta: '¿Por qué no pudo comer las uvas?', opciones: ['Porque estaban demasiado altas', 'Porque tenían espinas', 'Porque había un perro'], correcta: 0 },
        { pregunta: '¿Qué excusa dijo al marcharse?', opciones: ['Que no tenía hambre', 'Que seguramente estaban verdes', 'Que ya era de noche'], correcta: 1 },
        { pregunta: '¿Qué nos enseña esta fábula?', opciones: ['Aceptar nuestros límites con humildad y sinceridad', 'Que las uvas moradas son ácidas', 'Que nunca hay que saltar'], correcta: 0 },
        { pregunta: '¿Cómo quedó la zorra después de intentar saltar tantas veces?', opciones: ['Agotada', 'Con una cesta llena', 'Muy contenta'], correcta: 0 },
        { pregunta: '¿Para qué dijo en voz alta que estaban verdes?', opciones: ['Para ocultar su frustración', 'Porque las probó', 'Porque se lo dijo un pájaro'], correcta: 0 }
      ]
    },
    {
      id: 'f6',
      titulo: 'El Cuervo y el Zorro',
      categoria: 'Fábulas',
      imagenUrl: 'el cuervo y el zorro.png',
      resumen: 'Un cuervo aprende a no dejarse engañar por halagos falsos que buscan aprovecharse.',
      introduccion: 'Un cuervo posado en la rama alta de un árbol sostenía en su pico un delicioso trozo de queso listo para merendar.',
      nudo: 'Un zorro astuto pasó por debajo y comenzó a elogiar exageradamente la supuesta voz melodiosa del cuervo pidiéndole que cantara una canción.',
      desenlace: 'Vanidoso por los halagos, el cuervo abrió el pico para graznar y dejó caer el queso directo al suelo, comprendiendo que las adulaciones exageradas suelen esconder intenciones interesadas.',
      moraleja: 'No te dejes engañar por halagos falsos; valora tu propio criterio con prudencia.',
      quiz: [
        { pregunta: '¿Qué sostenía el cuervo en su pico?', opciones: ['Un trozo de queso', 'Una nuez', 'Una rama'], correcta: 0 },
        { pregunta: '¿Qué le pidió el zorro al cuervo para engañarlo?', opciones: ['Que cantara una canción', 'Que bajara a jugar', 'Que le diera una pluma'], correcta: 0 },
        { pregunta: '¿Qué ocurrió cuando el cuervo abrió el pico?', opciones: ['Se cayó el queso al suelo', 'Voló muy alto', 'Apareció otro pájaro'], correcta: 0 },
        { pregunta: '¿Por qué cayó en la trampa el cuervo?', opciones: ['Por vanidad ante los halagos exagerados', 'Porque tenía sueño', 'Porque hacía viento'], correcta: 0 },
        { pregunta: '¿Cuál es la moraleja de esta fábula?', opciones: ['Desconfiar de los halagos falsos', 'Cantar siempre con comida en el pico', 'Compartir todo con los zorros'], correcta: 0 },
        { pregunta: '¿Dónde estaba posado el cuervo al inicio?', opciones: ['En la rama alta de un árbol', 'En el suelo', 'Sobre una roca'], correcta: 0 },
        { pregunta: '¿Qué suelen esconder las adulaciones exageradas?', opciones: ['Intenciones interesadas', 'Regalos sorpresa', 'Amistad sincera'], correcta: 0 }
      ]
    },
    {
      id: 'f7',
      titulo: 'La Paloma y la Hormiga',
      categoria: 'Fábulas',
      imagenUrl: 'la paloma y la hormiga.png',
      resumen: 'Una paloma salva a una hormiga en el río y recibe su ayuda cuando más lo necesita.',
      introduccion: 'Una hormiga que bebía agua a la orilla de un arroyo resbaló en la corriente, pero una paloma compasiva le lanzó una hoja para que subiera a salvo.',
      nudo: 'Poco tiempo después, un cazador apuntó hacia la paloma mientras descansaba distraída en una rama.',
      desenlace: 'La hormiga vio el peligro, corrió hasta el pie del cazador y le dio un pequeño pellizco que lo hizo fallar, permitiendo que la paloma volara libre.',
      moraleja: 'La solidaridad siempre regresa: ayudar a otros crea lazos que nos protegen.',
      quiz: [
        { pregunta: '¿Qué le ocurrió a la hormiga a la orilla del arroyo?', opciones: ['Resbaló en la corriente de agua', 'Se quedó dormida', 'Perdió su comida'], correcta: 0 },
        { pregunta: '¿Con qué salvó la paloma a la hormiga?', opciones: ['Con una hoja de árbol', 'Con una cuerda', 'Con una piedra'], correcta: 0 },
        { pregunta: '¿Qué peligro amenazó días después a la paloma?', opciones: ['Un cazador que le apuntaba', 'Una tormenta de nieve', 'Un gato'], correcta: 0 },
        { pregunta: '¿Cómo ayudó la hormiga a la paloma?', opciones: ['Pellizcando el pie del cazador para que fallara', 'Cantando muy fuerte', 'Llamando al viento'], correcta: 0 },
        { pregunta: '¿Qué valor principal enseña esta fábula?', opciones: ['La solidaridad y el agradecimiento', 'El orgullo', 'La competencia'], correcta: 0 },
        { pregunta: '¿Qué hacía la paloma cuando el cazador se acercó?', opciones: ['Descansaba distraída en una rama', 'Bebía agua del arroyo', 'Buscaba comida'], correcta: 0 },
        { pregunta: '¿Qué logró la paloma gracias al aviso de la hormiga?', opciones: ['Volar libre y ponerse a salvo', 'Atrapar al cazador', 'Hacer un nido'], correcta: 0 }
      ]
    },
    {
      id: 'f8',
      titulo: 'El Ratón de Campo y el de Ciudad',
      categoria: 'Fábulas',
      imagenUrl: 'el raton de campo y el de ciudad.png',
      resumen: 'Dos primos comparan la vida sencilla y tranquila del campo con el bullicio de la ciudad.',
      introduccion: 'Un ratón de campo recibió con cariño a su primo de la ciudad ofreciéndole semillas, nueces y agua fresca de manantial.',
      nudo: 'Al devolverle la visita en una elegante casa urbana, disfrutaron de quesos y pasteles, pero tuvieron que huir asustados varias veces ante gatos y ruidos ensordecedores.',
      desenlace: 'El ratón de campo regresó feliz a su madriguera comprendiendo que la paz y la tranquilidad valen más que cualquier lujo.',
      moraleja: 'Vale más una vida sencilla en paz que grandes lujos llenos de sobresaltos.',
      quiz: [
        { pregunta: '¿Qué alimento ofreció el ratón de campo a su primo?', opciones: ['Pasteles y chocolate', 'Semillas, nueces y agua de manantial', 'Queso azul'], correcta: 1 },
        { pregunta: '¿Qué comieron en la elegante casa de la ciudad?', opciones: ['Quesos y pasteles', 'Solo raíces', 'Frutas del bosque'], correcta: 0 },
        { pregunta: '¿Qué peligros los obligaron a huir en la ciudad?', opciones: ['Gatos y ruidos ensordecedores', 'La lluvia', 'Otros ratones'], correcta: 0 },
        { pregunta: '¿Qué decidió hacer finalmente el ratón de campo?', opciones: ['Quedarse a vivir en la ciudad', 'Regresar feliz a su tranquila madriguera', 'Viajar en tren'], correcta: 1 },
        { pregunta: '¿Cuál es la moraleja de esta historia?', opciones: ['Vale más una vida sencilla en paz que lujos con sobresaltos', 'La ciudad siempre es mejor', 'Los ratones no comen queso'], correcta: 0 },
        { pregunta: '¿Qué parentesco tenían los dos ratones protagonistas?', opciones: ['Eran primos', 'Eran vecinos', 'No se conocían'], correcta: 0 },
        { pregunta: '¿De dónde era el agua que ofreció el ratón de campo?', opciones: ['De manantial fresco', 'De botella', 'De mar'], correcta: 0 }
      ]
    },
    {
      id: 'f9',
      titulo: 'La Gallina de los Huevos de Oro',
      categoria: 'Fábulas',
      imagenUrl: 'la gallina de los huevos de oro.png',
      resumen: 'La codicia lleva a perder lo que se tiene cuando se quiere todo de inmediato.',
      introduccion: 'Una pareja de granjeros descubrió con asombro que una de sus gallinas ponía cada mañana un huevo brillante de oro puro.',
      nudo: 'En lugar de agradecer aquel regalo diario y administrarlo con sabiduría, la codicia los llevó a pensar que dentro de la gallina habría una mina entera.',
      desenlace: 'Al abrirla descubrieron que era igual a cualquier otra gallina y perdieron para siempre el tesoro que recibían día tras día.',
      moraleja: 'La codicia nos hace perder lo que ya tenemos; agradece y cuida cada logro diario.',
      quiz: [
        { pregunta: '¿Con qué frecuencia ponía un huevo de oro la gallina?', opciones: ['Cada mañana', 'Una vez al año', 'Cada semana'], correcta: 0 },
        { pregunta: '¿Qué pensaron los granjeros que había dentro de la gallina?', opciones: ['Una mina entera de oro', 'Muchas plumas', 'Semillas mágicas'], correcta: 0 },
        { pregunta: '¿Qué defecto los llevó a tomar una mala decisión?', opciones: ['La codicia', 'La pereza', 'El miedo'], correcta: 0 },
        { pregunta: '¿Qué ocurrió al final de la fábula?', opciones: ['Perdieron para siempre su tesoro diario', 'Encontraron más gallinas de oro', 'Se mudaron a un palacio'], correcta: 0 },
        { pregunta: '¿Qué enseñanza deja esta fábula?', opciones: ['Agradecer y cuidar lo que tenemos sin codicia', 'Querer todo de inmediato', 'No tener gallinas'], correcta: 0 },
        { pregunta: '¿De qué material eran los huevos especiales de la gallina?', opciones: ['De oro puro', 'De plata', 'De cristal'], correcta: 0 },
        { pregunta: '¿Cómo debieron administrar el regalo diario según el relato?', opciones: ['Con gratitud y sabiduría', 'Con prisa', 'Sin cuidado'], correcta: 0 }
      ]
    },
    {
      id: 'f10',
      titulo: 'El Congreso de los Ratones',
      categoria: 'Fábulas',
      imagenUrl: 'el congreso de los ratones.png',
      resumen: 'Es muy fácil proponer grandes ideas, pero el verdadero mérito está en llevarlas a cabo.',
      introduccion: 'Preocupados por las visitas silenciosas del gato de la casa, los ratones convocaron una asamblea general para buscar una solución definitiva.',
      nudo: 'Un ratón joven propuso colgarle un cascabel al cuello del gato para oírlo desde lejos; todos aplaudieron emocionados hasta que un ratón anciano preguntó quién se atrevería a ponérselo.',
      desenlace: 'Ante el silencio general, los ratones aprendieron que las buenas ideas necesitan planes realistas y valentía para ejecutarse.',
      moraleja: 'Hablar y proponer es sencillo; el verdadero valor está en saber llevar las ideas a la práctica.',
      quiz: [
        { pregunta: '¿Para qué se reunieron los ratones en asamblea?', opciones: ['Para buscar cómo protegerse del gato', 'Para repartir queso', 'Para elegir un rey'], correcta: 0 },
        { pregunta: '¿Qué propuso colgarle al gato el ratón joven?', opciones: ['Un cascabel', 'Un listón azul', 'Una campana grande'], correcta: 0 },
        { pregunta: '¿Qué pregunta hizo el ratón anciano tras los aplausos?', opciones: ['Quién se atrevería a ponerle el cascabel al gato', 'Dónde comprarían el cascabel', 'De qué color era el gato'], correcta: 0 },
        { pregunta: '¿Cómo reaccionaron los demás ratones ante la pregunta?', opciones: ['Guardaron silencio porque nadie se atrevía', 'Salieron corriendo a hacerlo', 'Se pusieron a bailar'], correcta: 0 },
        { pregunta: '¿Qué enseñanza deja esta fábula?', opciones: ['Que es más fácil proponer ideas que llevarlas a cabo', 'Que los cascabeles no suenan', 'Que los gatos usan collares'], correcta: 0 },
        { pregunta: '¿Para qué serviría el cascabel según la propuesta?', opciones: ['Para oír acercarse al gato desde lejos', 'Para adornarlo', 'Para despertarlo'], correcta: 0 },
        { pregunta: '¿Qué necesitan las buenas ideas para funcionar según el desenlace?', opciones: ['Planes realistas y valentía para ejecutarse', 'Solo aplausos', 'Mucha suerte'], correcta: 0 }
      ]
    },

    // ==================== 10 POEMAS (7 PREGUNTAS C/U) ====================
    {
      id: 'p1',
      titulo: 'Los maderos de San Juan - José Rosas Moreno (1874)',
      categoria: 'Poemas',
      imagenUrl: 'los maderos de san juan.png',
      resumen: 'Ronda tradicional mexicana llena de ritmo y alegría infantil.',
      introduccion: 'Clásico poema infantil de José Rosas Moreno que acompaña los juegos tradicionales en familia.',
      nudo: 'El ritmo de los maderos invita a mecerse y cantar con entusiasmo.',
      desenlace: 'Una joya de la poesía infantil mexicana transmitida de generación en generación.',
      moraleja: 'La música de las palabras y el juego compartido alegran el corazón.',
      versosPoema: [
        'Aserrín, aserrán,\nlos maderos de San Juan,\npiden pan, no les dan,\npiden huesos y les dan queso.',
        'Los de Roque alfandoque,\nlos de Rique alfeñique,\nlos de Triqui, triqui, tran,\ncantan juntos sin parar.',
        'Con el ritmo de la ronda\nvan saltando con placer,\ncomo barcas en la onda\nal llegar el amanecer.',
        'Aserrín, aserrán,\nlos maderos de San Juan,\ncon cariño y alegría\nnos ponemos a cantar.'
      ],
      quiz: [
        { pregunta: '¿Quién escribió este poema tradicional en 1874?', opciones: ['José Rosas Moreno', 'Amado Nervo', 'Octavio Paz'], correcta: 0 },
        { pregunta: '¿Qué piden los maderos en la primera estrofa?', opciones: ['Pan y huesos', 'Agua y leche', 'Frutas y flores'], correcta: 0 },
        { pregunta: '¿Qué les dan cuando piden huesos?', opciones: ['Queso', 'Miel', 'Dulces'], correcta: 0 },
        { pregunta: '¿A qué se comparan los niños saltando en la ronda?', opciones: ['A barcas en la onda', 'A nubes blancas', 'A pájaros azules'], correcta: 0 },
        { pregunta: '¿Con qué sentimiento se ponen a cantar al final?', opciones: ['Con cariño y alegría', 'Con prisa', 'Con sueño'], correcta: 0 },
        { pregunta: '¿Qué palabra rima con "San Juan" en la primera estrofa?', opciones: ['Dan', 'Queso', 'Huesos'], correcta: 0 },
        { pregunta: '¿En qué momento del día saltan como barcas en la onda?', opciones: ['Al llegar el amanecer', 'A medianoche', 'Al atardecer'], correcta: 0 }
      ]
    },
    {
      id: 'p2',
      titulo: 'El niño y el trompo - Amado Nervo (1905)',
      categoria: 'Poemas',
      imagenUrl: 'el nino y el trompo.png',
      resumen: 'Versos sobre el giro mágico de un trompo de madera en manos de un niño curioso.',
      introduccion: 'Amado Nervo retrata con ternura el asombro de ver bailar un trompo sobre el suelo.',
      nudo: 'Al girar veloz parece quedarse dormido en equilibrio perfecto.',
      desenlace: 'El juego sencillo despierta la imaginación sobre el movimiento del mundo.',
      moraleja: 'En los juguetes tradicionales se esconde la maravilla de observar y aprender.',
      versosPoema: [
        'Gira que gira el trompo\nsobre su punta de acero,\nbailando alegre en el patio\ncomo un lucero ligero.',
        'Cuando la cuerda lo lanza\ncon impulso juguetón,\ndibuja círculos mágicos\nal compás de una canción.',
        'Parece que está dormido\nde tan quieto al girar,\nguardando en su centro vivo\nla fuerza para bailar.',
        'Mira el niño sonriente\nsu juguete de color,\ny descubre en cada vuelta\nla alegría del creador.'
      ],
      quiz: [
        { pregunta: '¿Quién es el autor de "El niño y el trompo"?', opciones: ['Amado Nervo', 'Alfonso Reyes', 'Carlos Pellicer'], correcta: 0 },
        { pregunta: '¿Sobre qué gira el trompo en la primera estrofa?', opciones: ['Sobre su punta de acero', 'Sobre una mesa de cristal', 'Sobre el agua'], correcta: 0 },
        { pregunta: '¿Qué dibuja el trompo cuando la cuerda lo lanza?', opciones: ['Círculos mágicos', 'Estrellas rojas', 'Líneas rectas'], correcta: 0 },
        { pregunta: '¿Cómo parece estar el trompo cuando gira muy rápido?', opciones: ['Dormido de tan quieto al girar', 'Cansado', 'Escondido'], correcta: 0 },
        { pregunta: '¿Cómo mira el niño su juguete en la última estrofa?', opciones: ['Sonriente', 'Enojado', 'Distraído'], correcta: 0 },
        { pregunta: '¿A qué se compara el trompo bailando en el patio?', opciones: ['A un lucero ligero', 'A un barco', 'A una nube'], correcta: 0 },
        { pregunta: '¿Qué guarda el trompo en su centro vivo?', opciones: ['La fuerza para bailar', 'Una moneda', 'Un cascabel'], correcta: 0 }
      ]
    },
    {
      id: 'p3',
      titulo: 'La gallina ciega - Juan de Dios Peza (1890)',
      categoria: 'Poemas',
      imagenUrl: 'la gallina ciega.png',
      resumen: 'Poema tierno sobre el juego infantil donde las risas guían los pasos.',
      introduccion: 'Juan de Dios Peza celebra los juegos en familia llenos de risas y compañerismo.',
      nudo: 'Con los ojos vendados y las manos extendidas, el juego une a todos los niños.',
      desenlace: 'Las carcajadas y el cariño convierten la tarde en un recuerdo inolvidable.',
      moraleja: 'Jugar juntos con respeto y alegría fortalece los lazos familiares.',
      versosPoema: [
        'Con un pañuelo en los ojos\ny los brazos hacia el frente,\nbusca la gallina ciega\nentre risas de la gente.',
        'Da tres vueltas despacito\npara perder dirección,\nmientras todos alrededor\ncantan con gran emoción.',
        'Un pasito hacia la izquierda,\notro pasito hacia atrás,\ny las voces juguetonas\nla guían a un buen compás.',
        'Cuando al fin atrapa a alguien\nestalla la algarabía,\nporque en los juegos de niños\nsiempre triunfa la alegría.'
      ],
      quiz: [
        { pregunta: '¿Quién escribió "La gallina ciega" en 1890?', opciones: ['Juan de Dios Peza', 'Octavio Paz', 'Amado Nervo'], correcta: 0 },
        { pregunta: '¿Qué lleva puesto en los ojos quien juega a la gallina ciega?', opciones: ['Un pañuelo', 'Un sombrero grande', 'Un antifaz de plumas'], correcta: 0 },
        { pregunta: '¿Cuántas vueltas da despacito al empezar?', opciones: ['Tres vueltas', 'Diez vueltas', 'Una vuelta'], correcta: 0 },
        { pregunta: '¿Qué hacen los demás niños mientras busca?', opciones: ['Cantan con gran emoción', 'Se van a casa', 'Guardan silencio total'], correcta: 0 },
        { pregunta: '¿Qué triunfa siempre en los juegos de niños según el final?', opciones: ['La alegría', 'El silencio', 'El cansancio'], correcta: 0 },
        { pregunta: '¿Cómo lleva los brazos quien busca en el juego?', opciones: ['Hacia el frente', 'En los bolsillos', 'Cruzados'], correcta: 0 },
        { pregunta: '¿Qué estalla cuando al fin atrapa a alguien?', opciones: ['La algarabía', 'Una tormenta', 'Un globo'], correcta: 0 }
      ]
    },
    {
      id: 'p4',
      titulo: 'Ronda de la luna - Alfonso Reyes (1924)',
      categoria: 'Poemas',
      imagenUrl: 'ronda de la luna.png',
      resumen: 'Versos luminosos de Alfonso Reyes dedicados a la luna y las estrellas.',
      introduccion: 'La luna invita a los niños a mirar el cielo nocturno con imaginación.',
      nudo: 'Entre nubes plateadas y luceros, la noche parece una ronda tranquila.',
      desenlace: 'La luz suave acompaña los sueños de toda la tierra.',
      moraleja: 'Contemplar el cielo despierta la poesía y la curiosidad.',
      versosPoema: [
        'La luna viene rodando\npor el camino del cielo,\nvestida de blanca plata\ny con un manto de hielo.',
        'Las estrellas la saludan\nen una ronda brillante,\nformando en la noche clara\nun collar de fiel diamante.',
        'Los niños desde el jardín\nalzan la vista hacia arriba,\nmirando cómo la luna\ncon su sonrisa cautiva.',
        'Ronda que ronda la luna\nhasta que llega la aurora,\ny pinta de sol dorado\nla mañana encantadora.'
      ],
      quiz: [
        { pregunta: '¿Quién escribió "Ronda de la luna" en 1924?', opciones: ['Alfonso Reyes', 'Carlos Pellicer', 'José Rosas Moreno'], correcta: 0 },
        { pregunta: '¿De qué viene vestida la luna en la primera estrofa?', opciones: ['De blanca plata', 'De verde esmeralda', 'De azul marino'], correcta: 0 },
        { pregunta: '¿Qué forman las estrellas alrededor de la luna?', opciones: ['Un collar de fiel diamante', 'Una escalera', 'Un puente'], correcta: 0 },
        { pregunta: '¿Desde dónde miran los niños hacia arriba?', opciones: ['Desde el jardín', 'Desde un barco', 'Desde una cueva'], correcta: 0 },
        { pregunta: '¿Quién pinta de sol dorado la mañana al final?', opciones: ['La aurora', 'El viento', 'La lluvia'], correcta: 0 },
        { pregunta: '¿Por dónde viene rodando la luna?', opciones: ['Por el camino del cielo', 'Por el bosque', 'Por el río'], correcta: 0 },
        { pregunta: '¿Qué palabra rima con "cielo" en la primera estrofa?', opciones: ['Hielo', 'Plata', 'Luna'], correcta: 0 }
      ]
    },
    {
      id: 'p5',
      titulo: 'El grillo - Francisco Gabilondo Soler "Cri-Cri" (1934)',
      categoria: 'Poemas',
      imagenUrl: 'el grillo.png',
      resumen: 'Canto alegre al grillo cantor que llena de música las noches del campo.',
      introduccion: 'Cri-Cri nos presenta al pequeño grillo cantor con su violín nocturno.',
      nudo: 'Bajo las estrellas, su canto acompaña a las flores y a los viajeros.',
      desenlace: 'La música de la naturaleza nos recuerda que cada ser tiene una voz especial.',
      moraleja: 'La música y la alegría de las pequeñas criaturas embellecen el mundo.',
      versosPoema: [
        'Cri-cri, cri-cri canta el grillo\ndebajo de una hoja verde,\ncon su traje bien cepillado\ny un canto que no se pierde.',
        'Cuando la tarde se apaga\ny salen los luceritos,\nafina su violincito\npara todos los grillitos.',
        'Le escuchan las margaritas\ny el viento de la pradera,\nmientras la luna redonda\nlo aplaude desde allá afuera.',
        'Sigue cantando, grillito,\ncon tu dulce melodía,\nque tu música nocturna\nnos llena de fantasía.'
      ],
      quiz: [
        { pregunta: '¿Quién creó "El grillo" en 1934?', opciones: ['Francisco Gabilondo Soler "Cri-Cri"', 'Octavio Paz', 'Amado Nervo'], correcta: 0 },
        { pregunta: '¿Dónde canta el grillo en la primera estrofa?', opciones: ['Debajo de una hoja verde', 'En lo alto de un pino', 'Junto al mar'], correcta: 0 },
        { pregunta: '¿Qué instrumento afina cuando salen los luceritos?', opciones: ['Su violincito', 'Una trompeta', 'Un piano'], correcta: 0 },
        { pregunta: '¿Qué flores escuchan al grillo en la pradera?', opciones: ['Las margaritas', 'Los tulipanes', 'Los girasoles'], correcta: 0 },
        { pregunta: '¿De qué nos llena su música nocturna según el cierre?', opciones: ['De fantasía', 'De sueño', 'De frío'], correcta: 0 },
        { pregunta: '¿Cómo lleva el grillo su traje?', opciones: ['Bien cepillado', 'Muy arrugado', 'De color rojo'], correcta: 0 },
        { pregunta: '¿Quién lo aplaude desde allá afuera en la noche?', opciones: ['La luna redonda', 'El sol', 'Una nube'], correcta: 0 }
      ]
    },
    {
      id: 'p6',
      titulo: 'La patita - Francisco Gabilondo Soler "Cri-Cri" (1935)',
      categoria: 'Poemas',
      imagenUrl: 'la patita.png',
      resumen: 'Historia rimada sobre una mamá patita trabajadora que cuida con amor a sus patitos.',
      introduccion: 'Con su canasta y su rebozo de bolita, la patita camina rumbo al mercado.',
      nudo: 'Trabaja con esmero para llevar alimento y cariño a sus pequeños patitos.',
      desenlace: 'El amor maternal y el esfuerzo diario brillan en cada verso.',
      moraleja: 'El cariño y dedicación de la familia merecen siempre nuestro agradecimiento.',
      versosPoema: [
        'La patita de canal\ny de rebozo de bolita,\nva al mercado con su cesta\nmuy contenta y arregladita.',
        'Compra frutas y verduras\npara todos sus patitos,\nque la esperan en la casa\nmuy formados y limpitos.',
        'Con su paso tan gracioso\nva saludando al pasar,\nporque sabe que el esfuerzo\nllena de dicha el hogar.',
        'Cua, cua, cua cantan felices\nlos patitos al comer,\nagradeciendo el cariño\nde quien los sabe querer.'
      ],
      quiz: [
        { pregunta: '¿Qué lleva puesto la patita al ir al mercado?', opciones: ['Un rebozo de bolita', 'Un abrigo rojo', 'Un sombrero azul'], correcta: 0 },
        { pregunta: '¿Qué lleva en la mano para hacer sus compras?', opciones: ['Su cesta', 'Una mochila', 'Una caja'], correcta: 0 },
        { pregunta: '¿Qué compra la patita en el mercado?', opciones: ['Frutas y verduras', 'Juguetes', 'Libros'], correcta: 0 },
        { pregunta: '¿Cómo la esperan sus patitos en la casa?', opciones: ['Muy formados y limpitos', 'Durmiendo', 'Escondidos'], correcta: 0 },
        { pregunta: '¿Qué agradecen los patitos al comer?', opciones: ['El cariño de quien los sabe querer', 'El día soleado', 'El agua del río'], correcta: 0 },
        { pregunta: '¿Qué llena de dicha el hogar según la tercera estrofa?', opciones: ['El esfuerzo', 'El silencio', 'El descanso'], correcta: 0 },
        { pregunta: '¿Qué cantan felices los patitos al comer?', opciones: ['Cua, cua, cua', 'Pío, pío', 'Cri-cri'], correcta: 0 }
      ]
    },
    {
      id: 'p7',
      titulo: 'El ratón vaquero - Francisco Gabilondo Soler "Cri-Cri" (1936)',
      categoria: 'Poemas',
      imagenUrl: 'el raton vaquero.png',
      resumen: 'Aventura divertida de un pequeño ratón con sombrero y botas de vaquero.',
      introduccion: 'Un simpático ratón vaquero llega cantando con su sombrero ancho y botas.',
      nudo: 'Aunque presume ser muy valiente, descubre que la amistad es mejor que cualquier duelo.',
      desenlace: 'Todos ríen y cantan con las ocurrencias del famoso personaje de Cri-Cri.',
      moraleja: 'El buen humor y la imaginación hacen inolvidables los cuentos cantados.',
      versosPoema: [
        'En la ratonera ha caído\nun ratón con sombrero ancho,\ncon sus botas de vaquero\ny aire de dueño de rancho.',
        'Trae espuelas relucientes\ny habla con gran emoción,\ncontando mil aventuras\ndentro de su habitación.',
        'Aunque quiere verse rudo\nes un ratón juguetón,\nque prefiere compartir\nun buen trozo de queso con canción.',
        '¡Qué simpático vaquero!\nnos invita a sonreír,\ncon los cuentos musicales\ndel querido Cri-Cri.'
      ],
      quiz: [
        { pregunta: '¿Qué lleva puesto en la cabeza el ratón vaquero?', opciones: ['Un sombrero ancho', 'Una corona', 'Una gorra azul'], correcta: 0 },
        { pregunta: '¿Qué lleva en sus pies el ratón?', opciones: ['Botas de vaquero y espuelas', 'Sandalias', 'Patines'], correcta: 0 },
        { pregunta: '¿Cómo es en realidad el ratón aunque quiera verse rudo?', opciones: ['Es un ratón juguetón', 'Es muy enojón', 'Es silencioso'], correcta: 0 },
        { pregunta: '¿Qué prefiere compartir con canción?', opciones: ['Un buen trozo de queso', 'Una manzana', 'Un pastel'], correcta: 0 },
        { pregunta: '¿Quién creó este personaje musical en 1936?', opciones: ['Cri-Cri', 'Alfonso Reyes', 'Octavio Paz'], correcta: 0 },
        { pregunta: '¿Cómo son las espuelas que trae puestas?', opciones: ['Relucientes', 'Oxidadas', 'De madera'], correcta: 0 },
        { pregunta: '¿A qué nos invita este simpático vaquero al final?', opciones: ['A sonreír', 'A dormir', 'A correr'], correcta: 0 }
      ]
    },
    {
      id: 'p8',
      titulo: 'Mariposa del aire - Carlos Pellicer (1929)',
      categoria: 'Poemas',
      imagenUrl: 'mariposa del aire.png',
      resumen: 'Adaptación infantil llena de color sobre el vuelo ligero de una mariposa en el jardín.',
      introduccion: 'Carlos Pellicer pinta con palabras el brillo y la libertad de las mariposas.',
      nudo: 'Sus alas parecen pétalos pintados que danzan sin detenerse.',
      desenlace: 'Admirar su vuelo libre nos enseña a respetar la naturaleza.',
      moraleja: 'La belleza de los seres vivos se disfruta mejor cuando vuelan en libertad.',
      versosPoema: [
        'Mariposa del aire,\nqué hermosa eres,\nmariposa del aire\ndorada y verde.',
        'Luz de candil,\nmariposa del aire,\nquédate ahí, ahí, ahí.',
        'Vuela entre las flores\ncon suave vaivén,\npintando los jardines\nde luz y de bien.',
        'No la toques nunca,\ndéjala volar,\nque el aire del campo\nes su dulce hogar.'
      ],
      quiz: [
        { pregunta: '¿Quién es el autor del poema original de 1929?', opciones: ['Carlos Pellicer', 'Amado Nervo', 'Juan de Dios Peza'], correcta: 0 },
        { pregunta: '¿De qué colores se describe a la mariposa en la primera estrofa?', opciones: ['Dorada y verde', 'Azul y blanca', 'Roja y negra'], correcta: 0 },
        { pregunta: '¿Entre qué vuela con suave vaivén?', opciones: ['Entre las flores', 'Entre las nubes grises', 'Sobre el mar'], correcta: 0 },
        { pregunta: '¿Qué recomienda la última estrofa hacer con la mariposa?', opciones: ['No tocarla y dejarla volar', 'Guardarla en una caja', 'Seguirla con una red'], correcta: 0 },
        { pregunta: '¿Cuál es el dulce hogar de la mariposa?', opciones: ['El aire del campo', 'Una jaula', 'Un florero'], correcta: 0 },
        { pregunta: '¿De qué pinta los jardines al volar?', opciones: ['De luz y de bien', 'De gris', 'De sombra'], correcta: 0 },
        { pregunta: '¿A qué luz se compara en la segunda estrofa?', opciones: ['A luz de candil', 'A luz de relámpago', 'A luz de faro'], correcta: 0 }
      ]
    },
    {
      id: 'p9',
      titulo: 'Pajarito de papel - Octavio Paz (1957)',
      categoria: 'Poemas',
      imagenUrl: 'pajarito de papel.png',
      resumen: 'Poema breve y luminoso sobre el arte de doblar papel y darle vida con la imaginación.',
      introduccion: 'De una hoja blanca nace un pajarito capaz de volar con nuestros pensamientos.',
      nudo: 'Cada doblez transforma algo sencillo en una pequeña obra de arte.',
      desenlace: 'La creatividad infantil convierte el papel en alas.',
      moraleja: 'Con imaginación y paciencia podemos crear belleza con materiales sencillos.',
      versosPoema: [
        'Con una hoja de papel\ny mis manos al doblar,\nhice un blanco pajarito\nlisto pronto para andar.',
        'No tiene plumas de oro\nni sabe cantar canción,\npero vuela por el cuarto\ncon alas de ilusión.',
        'Se posa en mi cuaderno\ny mira mi escribir,\ncomo un amigo silencioso\nque me invita a descubrir.',
        'Pajarito de papel,\nligero como la luz,\nllevas dentro de tus alas\nmi sonrisa y juventud.'
      ],
      quiz: [
        { pregunta: '¿Quién escribió "Pajarito de papel" en 1957?', opciones: ['Octavio Paz', 'José Rosas Moreno', 'Cri-Cri'], correcta: 0 },
        { pregunta: '¿Cómo se hizo el pajarito en la primera estrofa?', opciones: ['Doblando una hoja de papel con las manos', 'Tallando madera', 'Pintando una piedra'], correcta: 0 },
        { pregunta: '¿Con qué alas vuela por el cuarto?', opciones: ['Con alas de ilusión', 'Con alas de metal', 'Con alas de tela'], correcta: 0 },
        { pregunta: '¿Dónde se posa el pajarito mientras el niño escribe?', opciones: ['En su cuaderno', 'En la ventana', 'En un árbol'], correcta: 0 },
        { pregunta: '¿A qué se compara su ligereza al final?', opciones: ['Ligero como la luz', 'Pesado como el hierro', 'Rápido como el trueno'], correcta: 0 },
        { pregunta: '¿De qué color era el pajarito hecho de papel?', opciones: ['Blanco', 'Negro', 'Morado'], correcta: 0 },
        { pregunta: '¿Qué lleva dentro de sus alas según el último verso?', opciones: ['Mi sonrisa y juventud', 'Semillas de trigo', 'Gotas de lluvia'], correcta: 0 }
      ]
    },
    {
      id: 'p10',
      titulo: 'El sol de Monterrey - Alfonso Reyes (1932)',
      categoria: 'Poemas',
      imagenUrl: 'el sol de monterrey.png',
      resumen: 'Recuerdo luminoso de la infancia bajo el sol brillante del norte de México.',
      introduccion: 'Alfonso Reyes recuerda con cariño el sol radiante que iluminaba su niñez.',
      nudo: 'La luz del sol acompaña los juegos en el patio y las montañas cercanas.',
      desenlace: 'Los recuerdos felices de la infancia brillan como un sol que nunca se apaga.',
      moraleja: 'Guardar los momentos felices de nuestra niñez ilumina toda nuestra vida.',
      versosPoema: [
        'No cabe duda: de niño,\na mí me seguía el sol,\nandaba detrás de mí\ncomo perrito faldero.',
        'Despeinado y dulce,\nclaro y amarillo,\nese sol con sueño\nque sigue a los niños.',
        'Saltaba de patio en patio\niluminando el jardín,\ny jugaba a las carreras\ncon mi sombra hasta el confín.',
        'Sol brillante de mi tierra,\nrecuerdo de claridad,\nque guardo dentro del alma\ncomo eterna amistad.'
      ],
      quiz: [
        { pregunta: '¿Quién publicó "El sol de Monterrey" en 1932?', opciones: ['Alfonso Reyes', 'Amado Nervo', 'Carlos Pellicer'], correcta: 0 },
        { pregunta: '¿Qué seguía al poeta cuando era niño según la primera estrofa?', opciones: ['El sol', 'Una nube', 'Un río'], correcta: 0 },
        { pregunta: '¿A qué compara al sol que andaba detrás de él?', opciones: ['A un perrito faldero', 'A un caballo', 'A un barco'], correcta: 0 },
        { pregunta: '¿Con qué jugaba a las carreras el sol de patio en patio?', opciones: ['Con su sombra', 'Con las flores', 'Con el viento'], correcta: 0 },
        { pregunta: '¿Dónde guarda ese recuerdo luminoso al final del poema?', opciones: ['Dentro del alma', 'En un cofre', 'En un libro viejo'], correcta: 0 },
        { pregunta: '¿De qué color se describe al sol en la segunda estrofa?', opciones: ['Claro y amarillo', 'Rojo intenso', 'Naranja oscuro'], correcta: 0 },
        { pregunta: '¿Cómo guarda ese recuerdo dentro del alma?', opciones: ['Como eterna amistad', 'Como un secreto', 'Como un mapa'], correcta: 0 }
      ]
    },

    // ==================== 10 LEYENDAS (7 PREGUNTAS C/U) ====================
    {
      id: 'l1',
      titulo: 'La Leyenda del Conejo en la Luna',
      categoria: 'Leyendas',
      imagenUrl: 'la leyenda del conejo en la luna.png',
      resumen: 'La historia de un generoso conejo cuya silueta quedó dibujada en la luna llena.',
      introduccion: 'Hace muchos siglos, Quetzalcóatl descendió a la Tierra para caminar entre bosques y montañas observando la bondad de las criaturas.',
      nudo: 'Tras caminar todo el día sintió hambre y cansancio; un pequeño conejo blanco que comía tréboles le ofreció generosamente compartir todo su alimento sin pedir nada a cambio.',
      desenlace: 'Conmovido por tanta nobleza, Quetzalcóatl levantó al conejito hasta lo alto del cielo nocturno para que su silueta quedara plasmada en la luna llena como recuerdo eterno de generosidad.',
      moraleja: 'La generosidad desinteresada deja una huella luminosa que todos pueden admirar.',
      quiz: [
        { pregunta: '¿Para qué descendió Quetzalcóatl a la Tierra?', opciones: ['Para observar la bondad de las criaturas', 'Para buscar oro', 'Para construir templos'], correcta: 0 },
        { pregunta: '¿Qué sintió tras caminar todo el día?', opciones: ['Hambre y cansancio', 'Mucho frío', 'Miedo'], correcta: 0 },
        { pregunta: '¿Qué comía el pequeño conejo blanco cuando lo encontró?', opciones: ['Tréboles', 'Zanahorias', 'Manzanas'], correcta: 0 },
        { pregunta: '¿Qué gesto tuvo el conejo con Quetzalcóatl?', opciones: ['Le ofreció compartir su alimento sin pedir nada a cambio', 'Se escondió en su madriguera', 'Salió corriendo'], correcta: 0 },
        { pregunta: '¿Dónde quedó plasmada la silueta del conejo?', opciones: ['En la luna llena', 'En una montaña', 'En el sol'], correcta: 0 },
        { pregunta: '¿Qué sintió Quetzalcóatl ante el gesto del conejo?', opciones: ['Se conmovió por tanta nobleza', 'Se enojó', 'Se durmió'], correcta: 0 },
        { pregunta: '¿Qué valor simboliza el conejo en la luna según la moraleja?', opciones: ['La generosidad desinteresada', 'La velocidad', 'La astucia'], correcta: 0 }
      ]
    },
    {
      id: 'l2',
      titulo: 'El Callejón del Beso',
      categoria: 'Leyendas',
      imagenUrl: 'el callejon del beso.png',
      resumen: 'Tradicional leyenda de Guanajuato sobre dos balcones tan cercanos que casi se tocan.',
      introduccion: 'En las pintorescas calles empedradas de Guanajuato existe un callejón tan estrecho que los balcones de las casas de enfrente casi se rozan entre sí.',
      nudo: 'Cuenta la tradición que dos jóvenes de familias rivales conversaban cada tarde de balcón a balcón compartiendo poemas y sueños de reconciliación.',
      desenlace: 'Hoy quienes visitan ese famoso rincón de Guanajuato recuerdan la importancia del diálogo, el respeto y el cariño que une a las personas.',
      moraleja: 'El respeto y el diálogo sincero tienden puentes incluso donde parecen existir barreras.',
      quiz: [
        { pregunta: '¿En qué ciudad de México se encuentra el famoso Callejón del Beso?', opciones: ['En Guanajuato', 'En Mérida', 'En Monterrey'], correcta: 0 },
        { pregunta: '¿Qué característica especial tienen los balcones de ese callejón?', opciones: ['Están tan cerca que casi se tocan', 'Son de oro puro', 'Están bajo el agua'], correcta: 0 },
        { pregunta: '¿Cómo son las calles tradicionales donde se ubica el callejón?', opciones: ['Empedradas y pintorescas', 'De arena', 'De hielo'], correcta: 0 },
        { pregunta: '¿Qué compartían los jóvenes de balcón a balcón?', opciones: ['Poemas y sueños de reconciliación', 'Mapas antiguos', 'Recetas'], correcta: 0 },
        { pregunta: '¿Qué valor nos recuerda esta leyenda tradicional?', opciones: ['La importancia del diálogo y el respeto', 'El enojo entre vecinos', 'No salir al balcón'], correcta: 0 },
        { pregunta: '¿Por qué los balcones casi se rozan entre sí?', opciones: ['Porque el callejón es muy estrecho', 'Porque son gigantes', 'Porque están unidos por un puente'], correcta: 0 },
        { pregunta: '¿Qué tienden el respeto y el diálogo sincero según la moraleja?', opciones: ['Puentes donde parecen existir barreras', 'Murallas altas', 'Caminos largos'], correcta: 0 }
      ]
    },
    {
      id: 'l3',
      titulo: 'La Leyenda del Maíz',
      categoria: 'Leyendas',
      imagenUrl: 'la leyenda del maiz.png',
      resumen: 'Relato tradicional de cómo Quetzalcóatl entregó el preciado grano dorado a los pueblos.',
      introduccion: 'Cuenta la antigua tradición mesoamericana que antes de existir el maíz, los habitantes de estas tierras solo podían alimentarse de raíces silvestres y caza difícil.',
      nudo: 'Los dioses intentaron mover las inmensas montañas tras las cuales se ocultaba el grano dorado, hasta que Quetzalcóatl se transformó en una pequeña hormiga negra y cruzó los estrechos senderos de roca.',
      desenlace: 'Al regresar con el valioso grano en sus mandíbulas, lo entregó a los pueblos para que lo sembraran con respeto, convirtiéndose en el sustento sagrado de toda la región.',
      moraleja: 'La inteligencia y la perseverancia logran lo que la fuerza bruta no puede alcanzar.',
      quiz: [
        { pregunta: '¿De qué se alimentaban los pueblos antes de existir el maíz?', opciones: ['De raíces silvestres y caza difícil', 'De trigo y arroz', 'De frutas tropicales'], correcta: 0 },
        { pregunta: '¿Dónde se ocultaba el grano dorado del maíz?', opciones: ['Tras inmensas montañas', 'En el fondo del mar', 'En una cueva de hielo'], correcta: 0 },
        { pregunta: '¿En qué insecto se transformó Quetzalcóatl para cruzar las rocas?', opciones: ['En una hormiga negra', 'En una mariposa', 'En un escarabajo'], correcta: 0 },
        { pregunta: '¿Cómo transportó el grano de regreso?', opciones: ['En sus mandíbulas', 'En una cesta', 'Sobre una hoja'], correcta: 0 },
        { pregunta: '¿Qué enseñanza transmite esta leyenda?', opciones: ['Que la inteligencia y perseverancia superan la fuerza bruta', 'Que las montañas se pueden empujar', 'Que las hormigas no trabajan'], correcta: 0 },
        { pregunta: '¿Qué intentaron hacer primero los otros dioses sin éxito?', opciones: ['Mover las inmensas montañas', 'Volar sobre las nubes', 'Construir un barco'], correcta: 0 },
        { pregunta: '¿Cómo debían sembrar el maíz los pueblos al recibirlo?', opciones: ['Con respeto', 'Con prisa', 'En la oscuridad'], correcta: 0 }
      ]
    },
    {
      id: 'l4',
      titulo: 'Popocatépetl e Iztaccíhuatl',
      categoria: 'Leyendas',
      imagenUrl: 'popocatepetl e iztaccihuatl.png',
      resumen: 'La historia legendaria de los dos majestuosos volcanes que custodian el valle de México.',
      introduccion: 'Hace miles de años, en el valle de Anáhuac, una noble princesa llamada Iztaccíhuatl y un valiente guerrero llamado Popocatépetl se prometieron lealtad eterna.',
      nudo: 'Cuando Popocatépetl partió a defender su pueblo, un rumor equivocado hizo creer a la princesa que no volvería; al regresar victorioso, el guerrero decidió velar su descanso eterno con una antorcha encendida.',
      desenlace: 'Con el paso del tiempo, la tierra los cubrió de nieve formando los dos volcanes imponentes que hoy contemplamos juntos en el horizonte.',
      moraleja: 'La lealtad y el cariño verdadero trascienden el tiempo como las grandes montañas.',
      quiz: [
        { pregunta: '¿En qué valle ocurre la leyenda de Popocatépetl e Iztaccíhuatl?', opciones: ['En el valle de Anáhuac', 'En el desierto de Sonora', 'En la selva Lacandona'], correcta: 0 },
        { pregunta: '¿Quién era Iztaccíhuatl en la leyenda?', opciones: ['Una noble princesa', 'Una hechicera', 'Una reina del mar'], correcta: 0 },
        { pregunta: '¿Qué sostuvo Popocatépetl mientras velaba el descanso de la princesa?', opciones: ['Una antorcha encendida', 'Una espada de oro', 'Un escudo'], correcta: 0 },
        { pregunta: '¿En qué se transformaron con el paso del tiempo?', opciones: ['En dos majestuosos volcanes cubiertos de nieve', 'En dos ríos', 'En dos islas'], correcta: 0 },
        { pregunta: '¿Qué valor simbolizan estos dos volcanes juntos?', opciones: ['La lealtad y el cariño eterno', 'La competencia', 'El olvido'], correcta: 0 },
        { pregunta: '¿A qué partió Popocatépetl antes del rumor equivocado?', opciones: ['A defender su pueblo', 'A buscar oro', 'A navegar'], correcta: 0 },
        { pregunta: '¿De qué se cubrieron ambos con el paso del tiempo?', opciones: ['De nieve', 'De arena', 'De agua'], correcta: 0 }
      ]
    },
    {
      id: 'l5',
      titulo: 'La Leyenda del Colibrí Maya',
      categoria: 'Leyendas',
      imagenUrl: 'la leyenda del colibri maya.png',
      resumen: 'Los dioses mayas crearon al colibrí con una piedra de jade para llevar buenos deseos.',
      introduccion: 'Narran los sabios mayas que cuando los dioses terminaron de crear todas las cosas de la Tierra, notaron que faltaba un mensajero capaz de llevar los pensamientos buenos de un lugar a otro.',
      nudo: 'Tomaron entonces una pequeña piedra de jade, la tallaron con delicadeza y soplaron sobre ella; al instante salió volando un diminuto pájaro de plumas iridiscentes.',
      desenlace: 'Desde entonces, el colibrí vuela veloz de flor en flor llevando deseos de cariño y alegría sin que nadie deba atraparlo jamás.',
      moraleja: 'Los buenos deseos y el respeto por la libertad de la naturaleza llenan el mundo de armonía.',
      quiz: [
        { pregunta: '¿Qué notaron los dioses mayas que faltaba en la Tierra?', opciones: ['Un mensajero para llevar buenos pensamientos', 'Un río grande', 'Más montañas'], correcta: 0 },
        { pregunta: '¿Con qué material tallaron al colibrí?', opciones: ['Con una piedra de jade', 'Con barro', 'Con madera de cedro'], correcta: 0 },
        { pregunta: '¿Cómo cobró vida la figura tallada?', opciones: ['Cuando los dioses soplaron sobre ella', 'Con la lluvia', 'Con el fuego'], correcta: 0 },
        { pregunta: '¿Qué lleva el colibrí al volar de flor en flor?', opciones: ['Deseos de cariño y alegría', 'Semillas de trigo', 'Gotas de oro'], correcta: 0 },
        { pregunta: '¿Por qué nunca se debe atrapar a un colibrí según la leyenda?', opciones: ['Porque debe volar libre para cumplir su misión', 'Porque se convierte en piedra', 'Porque no come flores'], correcta: 0 },
        { pregunta: '¿Cómo eran las plumas del pájaro que salió volando?', opciones: ['Iridiscentes', 'Grises', 'De hierro'], correcta: 0 },
        { pregunta: '¿Qué llena el mundo de armonía según la moraleja?', opciones: ['Los buenos deseos y el respeto a la libertad natural', 'Las jaulas doradas', 'El ruido'], correcta: 0 }
      ]
    },
    {
      id: 'l6',
      titulo: 'El Puente del Diablo',
      categoria: 'Leyendas',
      imagenUrl: 'el puente del diablo.png',
      resumen: 'Relato popular donde el ingenio de una persona astuta supera un trato imposible.',
      introduccion: 'En un pueblo dividido por un río caudaloso, los habitantes necesitaban un puente firme para cruzar con sus cosechas sin peligro.',
      nudo: 'Un personaje misterioso construyó el puente en una sola noche pidiendo a cambio el alma del primero que lo cruzara al amanecer.',
      desenlace: 'Al salir el sol, un aldeano ingenioso hizo cruzar primero a un gallo o un perrito con un pan, logrando que el puente quedara para todo el pueblo gracias a su astucia.',
      moraleja: 'El ingenio al servicio de la comunidad resuelve los problemas más difíciles.',
      quiz: [
        { pregunta: '¿Qué necesitaban los habitantes para cruzar el río sin peligro?', opciones: ['Un puente firme', 'Un globo aerostático', 'Un túnel'], correcta: 0 },
        { pregunta: '¿En cuánto tiempo se construyó el puente según la leyenda?', opciones: ['En una sola noche', 'En diez años', 'En un mes'], correcta: 0 },
        { pregunta: '¿Qué pedía a cambio el constructor misterioso?', opciones: ['Al primero que cruzara el puente al amanecer', 'Cien monedas de oro', 'Toda la cosecha'], correcta: 0 },
        { pregunta: '¿Cómo resolvió el problema el aldeano ingenioso?', opciones: ['Haciendo cruzar primero a un animalito tras un pan', 'Derrumbando el puente', 'Nadando por el río'], correcta: 0 },
        { pregunta: '¿Qué cualidad permitió salvar al pueblo en esta leyenda?', opciones: ['El ingenio y la astucia', 'La fuerza física', 'El miedo'], correcta: 0 },
        { pregunta: '¿Qué dividía al pueblo antes de tener el puente?', opciones: ['Un río caudaloso', 'Un desierto', 'Una muralla'], correcta: 0 },
        { pregunta: '¿Para quién quedó el puente finalmente?', opciones: ['Para todo el pueblo', 'Para el constructor', 'Nadie lo usó'], correcta: 0 }
      ]
    },
    {
      id: 'l7',
      titulo: 'La Flor de Cempasúchil',
      categoria: 'Leyendas',
      imagenUrl: 'la flor de cempasuchil.png',
      resumen: 'El origen de la flor dorada de veinte pétalos que guarda el calor y el color del sol.',
      introduccion: 'Cuentan los relatos antiguos que Xóchitl y Huitzilin subían cada tarde a lo alto de la montaña para ofrecer flores al dios Sol, Tonatiuh.',
      nudo: 'Cuando Huitzilin partió lejos y no regresó, Xóchitl pidió al Sol un símbolo eterno que mantuviera vivo el recuerdo de su amistad y cariño.',
      desenlace: 'Un rayo dorado tocó una flor silvestre transformándola en el brillante cempasúchil de color naranja intenso que ilumina los altares cada otoño.',
      moraleja: 'Los recuerdos llenos de cariño florecen cada año como rayos de sol.',
      quiz: [
        { pregunta: '¿Qué significa la palabra cempasúchil?', opciones: ['Flor de veinte pétalos', 'Flor de nieve', 'Flor nocturna'], correcta: 0 },
        { pregunta: '¿A quién ofrecían flores en lo alto de la montaña?', opciones: ['Al dios Sol, Tonatiuh', 'Al viento', 'Al mar'], correcta: 0 },
        { pregunta: '¿Qué transformó la flor silvestre en cempasúchil?', opciones: ['Un rayo dorado del sol', 'Una gota de lluvia', 'Una estrella'], correcta: 0 },
        { pregunta: '¿De qué color intenso es la flor de cempasúchil?', opciones: ['Naranja dorado', 'Azul marino', 'Morado oscuro'], correcta: 0 },
        { pregunta: '¿Qué simboliza esta flor en las tradiciones mexicanas?', opciones: ['El recuerdo luminoso y el cariño hacia nuestros seres queridos', 'El inicio del invierno', 'La lluvia'], correcta: 0 },
        { pregunta: '¿Cómo se llamaban los dos protagonistas de esta leyenda?', opciones: ['Xóchitl y Huitzilin', 'Popocatépetl e Iztaccíhuatl', 'Hansel y Gretel'], correcta: 0 },
        { pregunta: '¿En qué estación del año ilumina los altares esta flor?', opciones: ['Cada otoño', 'En verano', 'En invierno'], correcta: 0 }
      ]
    },
    {
      id: 'l8',
      titulo: 'El Nahual del Bosque',
      categoria: 'Leyendas',
      imagenUrl: 'el nahual del bosque.png',
      resumen: 'Relato tradicional sobre los espíritus guardianes de la naturaleza y los animales.',
      introduccion: 'En las comunidades cercanas a los bosques de niebla se cuenta que cada persona tiene un vínculo especial con un animal protector de la naturaleza.',
      nudo: 'Cuando alguien intentaba dañar los árboles o maltratar a las criaturas del monte, un misterioso guardián con forma de jaguar o búho aparecía entre la neblina para guiarlos de regreso al camino del respeto.',
      desenlace: 'Así, los habitantes aprendieron a cuidar los bosques, los ríos y la fauna como hermanos de la misma tierra.',
      moraleja: 'Respetar la naturaleza y proteger a los animales nos mantiene en armonía con el mundo.',
      quiz: [
        { pregunta: '¿Con qué tiene un vínculo especial cada persona según esta tradición?', opciones: ['Con un animal protector de la naturaleza', 'Con una piedra preciosa', 'Con una nube'], correcta: 0 },
        { pregunta: '¿Cuándo aparecía el misterioso guardián del bosque?', opciones: ['Cuando alguien intentaba dañar árboles o animales', 'Al mediodía en la ciudad', 'Durante las fiestas'], correcta: 0 },
        { pregunta: '¿Qué formas de animales suele tomar el guardián en los relatos?', opciones: ['De jaguar o búho', 'De pingüino', 'De ballena'], correcta: 0 },
        { pregunta: '¿Qué aprendieron los habitantes gracias a esta leyenda?', opciones: ['A cuidar bosques, ríos y fauna con respeto', 'A cortar árboles', 'A no salir de casa'], correcta: 0 },
        { pregunta: '¿Cuál es la enseñanza principal de esta leyenda?', opciones: ['Vivir en armonía y respeto con la naturaleza', 'Tener miedo al bosque', 'Cazar animales'], correcta: 0 },
        { pregunta: '¿En qué tipo de bosques surge esta tradición?', opciones: ['En los bosques de niebla', 'En los desiertos', 'En los glaciares'], correcta: 0 },
        { pregunta: '¿Para qué aparecía el guardián entre la neblina?', opciones: ['Para guiarlos de regreso al camino del respeto', 'Para asustar a los niños', 'Para pedir comida'], correcta: 0 }
      ]
    },
    {
      id: 'l9',
      titulo: 'La Campana de Dolores',
      categoria: 'Leyendas',
      imagenUrl: 'la campana de dolores.png',
      resumen: 'El repique histórico en Dolores Hidalgo que anunció el comienzo de la libertad de México.',
      introduccion: 'En la parroquia de Dolores Hidalgo, Guanajuato, una campana de bronce guardaba en su interior el sonido que despertaría la esperanza de todo un país.',
      nudo: 'La madrugada del 16 de septiembre de 1810, su tañido resonó con fuerza llamando al pueblo a unirse por la justicia y la independencia.',
      desenlace: 'Desde entonces, el eco de la Campana de Dolores simboliza la valentía, la unión y el orgullo de nuestra historia.',
      moraleja: 'La unión de un pueblo por la justicia y la libertad cambia la historia para siempre.',
      quiz: [
        { pregunta: '¿En qué ciudad se tocó la histórica campana en 1810?', opciones: ['En Dolores Hidalgo, Guanajuato', 'En Guadalajara', 'En Oaxaca'], correcta: 0 },
        { pregunta: '¿En qué fecha resonó su llamado histórico?', opciones: ['El 16 de septiembre de 1810', 'El 5 de mayo', 'El 20 de noviembre'], correcta: 0 },
        { pregunta: '¿De qué metal está fundida la campana?', opciones: ['De bronce', 'De plata', 'De aluminio'], correcta: 0 },
        { pregunta: '¿Para qué llamó su tañido al pueblo aquella madrugada?', opciones: ['Para unirse por la justicia y la independencia', 'Para anunciar una feria', 'Para pedir lluvia'], correcta: 0 },
        { pregunta: '¿Qué simboliza hoy la Campana de Dolores?', opciones: ['Valentía, unión y libertad', 'Silencio', 'Tristeza'], correcta: 0 },
        { pregunta: '¿En qué edificio se encontraba la campana aquella madrugada?', opciones: ['En la parroquia de Dolores Hidalgo', 'En un barco', 'En una escuela'], correcta: 0 },
        { pregunta: '¿Qué despertó su sonido en todo el país?', opciones: ['La esperanza', 'El sueño', 'El olvido'], correcta: 0 }
      ]
    },
    {
      id: 'l10',
      titulo: 'El Tesoro del Cerro de la Silla',
      categoria: 'Leyendas',
      imagenUrl: 'el tesoro del cerro de la silla.png',
      resumen: 'Leyenda regiomontana sobre las cuevas misteriosas de la montaña más emblemática de Monterrey.',
      introduccion: 'Frente a la ciudad de Monterrey se alza majestuoso el Cerro de la Silla, cuya silueta parece una silla de montar gigante recortada contra el cielo.',
      nudo: 'Cuentan los abuelos que en sus cuevas ocultas se guarda un antiguo tesoro protegido por la montaña misma, pero solo quienes suben con corazón limpio y respeto por la naturaleza descubren su verdadero valor.',
      desenlace: 'Al llegar a lo alto y contemplar el amanecer sobre el valle, los caminantes descubren que el mayor tesoro es la belleza de su tierra y el esfuerzo compartido.',
      moraleja: 'Los verdaderos tesoros de la vida son la naturaleza, el esfuerzo y el amor por nuestra tierra.',
      quiz: [
        { pregunta: '¿En qué ciudad se encuentra el emblemático Cerro de la Silla?', opciones: ['En Monterrey', 'En Puebla', 'En Veracruz'], correcta: 0 },
        { pregunta: '¿A qué se parece la silueta del cerro?', opciones: ['A una silla de montar gigante', 'A un barco pirata', 'A una pirámide'], correcta: 0 },
        { pregunta: '¿Dónde dicen los abuelos que se guarda el antiguo tesoro?', opciones: ['En sus cuevas ocultas', 'En el fondo de un lago', 'Debajo de un puente'], correcta: 0 },
        { pregunta: '¿Con qué actitud hay que subir la montaña según la leyenda?', opciones: ['Con corazón limpio y respeto por la naturaleza', 'Con codicia', 'Sin mirar el paisaje'], correcta: 0 },
        { pregunta: '¿Cuál es el verdadero tesoro al llegar a la cima?', opciones: ['La belleza de la tierra y el esfuerzo compartido', 'Un cofre lleno de monedas', 'Una corona'], correcta: 0 },
        { pregunta: '¿Qué contemplan los caminantes al llegar a lo alto?', opciones: ['El amanecer sobre el valle', 'El fondo del océano', 'Una tormenta'], correcta: 0 },
        { pregunta: '¿Quiénes cuentan esta tradición sobre las cuevas ocultas?', opciones: ['Los abuelos', 'Los marineros', 'Los astrónomos'], correcta: 0 }
      ]
    }
  ];

  ngOnInit(): void {
    this.subs.push(
      this.firebaseService.puntos$.subscribe((pts) => {
        const estabaBloqueado = !this.leyendasDesbloqueadas;
        this.puntos = pts;
        if (estabaBloqueado && this.leyendasDesbloqueadas) {
          this.notificarDesbloqueoLeyendas();
        }
        this.cdr.detectChanges();
      }),
      this.firebaseService.racha$.subscribe((racha) => {
        const estabaBloqueado = !this.leyendasDesbloqueadas;
        this.diasRacha = racha;
        if (estabaBloqueado && this.leyendasDesbloqueadas) {
          this.notificarDesbloqueoLeyendas();
        }
        this.cdr.detectChanges();
      })
    );
    this.cargarDatosUsuario();
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
    this.detenerLecturaVoz();
  }

  private notificarDesbloqueoLeyendas(): void {
    const yaNotificado = localStorage.getItem('apilando_leyendas_desbloqueadas_notificado');
    if (yaNotificado === '1') return;
    localStorage.setItem('apilando_leyendas_desbloqueadas_notificado', '1');
    this.lanzarConfeti();
    this.mensajeBloqueoLeyendas = '🎉 ¡Felicidades! Has desbloqueado las 10 Leyendas Tradicionales.';
    setTimeout(() => {
      if (this.mensajeBloqueoLeyendas.startsWith('🎉')) {
        this.mensajeBloqueoLeyendas = '';
      }
    }, 5500);
  }

  private async cargarDatosUsuario(): Promise<void> {
    const estabaBloqueado = !this.leyendasDesbloqueadas;
    const nube = await this.firebaseService.obtenerDatosUsuario();
    if (nube) {
      this.puntos = Number(nube.puntos ?? 0);
      this.diasRacha = Number(nube.racha ?? nube.rachaDias ?? 0);
      this.edadNino = Number(nube.edad ?? 7);
      this.ajustarNivelPorEdad(this.edadNino);
      if (Array.isArray(nube.lecturasCompletadas)) {
        this.lecturasCompletadasIds = nube.lecturasCompletadas;
      }
      if (estabaBloqueado && this.leyendasDesbloqueadas) {
        this.notificarDesbloqueoLeyendas();
      }
      this.cdr.detectChanges();
      return;
    }

    const uRaw = localStorage.getItem('usuario_apilando');
    if (uRaw) {
      const u = JSON.parse(uRaw);
      this.puntos = Number(u.puntos ?? 0);
      this.diasRacha = Number(u.racha ?? u.rachaDias ?? 0);
      this.edadNino = Number(u.edad ?? 7);
    } else {
      const pts = localStorage.getItem('apilando_puntos');
      if (pts !== null) this.puntos = Number(pts);
      const racha = localStorage.getItem('apilando_racha');
      if (racha !== null) this.diasRacha = Number(racha);
      const edad = localStorage.getItem('apilando_edad');
      if (edad) this.edadNino = Number(edad);
    }
    this.ajustarNivelPorEdad(this.edadNino);
    if (estabaBloqueado && this.leyendasDesbloqueadas) {
      this.notificarDesbloqueoLeyendas();
    }
  }

  private ajustarNivelPorEdad(edad: number): void {
    if (edad <= 7) {
      this.nivelSeleccionado = '6-7';
    } else if (edad <= 9) {
      this.nivelSeleccionado = '8-9';
    } else {
      this.nivelSeleccionado = '10-12';
    }
  }

  cambiarNivelEdad(): void {
    if (this.nivelSeleccionado === '6-7') this.edadNino = 7;
    else if (this.nivelSeleccionado === '8-9') this.edadNino = 9;
    else this.edadNino = 11;

    localStorage.setItem('apilando_edad', String(this.edadNino));
    this.firebaseService.actualizarDatosUsuario({ edad: this.edadNino });
    if (this.lecturaActiva) {
      this.parrafosActivos = this.generarContenidoSegunEdad(this.lecturaActiva);
    }
  }

  obtenerCantidadPalabras(item: LecturaItem): number {
    if (item.categoria === 'Poemas') {
      const textoPoema = (item.versosPoema || []).join(' ');
      return textoPoema.trim().split(/\s+/).length;
    }
    if (this.nivelSeleccionado === '6-7') return 700;
    if (this.nivelSeleccionado === '8-9') return 1700;
    return 2300;
  }

  get descripcionPalabrasNivel(): string {
    if (this.nivelSeleccionado === '6-7') return '700 palabras por lectura (Poemas breves)';
    if (this.nivelSeleccionado === '8-9') return '1,700 palabras por lectura (Poemas breves)';
    return '2,300 palabras por lectura (Poemas breves)';
  }

  get leyendasDesbloqueadas(): boolean {
    return this.diasRacha >= 3 || this.puntos >= 1000;
  }

  contarPorCategoria(cat: CategoriaLectura): number {
    return this.catalogoLecturas.filter((l) => l.categoria === cat).length;
  }

  get lecturasFiltradas(): LecturaItem[] {
    if (this.categoriaActiva === 'Todas') return this.catalogoLecturas;
    return this.catalogoLecturas.filter((l) => l.categoria === this.categoriaActiva);
  }

  seleccionarCategoria(cat: 'Todas' | CategoriaLectura): void {
    this.mensajeBloqueoLeyendas = '';
    if (cat === 'Leyendas' && !this.leyendasDesbloqueadas) {
      this.mensajeBloqueoLeyendas = `🔒 Las Leyendas se desbloquean al alcanzar 3 días de racha (llevas ${this.diasRacha}) o 1,000 puntos (llevas ${this.puntos}).`;
      return;
    }
    this.categoriaActiva = cat;
  }

  abrirLectura(item: LecturaItem): void {
    if (item.categoria === 'Leyendas' && !this.leyendasDesbloqueadas) {
      this.mensajeBloqueoLeyendas = `🔒 Las Leyendas se desbloquean al alcanzar 3 días de racha (llevas ${this.diasRacha}) o 1,000 puntos (llevas ${this.puntos}).`;
      return;
    }
    this.lecturaActiva = item;
    this.parrafosActivos = this.generarContenidoSegunEdad(item);
    this.respuestasUsuario = {};
    this.quizEnviado = false;
    this.aciertosQuiz = 0;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cerrarLectura(): void {
    this.detenerLecturaVoz();
    this.lecturaActiva = null;
    this.parrafosActivos = [];
  }

  generarContenidoSegunEdad(item: LecturaItem): string[] {
    if (item.categoria === 'Poemas' && item.versosPoema) {
      return item.versosPoema;
    }
    const objetivoPalabras = this.obtenerCantidadPalabras(item);
    const baseNarrativa: string[] = [
      item.introduccion,
      `Desde el primer momento, los protagonistas de "${item.titulo}" observaron con atención cada detalle de su entorno, sabiendo que cada decisión que tomaran marcaría el rumbo de su jornada y les dejaría un aprendizaje valioso para compartir con toda su comunidad.`,
      item.nudo,
      'A medida que avanzaba la historia, surgieron momentos de reflexión en los que fue necesario pensar con serenidad, escuchar los consejos sabios de quienes tenían más experiencia y recordar que la paciencia y el respeto siempre abren caminos seguros.',
      'Los paisajes descritos en este relato muestran la riqueza de la naturaleza, el sonido del viento entre los árboles, la claridad de los arroyos y la importancia de colaborar unos con otros cuando aparece un obstáculo inesperado.',
      item.desenlace,
      `Finalmente, todos los habitantes del lugar celebraron el desenlace recordando esta enseñanza fundamental: ${item.moraleja}`
    ];

    const bloquesAmpliacion: string[] = [
      'Durante el recorrido por los senderos del relato, cada personaje descubrió nuevas habilidades que antes no sabía que poseía, comprendiendo que practicar todos los días con entusiasmo permite superar cualquier temor inicial.',
      'El diálogo amable entre los protagonistas demostró que escuchar con respeto las ideas de los demás enriquece la convivencia y evita malentendidos innecesarios en los momentos más importantes de la aventura.',
      'Cuando el sol comenzaba a iluminar los valles y las montañas cercanas, la tranquilidad regresó al lugar, confirmando que las acciones realizadas con honestidad, esfuerzo y buen corazón siempre producen frutos duraderos.',
      'Quienes escucharon esta historia de generación en generación la conservaron como una guía práctica para la vida diaria, recordando que cada pequeño acto de bondad transforma positivamente nuestro hogar y nuestra escuela.'
    ];

    const resultado: string[] = [...baseNarrativa];
    let palabrasActuales = resultado.join(' ').trim().split(/\s+/).length;
    let idx = 0;

    while (palabrasActuales < objetivoPalabras) {
      const bloque = bloquesAmpliacion[idx % bloquesAmpliacion.length];
      const faltantes = objetivoPalabras - palabrasActuales;
      const palabrasBloque = bloque.split(/\s+/);
      if (faltantes >= palabrasBloque.length) {
        resultado.splice(resultado.length - 1, 0, bloque);
        palabrasActuales += palabrasBloque.length;
      } else {
        const recorte = palabrasBloque.slice(0, faltantes).join(' ') + '.';
        resultado.splice(resultado.length - 1, 0, recorte);
        palabrasActuales += faltantes;
      }
      idx++;
    }
    return resultado;
  }

  get conteoRealPalabrasActivas(): number {
    return this.parrafosActivos.join(' ').trim().split(/\s+/).length;
  }

  alternarLecturaVoz(): void {
    if (this.leyendoEnVozAlta) {
      this.detenerLecturaVoz();
      return;
    }
    if (!this.lecturaActiva || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const texto = `${this.lecturaActiva.titulo}. ${this.parrafosActivos.join(' ')}`;
    const utterance = new SpeechSynthesisUtterance(texto);
    utterance.lang = 'es-MX';
    utterance.rate = 0.95;
    utterance.onend = () => (this.leyendoEnVozAlta = false);
    utterance.onerror = () => (this.leyendoEnVozAlta = false);
    this.leyendoEnVozAlta = true;
    window.speechSynthesis.speak(utterance);
  }

  detenerLecturaVoz(): void {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    this.leyendoEnVozAlta = false;
  }

  cambiarTamanoFuente(delta: number): void {
    this.tamanoFuentePx = Math.min(26, Math.max(14, this.tamanoFuentePx + delta));
  }

  seleccionarRespuesta(idxPregunta: number, idxOpcion: number): void {
    if (this.quizEnviado) return;
    this.respuestasUsuario[idxPregunta] = idxOpcion;
  }

  async calificarQuiz(): Promise<void> {
    if (!this.lecturaActiva || this.quizEnviado) return;
    const leyendasEstabanBloqueadas = !this.leyendasDesbloqueadas;

    let aciertos = 0;
    this.lecturaActiva.quiz.forEach((q, idx) => {
      if (this.respuestasUsuario[idx] === q.correcta) aciertos++;
    });

    this.aciertosQuiz = aciertos;
    this.quizEnviado = true;

    const ganancia = aciertos * 10;
    if (ganancia > 0) {
      this.puntos = await this.firebaseService.sumarPuntos(ganancia);
      this.lanzarConfeti();
    }

    if (!this.lecturasCompletadasIds.includes(this.lecturaActiva.id)) {
      this.lecturasCompletadasIds.push(this.lecturaActiva.id);
    }

    const pctLectura = Math.min(
      100,
      Math.round((this.lecturasCompletadasIds.length / this.catalogoLecturas.length) * 100)
    );
    localStorage.setItem('apilando_progreso_lectura', String(pctLectura));

    const datosActuales: any = await this.firebaseService.obtenerDatosUsuario();
    const progresoPadresPrevio = datosActuales?.progresoPadres || {};
    const porModuloPrevio = progresoPadresPrevio.porModulo || {};
    const progresoPadresActualizado = {
      ...progresoPadresPrevio,
      actualizadoEl: new Date().toISOString(),
      porModulo: {
        ...porModuloPrevio,
        lectura: {
          ...(porModuloPrevio.lectura || {}),
          nombre: 'Comprensión Lectora',
          testsCompletados: this.lecturasCompletadasIds.length,
          totalTests: this.catalogoLecturas.length,
          porcentaje: pctLectura
        }
      }
    };
    localStorage.setItem('apilando_progreso_padres', JSON.stringify(progresoPadresActualizado));

    const actualizado = await this.firebaseService.registrarActividadCompletada(
      0,
      {
        puntos: this.puntos,
        lecturasCompletadas: this.lecturasCompletadasIds,
        progresoPadres: progresoPadresActualizado
      },
      'Lectura'
    );

    if (actualizado) {
      this.diasRacha = Number(actualizado.racha ?? actualizado.rachaDias ?? this.diasRacha);
    }

    if (leyendasEstabanBloqueadas && this.leyendasDesbloqueadas) {
      this.notificarDesbloqueoLeyendas();
    }
    this.cdr.detectChanges();
  }

  manejarErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement;
    const paso = img.dataset['intento'] || '0';
    if (paso === '0' && img.src.endsWith('.png')) {
      img.dataset['intento'] = '1';
      img.src = img.src.replace(/\.png$/, '.jpg');
      return;
    }
    if (paso === '1' && img.src.endsWith('.jpg')) {
      img.dataset['intento'] = '2';
      img.src = img.src.replace(/\.jpg$/, '.jpeg');
      return;
    }
    if (paso !== '3') {
      img.dataset['intento'] = '3';
      img.src = 'logo.png';
    }
  }

  lanzarConfeti(): void {
    const confettiFn = (window as any).confetti;
    if (typeof confettiFn === 'function') {
      confettiFn({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
      return;
    }
    const colores = ['#f9a8d4', '#fde047', '#86efac', '#93c5fd', '#d8b4fe'];
    for (let i = 0; i < 40; i++) {
      const pieza = document.createElement('div');
      pieza.style.position = 'fixed';
      pieza.style.left = `${Math.random() * 100}vw`;
      pieza.style.top = '-12px';
      pieza.style.width = '10px';
      pieza.style.height = '10px';
      pieza.style.borderRadius = i % 2 === 0 ? '50%' : '2px';
      pieza.style.backgroundColor = colores[i % colores.length];
      pieza.style.zIndex = '99999';
      pieza.style.pointerEvents = 'none';
      pieza.style.transition = 'transform 1.6s ease-out, opacity 1.6s ease-out';
      document.body.appendChild(pieza);

      requestAnimationFrame(() => {
        const xDesvio = (Math.random() - 0.5) * 200;
        pieza.style.transform = `translate(${xDesvio}px, 100vh) rotate(${Math.random() * 720}deg)`;
        pieza.style.opacity = '0';
      });
      setTimeout(() => pieza.remove(), 1700);
    }
  }

  volverAlPanel(): void {
    this.detenerLecturaVoz();
    this.router.navigate(['/panel']);
  }
}
