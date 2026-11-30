import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { FirebaseService } from '../../services/firebase.service';

export type GrupoEdadMate = '6-7' | '8-9' | '10-12';

export interface EjercicioTema {
  pregunta: string;
  respuestaCorrecta: number;
  opciones: number[];
}

export interface TemaMatematicas {
  id: string;
  titulo: string;
  grupoEdad: GrupoEdadMate;
  videosEmbed: string[];
  explicacion500Palabras: string;
  ejercicios: EjercicioTema[];
}

export interface RetoTabla {
  tabla: number;
  multiplicador: number;
  resultado: number;
  opciones: number[];
}

@Component({
  selector: 'app-matematicas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './matematicas.html',
  styleUrl: './matematicas.css'
})
export class Matematicas implements OnInit {
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);
  private firebaseService = inject(FirebaseService);

  puntos: number = 0;
  edadNino: number = 8;
  grupoEdadActivo: GrupoEdadMate = '8-9';
  temasCompletadosIds: string[] = [];

  vistaActiva: 'clases' | 'tablas' = 'clases';

  temaSeleccionado: TemaMatematicas | null = null;
  mostrarExplicacionCompleta: boolean = false;
  indiceEjercicioTema: number = 0;
  respuestaEjercicioInput: number | null = null;
  mensajeFeedbackTema: string = '';
  esCorrectoTema: boolean | null = null;
  aciertosTema: number = 0;

  tablasDisponibles: number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10];
  tablasDominadas: number[] = [];
  tablaElegida: number | 'todas' = 2;
  modoRespuesta: 'botones' | 'escribir' = 'botones';
  mostrandoRepasoTabla: boolean = false;
  jugandoTablas: boolean = false;

  retosTablas: RetoTabla[] = [];
  indiceRetoTabla: number = 0;
  respuestaTablaInput: number | null = null;
  aciertosPartidaTablas: number = 0;
  feedbackTabla: string = '';
  estadoRespuestaTabla: 'correcto' | 'incorrecto' | null = null;
  partidaTablasTerminada: boolean = false;

  bancoTemas: TemaMatematicas[] = [
    // ==================== GRUPO 6 A 7 AÑOS ====================
    {
      id: 'm_6_1',
      grupoEdad: '6-7',
      titulo: '1. Los Números del 1 al 100 y Conteo',
      videosEmbed: [
        'https://www.youtube.com/embed/uIM81mUTbbo',
        'https://www.youtube.com/embed/e1oVA_pY2PY'
      ],
      explicacion500Palabras: `Contar del 1 al 100 es como subir una gran escalera mágica donde cada escalón tiene su propio nombre y lugar especial. Al principio comenzamos con los números más pequeños, del 1 al 9, que caben en los dedos de nuestras manos y nos ayudan a contar juguetes, frutas o pasos. Cuando llegamos al número 10, descubrimos algo maravilloso: hemos formado nuestra primera decena completa. A partir de ahí, los números empiezan a trabajar en equipo, juntando una cifra para los grupos de diez y otra cifra para los elementos sueltos que quedan a la derecha.

Entre el 11 y el 19 encontramos nombres muy divertidos como once, doce, trece, catorce y quince, que parecen palabras únicas, y luego vienen dieciséis, diecisiete, dieciocho y diecinueve, que literalmente significan "diez y seis", "diez y siete", "diez y ocho" y "diez y nueve". Una vez que llegamos al 20, la familia del veinte nos acompaña hasta el 29: veintiuno, veintidós, veintitrés... ¡todos pegaditos en una sola palabra!

A partir del número 30, contar se vuelve todavía más ordenado y sencillo porque las familias siguen exactamente el mismo patrón. Tenemos la familia del treinta (30), cuarenta (40), cincuenta (50), sesenta (60), setenta (70), ochenta (80) y noventa (90). En todas estas familias solo tienes que decir el nombre de la decena, agregar la letra "y" y mencionar el número del 1 al 9 que le acompaña, por ejemplo: cuarenta y cinco, sesenta y ocho o noventa y dos. Si observas una tabla numérica del 1 al 100, notarás que todos los números de una misma columna terminan en el mismo dígito: 4, 14, 24, 34, 44, 54, 64, 74, 84 y 94.

Además de contar de uno en uno hacia adelante, dominar los números hasta el 100 significa aprender a contar hacia atrás como en el despegue de un cohete espacial (10, 9, 8, 7...) y a dar saltos rápidos de 2 en 2, de 5 en 5 o de 10 en 10. Contar de 10 en 10 (10, 20, 30, 40, 50, 60, 70, 80, 90, 100) es un súper poder matemático que te permite contar colecciones muy grandes en pocos segundos. Cuando finalmente llegas al 100, has completado una centena entera, formada por diez grupos de diez. Practicar el conteo todos los días en casa, contando escalones, cucharas o bloques de construcción, entrena tu cerebro para reconocer patrones y prepararte para sumar y restar con total seguridad.`,
      ejercicios: this.generarEjerciciosConteo67()
    },
    {
      id: 'm_6_2',
      grupoEdad: '6-7',
      titulo: '2. Sumas Sencillas con Objetos',
      videosEmbed: ['https://www.youtube.com/embed/FY5oSo9bFwM'],
      explicacion500Palabras: `Sumar significa juntar, reunir o agregar cosas para saber cuántas tenemos en total. Imagina que tienes 3 manzanas rojas en tu lonchera y tu mamá te regala 2 manzanas verdes más. Si las pones todas juntas sobre la mesa y las cuentas una por una, descubrirás que ahora tienes 5 manzanas. En matemáticas, esa acción tan cotidiana se escribe con el signo de más (+), que parece una crucecita amigable, y el signo de igual (=), que nos muestra el resultado final: 3 + 2 = 5.

Cuando estamos empezando a sumar, usar objetos reales como lápices de colores, fichas, frijolitos, bloques o nuestros propios dedos es la mejor estrategia del mundo. Los objetos nos permiten ver con nuestros propios ojos cómo crece una colección cuando le agregamos elementos. Cada número que juntamos en una suma recibe el nombre de sumando, y el resultado final se llama suma o total. Una propiedad mágica de la suma es que no importa el orden en que juntes los grupos: siempre obtendrás exactamente la misma cantidad. Si tienes 4 carritos azules y agregas 3 rojos tendrás 7, y si empiezas con 3 rojos y agregas 4 azules también tendrás 7.

Otro truco fantástico para sumar más rápido sin tener que volver a contar desde el número uno es guardar el número más grande en tu cabeza y seguir contando hacia adelante. Por ejemplo, si quieres resolver 6 + 3, guarda el 6 en tu mente y levanta 3 dedos para decir: "siete, ocho, nueve". ¡Listo! Llegaste al 9 en la mitad del tiempo. También es muy importante conocer al número cero (0) en las sumas: como el cero representa que no agregamos nada nuevo, cualquier cantidad más cero sigue siendo exactamente el mismo número (por ejemplo, 8 + 0 = 8).

Practicar sumas con objetos todos los días te ayuda a resolver situaciones reales, como saber cuántos puntos llevas en un juego, cuántas estampas tienes repetidas o cuántas galletas necesitamos repartir entre amigos. Cuanto más practiques juntando grupos pequeños, más rápido reconocerás de memoria las combinaciones que suman 10, como 5 + 5, 6 + 4, 7 + 3, 8 + 2 y 9 + 1.`,
      ejercicios: this.generarEjerciciosSuma67()
    },
    {
      id: 'm_6_3',
      grupoEdad: '6-7',
      titulo: '3. Restas Básicas: Quitar y Contar',
      videosEmbed: ['https://www.youtube.com/embed/42vjqtleG9E'],
      explicacion500Palabras: `Restar es la operación contraria a sumar: en lugar de juntar o agregar elementos, restar significa quitar, regalar, gastar o averiguar cuánto falta para llegar a una cantidad. Su símbolo es una rayita horizontal llamada signo menos (-). Imagina que tienes un plato con 7 galletas recién horneadas y te comes 2 galletas. Para saber cuántas galletas quedan en el plato, quitamos 2 del grupo original y contamos las que permanecen: nos quedan 5 galletas. Matemáticamente escribimos 7 - 2 = 5.

Al igual que en las sumas, usar objetos físicos o dibujos donde puedas tachar los elementos que se van es una herramienta excelente para comprender la resta. Si dibujas 9 globos y tachas 4 porque se fueron volando al cielo, solo tienes que contar los globos que quedaron sin tachar para descubrir que el resultado es 5. En una resta, el número más grande siempre va al principio porque representa el total que teníamos antes de quitar nada. No podemos quitar 8 dulces si en la bolsa solo había 5.

También podemos resolver restas contando hacia atrás en nuestra recta numérica mental. Si tenemos 8 - 3, nos paramos en el número 8 y damos tres saltitos hacia atrás: "siete, seis, cinco". Otra forma muy útil de entender la resta es comparando dos grupos para ver la diferencia entre ellos. Si tú tienes 6 canicas y tu amigo tiene 4 canicas, restar 6 - 4 nos dice que tú tienes 2 canicas más que él, o que a tu amigo le faltan 2 canicas para alcanzarte.

Cuando restamos cero a cualquier número (por ejemplo, 6 - 0), el resultado sigue siendo 6 porque no quitamos absolutamente nada. Y cuando restamos un número consigo mismo (como 5 - 5), el resultado siempre es 0 porque nos llevamos todo lo que había. Dominar la resta te convierte en un detective matemático capaz de calcular cuánto cambio te sobra en la tienda o cuántos días faltan para tu cumpleaños.`,
      ejercicios: this.generarEjerciciosResta67()
    },
    {
      id: 'm_6_4',
      grupoEdad: '6-7',
      titulo: '4. Figuras Geométricas Básicas',
      videosEmbed: ['https://www.youtube.com/embed/CC_SXuBXu_U'],
      explicacion500Palabras: `Si miras con atención a tu alrededor, descubrirás que todo el mundo está construido con figuras geométricas. La ventana de tu cuarto, la rueda de una bicicleta, una rebanada de pizza y la pantalla de una tableta tienen formas muy especiales que podemos identificar por sus lados y sus esquinas, llamadas vértices. Las cuatro figuras geométricas básicas planas son el círculo, el cuadrado, el triángulo y el rectángulo.

El círculo es una figura completamente redonda y curva que no tiene ningún lado recto ni ninguna esquina. Puedes verlo en una moneda, en el sol, en un reloj de pared o en un plato. Como no tiene esquinas, un círculo puede rodar suavemente. En cambio, el triángulo es una figura formada por 3 lados rectos que se unen en 3 esquinas o vértices. Su nombre viene precisamente de "tres ángulos". Encontramos triángulos en los techos de las casas, en los señalamientos de tránsito y en un trozo de sandía.

El cuadrado es una figura muy ordenada y equilibrada: tiene exactamente 4 lados rectos y 4 esquinas, pero su característica más importante es que todos sus cuatro lados miden exactamente lo mismo. Un dado visto de frente, una servilleta doblada o una loseta del piso son buenos ejemplos de cuadrados. Por su parte, el rectángulo también tiene 4 lados rectos y 4 esquinas como el cuadrado, pero se diferencia porque tiene dos lados largos iguales y dos lados cortos iguales. Piensa en una puerta, un libro, un billete o una cancha de fútbol: todos son rectángulos.

Aprender a distinguir estas cuatro figuras observando cuántos lados tienen y si esos lados son iguales o diferentes desarrolla tu visión espacial y tu creatividad. Con estas cuatro formas básicas puedes dibujar robots, castillos, cohetes, trenes y animales, combinando triángulos para los techos, rectángulos para los cuerpos y círculos para las ruedas.`,
      ejercicios: this.generarEjerciciosFiguras67()
    },
    {
      id: 'm_6_5',
      grupoEdad: '6-7',
      titulo: '5. Decenas y Unidades',
      videosEmbed: ['https://www.youtube.com/embed/eC6-OOfx1tQ'],
      explicacion500Palabras: `Para entender cómo funcionan los números de dos cifras, los matemáticos inventaron un sistema súper inteligente basado en agrupar de diez en diez. Imagina que tienes muchos palitos de madera sueltos sobre la mesa. Cada palito individual se llama una unidad y vale 1. Contar 34 palitos sueltos uno por uno puede tomar bastante tiempo y es fácil equivocarse, pero si cada vez que juntas 10 palitos los amarras con una liga formando un paquetito, acabas de crear una decena.

Una decena es exactamente un grupo de 10 unidades. Así, en lugar de contar 34 palitos sueltos, puedes hacer 3 paquetes de diez (3 decenas) y dejar 4 palitos sueltos al lado (4 unidades). Cuando escribimos el número 34, el lugar que ocupa cada cifra nos dice cuánto vale: el número de la derecha siempre representa las unidades sueltas (el 4), y el número de la izquierda representa cuántas decenas completas tenemos (el 3, que vale 30 unidades).

Este orden posicional es clave en las matemáticas. Observa la diferencia entre el número 15 y el número 51: ambos usan los mismos dígitos, el 1 y el 5, pero no valen lo mismo. El 15 tiene 1 decena y 5 unidades (10 + 5), mientras que el 51 tiene 5 decenas y 1 unidad (50 + 1), ¡que es mucho más grande! Para practicar en casa o en el cuaderno, solemos usar el color azul para las unidades y el color rojo para las decenas, dibujando cuadritos pequeños para las unidades y barras largas de diez cuadritos para las decenas.

Comprender las decenas y unidades hace que sumar y restar números grandes sea pan comido, porque nos enseña a sumar unidades con unidades y decenas con decenas de manera ordenada y sin confusiones.`,
      ejercicios: this.generarEjerciciosDecenas67()
    },
    {
      id: 'm_6_6',
      grupoEdad: '6-7',
      titulo: '6. Patrones y Secuencias Lógicas',
      videosEmbed: ['https://www.youtube.com/embed/TlxG2HGcQRA'],
      explicacion500Palabras: `Un patrón es una regla oculta que se repite una y otra vez de forma ordenada. Cuando descubrimos esa regla, podemos adivinar qué sigue en una fila de colores, sonidos, figuras o números. Los patrones están en todas partes: en las rayas de una cebra, en los días de la semana que siempre se repiten en el mismo orden, en las estaciones del año y en el ritmo de tu canción favorita cuando aplaudes.

Para resolver una secuencia lógica, primero debes observar con ojos de detective los primeros elementos para encontrar el núcleo del patrón, es decir, el grupo que se repite. Por ejemplo, si ves una fila que dice: rojo, azul, rojo, azul, rojo... el núcleo que se repite es "rojo, azul", así que ya sabes con seguridad que el siguiente color debe ser azul. También existen patrones de tres elementos, como círculo, cuadrado, triángulo, círculo, cuadrado, triángulo.

En matemáticas, las secuencias numéricas funcionan con la misma lógica, pero la regla oculta suele ser sumar o restar siempre la misma cantidad. Observa esta secuencia: 2, 4, 6, 8, 10... Si te fijas bien, cada número se obtiene sumando 2 al anterior, por lo que el siguiente número será 12. También puedes encontrar secuencias que van hacia atrás, como 20, 18, 16, 14, donde la regla es restar 2 en cada paso.

Trabajar con patrones y secuencias lógicas entrena tu mente para pensar de manera ordenada, anticipar resultados y resolver problemas complejos paso a paso. Es uno de los ejercicios favoritos de los científicos y programadores porque enseña a descubrir cómo están organizadas las cosas.`,
      ejercicios: this.generarEjerciciosPatrones67()
    },

    // ==================== GRUPO 8 A 9 AÑOS ====================
    {
      id: 'm_8_1',
      grupoEdad: '8-9',
      titulo: '1. Tablas de Multiplicar Facilitadas',
      videosEmbed: ['https://www.youtube.com/embed/stDJ0k6i1mQ'],
      explicacion500Palabras: `Multiplicar es una forma rápida y brillante de hacer sumas donde todos los números son iguales. Imagina que tienes 4 bolsas y en cada bolsa hay 3 dulces. En lugar de sumar 3 + 3 + 3 + 3, puedes multiplicar 4 × 3, que significa "4 veces el 3", y obtener 12 al instante. El signo de multiplicar (×) se lee como "por" o "veces", los números que se multiplican se llaman factores y el resultado se llama producto.

Aprender las tablas del 2 al 10 tiene trucos geniales que hacen que no tengas que memorizar todo desde cero. Primero está la propiedad conmutativa: el orden de los factores no altera el producto. Eso significa que 3 × 7 da exactamente lo mismo que 7 × 3 (21). Así que cada vez que aprendes una multiplicación, en realidad estás aprendiendo dos al mismo tiempo, reduciendo el esfuerzo a la mitad.

Además, cada tabla tiene su propia personalidad. La tabla del 2 consiste simplemente en calcular el doble de un número (2 × 6 es el doble de 6, es decir, 12). La tabla del 5 siempre termina en 0 o en 5 (5, 10, 15, 20, 25...), exactamente igual que los minutos en un reloj de manecillas. La tabla del 10 es la más veloz de todas: solo tienes que escribir el mismo número y agregarle un cero a la derecha (10 × 8 = 80).

La tabla del 9 tiene un secreto mágico con tus diez dedos: pon tus manos abiertas frente a ti y baja el dedo correspondiente al número por el que vas a multiplicar. Por ejemplo, para 9 × 4, baja el cuarto dedo empezando desde la izquierda. Los dedos que quedan levantados a la izquierda del dedo doblado son las decenas (3) y los dedos levantados a la derecha son las unidades (6), formando el 36. Dominar las tablas de multiplicar es la llave maestra que te abrirá las puertas de la división, las fracciones y el cálculo mental rápido.`,
      ejercicios: this.generarEjerciciosTablas89()
    },
    {
      id: 'm_8_2',
      grupoEdad: '8-9',
      titulo: '2. Introducción a la División',
      videosEmbed: ['https://www.youtube.com/embed/xNCGGEKh14s'],
      explicacion500Palabras: `Dividir es repartir una cantidad en partes exactamente iguales para que a todos les toque lo mismo sin hacer trampas. Imagina que tienes 12 rebanadas de pizza y quieres repartirlas en partes iguales entre 3 amigos. Si vas entregando una rebanada a cada amigo por turnos hasta que se acaben, verás que cada uno recibe 4 rebanadas. En matemáticas escribimos 12 ÷ 3 = 4, usando el signo de división (÷).

La división es la operación inversa a la multiplicación, lo que significa que si ya sabes multiplicar, ¡ya sabes dividir! Cuando te preguntan cuánto es 20 ÷ 4, en realidad solo tienes que buscar qué número multiplicado por 4 te da 20. Como 4 × 5 = 20, la respuesta de 20 ÷ 4 es 5. Por eso decimos que la multiplicación y la división son mejores amigas.

Cada parte de una división tiene su nombre propio: el número grande que vamos a repartir se llama dividendo (el 20), el número de grupos entre los que repartimos se llama divisor (el 4), el resultado que le toca a cada grupo se llama cociente (el 5) y lo que sobra cuando el reparto no es exacto se llama residuo o resto. Por ejemplo, si repartes 13 caramelos entre 4 niños, a cada niño le tocan 3 caramelos (3 × 4 = 12) y sobra 1 caramelo en la bolsa, que es el residuo.

Aprender a dividir nos permite resolver problemas de la vida diaria como repartir cartas en un juego de mesa, organizar equipos de fútbol con la misma cantidad de jugadores o saber cuántas cajas necesitamos para guardar una colección.`,
      ejercicios: this.generarEjerciciosDivision89()
    },
    {
      id: 'm_8_3',
      grupoEdad: '8-9',
      titulo: '3. Fracciones Básicas (Medios y cuartos)',
      videosEmbed: ['https://www.youtube.com/embed/37DTLwh8sUc'],
      explicacion500Palabras: `Cuando partimos un objeto entero —como una manzana, una barra de chocolate o una pizza— en pedazos del mismo tamaño, nacen las fracciones. Una fracción sirve para representar una o varias partes de un entero que ha sido dividido en partes iguales. Se escribe con dos números separados por una línea horizontal: el número de arriba se llama numerador y nos dice cuántas partes tomamos o comemos; el número de abajo se llama denominador y nos indica en cuántas partes iguales se cortó el entero en total.

Las fracciones más comunes que usamos todos los días son los medios y los cuartos. Si cortas una naranja exactamente por la mitad, obtienes dos partes iguales llamadas medios, y cada mitad se escribe como 1/2. Dos medios juntos (2/2) vuelven a formar la naranja entera. Si en cambio cortas una pizza en 4 rebanadas iguales, cada rebanada representa un cuarto y se escribe como 1/4. Si te comes 3 de esas rebanadas, habrás comido 3/4 de la pizza.

Un detalle muy curioso de las fracciones es que cuanto más grande sea el denominador, más pequeños serán los pedazos, porque tienes que repartir el mismo entero entre más personas. Por eso 1/2 de un pastel es más grande que 1/4 del mismo pastel, y 2/4 equivalen exactamente a 1/2. Comprender las fracciones te ayuda a leer recetas de cocina, medir horas en un reloj (como "las tres y cuarto" o "las cinco y media") y compartir alimentos de forma justa.`,
      ejercicios: this.generarEjerciciosFracciones89()
    },
    {
      id: 'm_8_4',
      grupoEdad: '8-9',
      titulo: '4. Sumas y Restas con Llevada',
      videosEmbed: ['https://www.youtube.com/embed/k46QCr1GofU'],
      explicacion500Palabras: `Cuando sumamos o restamos números de dos o tres cifras, colocamos los números uno debajo del otro alineando siempre las unidades con las unidades, las decenas con las decenas y las centenas con las centenas, empezando a calcular siempre por la columna de la derecha (las unidades). A veces, al sumar la columna de las unidades obtenemos un número de dos cifras, como 14. Como en la casilla de las unidades solo cabe un dígito, dejamos el 4 abajo y "llevamos" el 1 (que es una decena completa) arriba de la columna de las decenas para sumarlo con ellas. A esto lo llamamos suma con llevada.

En la resta con llevada (también llamada resta pidiendo prestado) sucede lo contrario: cuando el dígito de arriba en las unidades es más pequeño que el de abajo, por ejemplo en 42 - 17, no podemos quitar 7 a 2 directamente. Entonces el 2 le pide prestada 1 decena al 4 vecino. El 4 se convierte en 3, y esa decena prestada se suma al 2 convirtiéndolo en 12. Ahora sí podemos restar 12 - 7 = 5 en las unidades, y en las decenas restamos 3 - 1 = 2, obteniendo 25 como resultado final.

El secreto para nunca equivocarse en sumas y restas con llevada es mantener las columnas bien derechitas, anotar con un número pequeñito arriba lo que llevamos o pedimos prestado, y practicar paso a paso con calma.`,
      ejercicios: this.generarEjerciciosLlevada89()
    },
    {
      id: 'm_8_5',
      grupoEdad: '8-9',
      titulo: '5. Perímetro y Geometría Plana',
      videosEmbed: ['https://www.youtube.com/embed/d3rI0ONOMMY'],
      explicacion500Palabras: `En geometría plana estudiamos figuras dibujadas sobre una superficie lisa, como una hoja de papel. Una de las medidas más útiles de cualquier polígono —es decir, una figura cerrada con lados rectos— es su perímetro. La palabra perímetro viene del griego y significa "medir alrededor". Imagina que eres una hormiguita que camina por toda la orilla exterior de un parque rectangular hasta regresar exactamente al punto donde empezó: la distancia total que caminaste es el perímetro.

Calcular el perímetro es muy sencillo: solo tienes que sumar la longitud de todos los lados de la figura. Si tienes un triángulo cuyos lados miden 5 cm, 5 cm y 4 cm, su perímetro es 5 + 5 + 4 = 14 cm. Si tienes un cuadrado donde cada lado mide 6 metros, puedes sumar 6 + 6 + 6 + 6 o multiplicar 4 × 6 para obtener 24 metros de perímetro. En un rectángulo de 8 cm de largo y 3 cm de ancho, sumamos los cuatro lados: 8 + 3 + 8 + 3 = 22 cm.

El perímetro se utiliza constantemente en la vida real: cuando un carpintero mide cuánta madera necesita para hacer el marco de una pintura, cuando se coloca una cerca alrededor de un jardín o cuando se pega cinta decorativa alrededor de una tarjeta.`,
      ejercicios: this.generarEjerciciosPerimetro89()
    },
    {
      id: 'm_8_6',
      grupoEdad: '8-9',
      titulo: '6. Unidades de Medida (Metro, litro y kilo)',
      videosEmbed: ['https://www.youtube.com/embed/u3Yz4HCF4uQ'],
      explicacion500Palabras: `Medir significa comparar una característica de un objeto con una unidad estándar que todo el mundo entiende igual. Para medir qué tan largo o alto es algo —como tu estatura o el ancho de tu salón— usamos el metro (m). Si necesitamos medir objetos más pequeños como un lápiz o una goma, dividimos el metro en 100 partes iguales llamadas centímetros (cm), que son los que aparecen en tu regla escolar. Un metro tiene exactamente 100 centímetros.

Cuando queremos saber cuánto líquido cabe dentro de una botella, una jarra o una pecera, medimos su capacidad usando el litro (L). Una botella grande de agua suele tener 1 litro, y si la repartimos en vasos medianos nos alcanza para 4 vasos de un cuarto de litro cada uno. Para cantidades pequeñitas como una cucharada de jarabe usamos el mililitro (ml); 1 litro equivale a 1,000 mililitros.

Por último, cuando queremos saber qué tan pesado es un objeto —como una bolsa de manzanas, una mochila o nuestra mascota— medimos su masa usando el kilogramo o kilo (kg). Para cosas muy ligeras como una carta o una pluma usamos el gramo (g); 1 kilogramo equivale exactamente a 1,000 gramos, y medio kilo son 500 gramos. Conocer el metro, el litro y el kilo te permite entender etiquetas, recetas y distancias en cualquier lugar.`,
      ejercicios: this.generarEjerciciosMedidas89()
    },

    // ==================== GRUPO 10 A 12 AÑOS ====================
    {
      id: 'm_10_1',
      grupoEdad: '10-12',
      titulo: '1. Operaciones con Fracciones y Decimales',
      videosEmbed: ['https://www.youtube.com/embed/zBAOT2vUFPI'],
      explicacion500Palabras: `Las fracciones y los números decimales son dos formas diferentes de expresar exactamente la misma cantidad: partes que no llegan a completar un entero o que lo superan por una porción. Por ejemplo, la fracción 1/2 equivale al número decimal 0.5, y 3/4 equivale a 0.75. Para convertir cualquier fracción en número decimal solo tienes que dividir el numerador entre el denominador.

Cuando sumamos o restamos fracciones con el mismo denominador, el proceso es directo: mantenemos el denominador igual y sumamos o restamos únicamente los numeradores (por ejemplo, 2/5 + 1/5 = 3/5). Si los denominadores son diferentes, buscamos fracciones equivalentes con un denominador común —usando el mínimo común múltiplo o el método cruzado— antes de operar. En cambio, para multiplicar fracciones multiplicamos numerador por numerador y denominador por denominador en línea recta, y para dividirlas multiplicamos en cruz.

Por su parte, los números decimales tienen una parte entera a la izquierda del punto decimal y una parte decimal a la derecha formada por décimos, centésimos y milésimos. La regla de oro al sumar o restar decimales es alinear verticalmente el punto decimal de todos los números, rellenando con ceros a la derecha si hace falta para igualar cifras. Al multiplicar decimales, operamos como si fueran enteros y al final contamos cuántos dígitos decimales había en total entre ambos factores para colocar el punto en el resultado. Dominar ambos lenguajes numéricos te da precisión total en finanzas, ciencias y mediciones.`,
      ejercicios: this.generarEjerciciosDecimales1012()
    },
    {
      id: 'm_10_2',
      grupoEdad: '10-12',
      titulo: '2. Porcentajes y Regla de Tres',
      videosEmbed: ['https://www.youtube.com/embed/N1vl94ySy94'],
      explicacion500Palabras: `Un porcentaje, representado por el símbolo %, significa "por cada cien" y es una fracción cuyo denominador siempre es 100. Decir que una batería tiene 50% de carga significa que tiene 50 de cada 100 partes, es decir, exactamente la mitad (0.50). De igual forma, el 25% representa la cuarta parte, el 10% es la décima parte y el 100% representa la totalidad completa de algo.

Para calcular el porcentaje de una cantidad puedes multiplicar el número por el porcentaje y dividir el resultado entre 100. Por ejemplo, si una mochila cuesta $400 y tiene un 20% de descuento, multiplicas 400 × 20 = 8,000 y divides entre 100, obteniendo $80 de ahorro, por lo que pagarás $320.

La regla de tres simple directa es una herramienta extraordinaria que trabaja mano a mano con los porcentajes y la proporcionalidad. Nos permite encontrar un cuarto valor desconocido cuando conocemos tres datos relacionados proporcionalmente. Para aplicarla, ordenamos los datos en dos columnas iguales, multiplicamos en diagonal los dos valores conocidos y dividimos entre el número que quedó solo frente a la incógnita. Esta técnica resuelve desde cálculos de descuentos en tiendas hasta conversiones de recetas, velocidades de viaje y escalas en mapas.`,
      ejercicios: this.generarEjerciciosPorcentajes1012()
    },
    {
      id: 'm_10_3',
      grupoEdad: '10-12',
      titulo: '3. Potenciación y Raíz Cuadrada',
      videosEmbed: ['https://www.youtube.com/embed/-K0ZSm9IPeY'],
      explicacion500Palabras: `Así como la multiplicación abrevia una suma de sumandos iguales, la potenciación es la operación que abrevia una multiplicación donde el mismo factor se repite varias veces. Una potencia consta de dos elementos: la base, que es el número grande que se multiplica por sí mismo, y el exponente, que es el número pequeño escrito arriba a la derecha que indica cuántas veces aparece la base como factor. Por ejemplo, 2⁴ (dos elevado a la cuarta potencia) significa 2 × 2 × 2 × 2 = 16. Cuando el exponente es 2 decimos "al cuadrado" (como 5² = 25) y cuando es 3 decimos "al cubo" (como 3³ = 27). Recuerda dos reglas clave: todo número elevado a la potencia 1 es igual a sí mismo, y todo número distinto de cero elevado a la potencia 0 es igual a 1.

La radicación —y en especial la raíz cuadrada (√)— es la operación inversa a elevar al cuadrado. Calcular la raíz cuadrada de un número consiste en descubrir qué número positivo multiplicado por sí mismo da como resultado la cantidad dentro del radical. Por ejemplo, √36 = 6 porque 6 × 6 = 36, y √81 = 9 porque 9 × 9 = 81. A los números como 1, 4, 9, 16, 25, 36, 49, 64, 81 y 100 se les llama cuadrados perfectos porque tienen raíz cuadrada exacta. Entender potencias y raíces es fundamental para calcular áreas, volúmenes, crecimiento poblacional y teoremas geométricos.`,
      ejercicios: this.generarEjerciciosPotencias1012()
    },
    {
      id: 'm_10_4',
      grupoEdad: '10-12',
      titulo: '4. Áreas y Volúmenes de Cuerpos Geométricos',
      videosEmbed: ['https://www.youtube.com/embed/yY5beo7bXao'],
      explicacion500Palabras: `Mientras el perímetro mide únicamente el contorno exterior de una figura, el área mide toda la superficie interior que ocupa una figura plana, expresándose siempre en unidades cuadradas como centímetros cuadrados (cm²) o metros cuadrados (m²). Cada figura tiene su fórmula: el área de un rectángulo se obtiene multiplicando base por altura (A = b × h); el área de un cuadrado es lado por lado (A = l²); el área de un triángulo es base por altura dividido entre dos (A = [b × h] ÷ 2) porque todo triángulo es la mitad de un rectángulo; y el área de un círculo es Pi multiplicado por el radio al cuadrado (A = π × r², donde π ≈ 3.14).

Cuando damos el salto de las figuras planas en dos dimensiones a los cuerpos geométricos en tres dimensiones —que tienen largo, ancho y alto—, calculamos su volumen, es decir, el espacio interior que ocupan, expresado en unidades cúbicas (cm³ o m³). Para obtener el volumen de un prisma rectangular o caja, multiplicamos largo × ancho × alto. En el caso de un cubo donde todas sus aristas miden lo mismo, elevamos la medida de su lado al cubo (V = l³). Dominar áreas y volúmenes permite calcular cuánta pintura cubre una pared, cuánta agua llena una piscina o qué capacidad tiene una caja de empaque.`,
      ejercicios: this.generarEjerciciosAreas1012()
    },
    {
      id: 'm_10_5',
      grupoEdad: '10-12',
      titulo: '5. Ecuaciones de Primer Grado con una Incógnita',
      videosEmbed: ['https://www.youtube.com/embed/IHblqjW8RY8'],
      explicacion500Palabras: `Una ecuación de primer grado es una igualdad matemática en la que aparece un valor desconocido llamado incógnita, que normalmente se representa con la letra x. Puedes imaginar una ecuación como una balanza de dos platillos perfectamente equilibrada: el signo igual (=) está justo en el centro, y todo lo que hagas en un platillo debes hacerlo también en el otro para que la balanza nunca pierda el equilibrio.

Resolver una ecuación significa "despejar la x", es decir, dejarla completamente sola en un lado del signo igual para descubrir cuánto vale. Para lograrlo usamos operaciones inversas al pasar términos de un lado al otro: lo que está sumando pasa restando, lo que está restando pasa sumando, lo que está multiplicando pasa dividiendo y lo que está dividiendo pasa multiplicando. Observa este ejemplo: si tenemos 2x + 5 = 17, primero pasamos el +5 restando al otro lado (2x = 17 - 5, lo que da 2x = 12) y luego pasamos el 2 que multiplica dividiendo (x = 12 ÷ 2), descubriendo que x = 6.

Siempre puedes comprobar si tu ecuación está bien resuelta sustituyendo el valor encontrado en la expresión original: 2(6) + 5 = 12 + 5 = 17. ¡La balanza queda equilibrada! Las ecuaciones son el corazón del álgebra y permiten traducir acertijos y problemas reales a lenguaje matemático.`,
      ejercicios: this.generarEjerciciosEcuaciones1012()
    },
    {
      id: 'm_10_6',
      grupoEdad: '10-12',
      titulo: '6. Estadística Básica: Promedio, Moda y Mediana',
      videosEmbed: ['https://www.youtube.com/embed/0DA7Wtz1ddg'],
      explicacion500Palabras: `La estadística nos ayuda a organizar, analizar e interpretar conjuntos de datos para tomar decisiones inteligentes. Cuando tenemos una lista de números —como las calificaciones de un bimestre, las edades de un equipo o las temperaturas de la semana—, existen tres medidas de tendencia central que resumen toda esa información en un solo dato clave: el promedio (o media aritmética), la moda y la mediana.

El promedio se calcula sumando absolutamente todos los valores del grupo y dividiendo el total entre la cantidad de datos que sumaste. Por ejemplo, si tus notas fueron 8, 9 y 10, sumas 8 + 9 + 10 = 27 y divides entre 3 exámenes, obteniendo un promedio de 9.

La moda es el dato más popular, es decir, el valor que más veces se repite dentro del conjunto. En la lista {4, 7, 7, 2, 9, 7, 5}, la moda es el 7 porque aparece tres veces. Si ningún número se repite, decimos que no hay moda, y si dos empates ganan, es bimodal.

Finalmente, la mediana es el valor que queda exactamente en el centro cuando ordenas todos los datos de menor a mayor. Si ordenamos {3, 5, 8, 10, 12}, el número que queda justo en medio es el 8. Si hay una cantidad par de datos, la mediana es el promedio de los dos números centrales. Comprender estas tres medidas te permite analizar encuestas, deportes y gráficas con ojo crítico.`,
      ejercicios: this.generarEjerciciosEstadistica1012()
    }
  ];

  async ngOnInit(): Promise<void> {
    const datosFb = await this.firebaseService.obtenerDatosUsuario();
    if (datosFb) {
      this.puntos = Number(datosFb.puntos ?? 0);
      this.edadNino = Number(datosFb.edad ?? 8);
      this.asignarGrupoPorEdad(this.edadNino);
      if (Array.isArray(datosFb.matematicasCompletados)) {
        this.temasCompletadosIds = datosFb.matematicasCompletados;
      }
    } else {
      const puntosGuardados = localStorage.getItem('apilando_puntos');
      if (puntosGuardados !== null) this.puntos = Number(puntosGuardados);

      const edadGuardada = localStorage.getItem('apilando_edad');
      if (edadGuardada) {
        this.edadNino = Number(edadGuardada);
        this.asignarGrupoPorEdad(this.edadNino);
      }
    }

    const dominadasGuardadas = localStorage.getItem('apilando_tablas_dominadas');
    if (dominadasGuardadas) {
      this.tablasDominadas = JSON.parse(dominadasGuardadas);
    }
  }

  asignarGrupoPorEdad(edad: number): void {
    if (edad <= 7) this.grupoEdadActivo = '6-7';
    else if (edad <= 9) this.grupoEdadActivo = '8-9';
    else this.grupoEdadActivo = '10-12';
  }

  cambiarGrupoEdad(grupo: GrupoEdadMate): void {
    this.grupoEdadActivo = grupo;
    this.temaSeleccionado = null;
  }

  get temasFiltradosPorEdad(): TemaMatematicas[] {
    return this.bancoTemas.filter(t => t.grupoEdad === this.grupoEdadActivo);
  }

  getUrlSegura(url: string): SafeResourceUrl {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  abrirTema(tema: TemaMatematicas): void {
    this.temaSeleccionado = tema;
    this.mostrarExplicacionCompleta = false;
    this.indiceEjercicioTema = 0;
    this.respuestaEjercicioInput = null;
    this.mensajeFeedbackTema = '';
    this.esCorrectoTema = null;
    this.aciertosTema = 0;
  }

  async comprobarEjercicioTema(valorEnviado?: number): Promise<void> {
    if (!this.temaSeleccionado) return;
    const valor = valorEnviado !== undefined ? valorEnviado : Number(this.respuestaEjercicioInput);

    if (valor === null || isNaN(valor)) {
      this.mensajeFeedbackTema = 'Escribe o selecciona un número para comprobar.';
      this.esCorrectoTema = false;
      return;
    }

    const ejercicioActual = this.temaSeleccionado.ejercicios[this.indiceEjercicioTema];
    if (valor === ejercicioActual.respuestaCorrecta) {
      this.esCorrectoTema = true;
      this.aciertosTema++;
      this.puntos += 10;
      localStorage.setItem('apilando_puntos', String(this.puntos));
      this.mensajeFeedbackTema = `¡Excelente! ${valor} es correcto (+10 Pts)`;
      this.lanzarConfeti();
      await this.firebaseService.actualizarDatosUsuario({ puntos: this.puntos });
    } else {
      this.esCorrectoTema = false;
      this.mensajeFeedbackTema = `Casi... La respuesta correcta era ${ejercicioActual.respuestaCorrecta}. ¡Sigue intentando!`;
    }
  }

  async siguienteEjercicioTema(): Promise<void> {
    if (!this.temaSeleccionado) return;
    if (this.indiceEjercicioTema < this.temaSeleccionado.ejercicios.length - 1) {
      this.indiceEjercicioTema++;
      this.respuestaEjercicioInput = null;
      this.mensajeFeedbackTema = '';
      this.esCorrectoTema = null;
    } else {
      this.mensajeFeedbackTema = `¡Completaste los 15 ejercicios con ${this.aciertosTema} aciertos!`;
      if (!this.temasCompletadosIds.includes(this.temaSeleccionado.id)) {
        this.temasCompletadosIds.push(this.temaSeleccionado.id);
      }
      await this.firebaseService.registrarActividadCompletada(0, {
        puntos: this.puntos,
        matematicasCompletados: this.temasCompletadosIds
      });
    }
  }

  esTablaDominada(tabla: number): boolean {
    return this.tablasDominadas.includes(tabla);
  }

  seleccionarTabla(tabla: number | 'todas'): void {
    this.tablaElegida = tabla;
    this.mostrandoRepasoTabla = false;
  }

  get filasRepasoTablaActual(): { a: number; b: number; res: number }[] {
    const base = this.tablaElegida === 'todas' ? 2 : this.tablaElegida;
    return Array.from({ length: 10 }, (_, i) => ({
      a: base,
      b: i + 1,
      res: base * (i + 1)
    }));
  }

  comenzarPartidaTablas(): void {
    this.retosTablas = [];
    for (let i = 0; i < 10; i++) {
      const tabla =
        this.tablaElegida === 'todas'
          ? Math.floor(Math.random() * 9) + 2
          : this.tablaElegida;
      const mult = Math.floor(Math.random() * 10) + 1;
      const res = tabla * mult;

      const opcionesSet = new Set<number>([res]);
      while (opcionesSet.size < 4) {
        const variacion = res + (Math.floor(Math.random() * 11) - 5);
        if (variacion > 0 && variacion !== res) {
          opcionesSet.add(variacion);
        }
      }

      this.retosTablas.push({
        tabla,
        multiplicador: mult,
        resultado: res,
        opciones: Array.from(opcionesSet).sort(() => Math.random() - 0.5)
      });
    }

    this.indiceRetoTabla = 0;
    this.respuestaTablaInput = null;
    this.aciertosPartidaTablas = 0;
    this.feedbackTabla = '';
    this.estadoRespuestaTabla = null;
    this.partidaTablasTerminada = false;
    this.jugandoTablas = true;
  }

  async comprobarRespuestaTabla(valorDirecto?: number): Promise<void> {
    if (this.estadoRespuestaTabla !== null) return;

    const retoActual = this.retosTablas[this.indiceRetoTabla];
    const valorIngresado =
      valorDirecto !== undefined ? valorDirecto : Number(this.respuestaTablaInput);

    if (
      valorDirecto === undefined &&
      (this.respuestaTablaInput === null ||
        String(this.respuestaTablaInput).trim() === '' ||
        isNaN(valorIngresado))
    ) {
      this.feedbackTabla = 'Escribe un número antes de presionar Comprobar.';
      return;
    }

    if (valorIngresado === retoActual.resultado) {
      this.estadoRespuestaTabla = 'correcto';
      this.aciertosPartidaTablas++;
      this.puntos += 10;
      localStorage.setItem('apilando_puntos', String(this.puntos));
      this.feedbackTabla = `¡Muy bien! ${retoActual.tabla} × ${retoActual.multiplicador} = ${retoActual.resultado} (+10 Pts)`;
      this.lanzarConfeti();
      await this.firebaseService.actualizarDatosUsuario({ puntos: this.puntos });
    } else {
      this.estadoRespuestaTabla = 'incorrecto';
      this.feedbackTabla = `Incorrecto. ${retoActual.tabla} × ${retoActual.multiplicador} = ${retoActual.resultado}`;
    }

    setTimeout(() => {
      if (this.indiceRetoTabla < this.retosTablas.length - 1) {
        this.indiceRetoTabla++;
        this.respuestaTablaInput = null;
        this.estadoRespuestaTabla = null;
        this.feedbackTabla = '';
      } else {
        this.finalizarPartidaTablas();
      }
    }, 1200);
  }

  async finalizarPartidaTablas(): Promise<void> {
    this.partidaTablasTerminada = true;
    if (
      this.aciertosPartidaTablas >= 8 &&
      this.tablaElegida !== 'todas' &&
      !this.esTablaDominada(this.tablaElegida)
    ) {
      this.tablasDominadas.push(this.tablaElegida);
      localStorage.setItem('apilando_tablas_dominadas', JSON.stringify(this.tablasDominadas));
      this.lanzarConfeti();
    }

    await this.firebaseService.registrarActividadCompletada(0, {
      puntos: this.puntos
    });
  }

  lanzarConfeti(): void {
    const confettiFn = (window as any).confetti;
    if (typeof confettiFn === 'function') {
      confettiFn({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    }
  }

  volverAlPanel(): void {
    this.router.navigate(['/panel']);
  }

  private generarEjerciciosConteo67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i + 1) * 5;
      return {
        pregunta: `¿Qué número sigue después del ${base - 1}?`,
        respuestaCorrecta: base,
        opciones: [base - 2, base, base + 1, base + 10]
      };
    });
  }

  private generarEjerciciosSuma67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = (i % 9) + 2;
      const b = ((i * 2) % 8) + 1;
      const res = a + b;
      return {
        pregunta: `Si tienes ${a} manzanas y te dan ${b} más, ¿cuántas tienes? (${a} + ${b})`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + 1, res + 2]
      };
    });
  }

  private generarEjerciciosResta67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = 10 + (i % 10);
      const b = (i % 7) + 2;
      const res = a - b;
      return {
        pregunta: `Había ${a} globos y se volaron ${b}. ¿Cuántos quedan? (${a} - ${b})`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + 1, res + 3]
      };
    });
  }

  private generarEjerciciosFiguras67(): EjercicioTema[] {
    const banco: EjercicioTema[] = [
      { pregunta: '¿Cuántos lados rectos tiene un triángulo?', respuestaCorrecta: 3, opciones: [0, 3, 4, 5] },
      { pregunta: '¿Cuántas esquinas o vértices tiene un cuadrado?', respuestaCorrecta: 4, opciones: [2, 3, 4, 6] },
      { pregunta: '¿Cuántos lados rectos tiene un círculo?', respuestaCorrecta: 0, opciones: [0, 1, 2, 4] },
      { pregunta: '¿Cuántos lados tiene un rectángulo?', respuestaCorrecta: 4, opciones: [3, 4, 5, 6] }
    ];
    return Array.from({ length: 15 }, (_, i) => banco[i % banco.length]);
  }

  private generarEjerciciosDecenas67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const dec = (i % 8) + 1;
      const uni = (i * 3) % 10;
      const res = dec * 10 + uni;
      return {
        pregunta: `¿Qué número se forma con ${dec} decenas y ${uni} unidades?`,
        respuestaCorrecta: res,
        opciones: [res, uni * 10 + dec, res + 10, res - 1]
      };
    });
  }

  private generarEjerciciosPatrones67(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const paso = (i % 3) + 2;
      const inicio = i + 1;
      const res = inicio + paso * 3;
      return {
        pregunta: `Completa la secuencia: ${inicio}, ${inicio + paso}, ${inicio + paso * 2}, ___`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + paso, res + 1]
      };
    });
  }

  private generarEjerciciosTablas89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = (i % 8) + 2;
      const b = ((i + 3) % 9) + 2;
      const res = a * b;
      return {
        pregunta: `Calcula sin pistas: ${a} × ${b} = ?`,
        respuestaCorrecta: res,
        opciones: [res - a, res, res + a, res + 2]
      };
    });
  }

  private generarEjerciciosDivision89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const divisor = (i % 7) + 2;
      const cociente = ((i + 2) % 8) + 2;
      const dividendo = divisor * cociente;
      return {
        pregunta: `Reparte ${dividendo} en ${divisor} partes iguales: ${dividendo} ÷ ${divisor} = ?`,
        respuestaCorrecta: cociente,
        opciones: [cociente - 1, cociente, cociente + 1, cociente + 2]
      };
    });
  }

  private generarEjerciciosFracciones89(): EjercicioTema[] {
    const banco: EjercicioTema[] = [
      { pregunta: '¿Cuántos medios (1/2) forman una pizza entera?', respuestaCorrecta: 2, opciones: [1, 2, 3, 4] },
      { pregunta: '¿Cuántos cuartos (1/4) forman un pastel entero?', respuestaCorrecta: 4, opciones: [2, 3, 4, 8] },
      { pregunta: 'Si partes una barra en 4 y comes 1 pedazo, ¿cuántos cuartos quedan?', respuestaCorrecta: 3, opciones: [1, 2, 3, 4] },
      { pregunta: '¿Cuántos cuartos equivalen a medio litro (1/2)?', respuestaCorrecta: 2, opciones: [1, 2, 3, 4] }
    ];
    return Array.from({ length: 15 }, (_, i) => banco[i % banco.length]);
  }

  private generarEjerciciosLlevada89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = 27 + i * 3;
      const b = 15 + (i % 9);
      const res = a + b;
      return {
        pregunta: `Resuelve la suma con llevada: ${a} + ${b} = ?`,
        respuestaCorrecta: res,
        opciones: [res - 10, res, res + 10, res + 1]
      };
    });
  }

  private generarEjerciciosPerimetro89(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const lado = i + 3;
      const res = lado * 4;
      return {
        pregunta: `¿Cuál es el perímetro de un cuadrado cuyos lados miden ${lado} cm?`,
        respuestaCorrecta: res,
        opciones: [lado * 2, res, res + 4, lado + 4]
      };
    });
  }

  private generarEjerciciosMedidas89(): EjercicioTema[] {
    const banco: EjercicioTema[] = [
      { pregunta: '¿Cuántos centímetros tiene 1 metro?', respuestaCorrecta: 100, opciones: [10, 50, 100, 1000] },
      { pregunta: '¿Cuántos gramos tiene 1 kilogramo?', respuestaCorrecta: 1000, opciones: [100, 250, 500, 1000] },
      { pregunta: '¿Cuántos gramos son medio kilo?', respuestaCorrecta: 500, opciones: [200, 250, 500, 1000] },
      { pregunta: '¿Cuántos mililitros tiene 1 litro?', respuestaCorrecta: 1000, opciones: [10, 100, 500, 1000] }
    ];
    return Array.from({ length: 15 }, (_, i) => banco[i % banco.length]);
  }

  private generarEjerciciosDecimales1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const a = (i + 1) * 1.5;
      const b = 2.5;
      const res = a + b;
      return {
        pregunta: `Calcula: ${a} + ${b} = ?`,
        respuestaCorrecta: res,
        opciones: [res - 1, res, res + 0.5, res + 1]
      };
    });
  }

  private generarEjerciciosPorcentajes1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i + 2) * 100;
      const res = base * 0.1;
      return {
        pregunta: `Calcula el 10% de ${base}:`,
        respuestaCorrecta: res,
        opciones: [res / 2, res, res * 2, res + 10]
      };
    });
  }

  private generarEjerciciosPotencias1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i % 10) + 2;
      const res = base * base;
      return {
        pregunta: `Calcula ${base}² (${base} al cuadrado):`,
        respuestaCorrecta: res,
        opciones: [base * 2, res, res + base, res - 1]
      };
    });
  }

  private generarEjerciciosAreas1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const b = (i % 8) + 4;
      const h = ((i + 2) % 6) + 3;
      const res = b * h;
      return {
        pregunta: `Calcula el área (cm²) de un rectángulo de base ${b} cm y altura ${h} cm:`,
        respuestaCorrecta: res,
        opciones: [(b + h) * 2, res, res + b, res - h]
      };
    });
  }

  private generarEjerciciosEcuaciones1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const x = i + 2;
      const suma = (i % 7) + 3;
      const total = x + suma;
      return {
        pregunta: `Encuentra el valor de x: x + ${suma} = ${total}`,
        respuestaCorrecta: x,
        opciones: [x - 1, x, x + 1, total + suma]
      };
    });
  }

  private generarEjerciciosEstadistica1012(): EjercicioTema[] {
    return Array.from({ length: 15 }, (_, i) => {
      const base = (i % 6) + 5;
      return {
        pregunta: `Calcula el promedio de: ${base - 1}, ${base}, ${base + 1}`,
        respuestaCorrecta: base,
        opciones: [base - 1, base, base + 1, base * 3]
      };
    });
  }
}
