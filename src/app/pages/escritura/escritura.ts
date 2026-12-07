import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { FirebaseService } from '../../services/firebase.service';

export type TipoDinamica = 'seleccionar' | 'completar' | 'escribir';

export interface IncisoOrtografia {
  tipo: TipoDinamica;
  consigna: string;
  oracionIncompleta?: string;
  pista?: string;
  opciones?: string[];
  respuestaCorrecta: string;
  explicacion: string;
}

export interface JuegoOrtografia {
  id: string;
  numero: number;
  titulo: string;
  categoria: 'Uso de Letras' | 'Acentuación' | 'Puntuación' | 'Gramática';
  icono: string;
  color: 'naranja' | 'azul' | 'morado' | 'verde';
  descripcion: string;
  incisos: IncisoOrtografia[];
}

@Component({
  selector: 'app-escritura',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './escritura.html',
  styleUrl: './escritura.css'
})
export class Escritura implements OnInit, OnDestroy {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private cdr = inject(ChangeDetectorRef);
  private subs: Subscription[] = [];

  puntos: number = 0;
  edadNino: number = 7;

  filtroCategoria: 'Todos' | 'Uso de Letras' | 'Acentuación' | 'Puntuación' | 'Gramática' = 'Todos';
  juegoActivo: JuegoOrtografia | null = null;
  indiceInciso: number = 0;
  respuestaEscrita: string = '';
  opcionElegida: string | null = null;
  estadoInciso: 'correcto' | 'incorrecto' | null = null;
  aciertosJuego: number = 0;
  juegoTerminado: boolean = false;
  juegosCompletados: Set<string> = new Set<string>();

  catalogoJuegos: JuegoOrtografia[] = [
    {
      id: 'ort-j1',
      numero: 1,
      titulo: 'Aventura con B y V',
      categoria: 'Uso de Letras',
      icono: '🅱️',
      color: 'naranja',
      descripcion: 'Domina las reglas de B después de M, V después de N y prefijos bi-.',
      incisos: [
        { tipo: 'seleccionar', consigna: 'Elige la palabra escrita correctamente:', opciones: ['Bicicleta', 'Vicicleta', 'Bisicleta'], respuestaCorrecta: 'Bicicleta', explicacion: 'El prefijo "bi-" (dos) siempre se escribe con B.' },
        { tipo: 'completar', consigna: 'Completa con B o V:', oracionIncompleta: 'El niño toca el ta___or en el desfile.', opciones: ['mb (tambor)', 'nv (tanvor)'], respuestaCorrecta: 'mb (tambor)', explicacion: 'Siempre se escribe B después de M.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre de la estación de las flores:', pista: 'Empieza con P y lleva V (Pri_a_era)', respuestaCorrecta: 'Primavera', explicacion: '"Primavera" se escribe con V.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está bien escrita?', opciones: ['Invierno', 'Inbierno', 'Imbierno'], respuestaCorrecta: 'Invierno', explicacion: 'Después de N siempre se escribe V.' },
        { tipo: 'completar', consigna: 'Elige la opción que completa la frase:', oracionIncompleta: 'Las ___allenas nadan en el océano.', opciones: ['B (Ballenas)', 'V (Vallenas)'], respuestaCorrecta: 'B (Ballenas)', explicacion: '"Ballena" se escribe con B.' },
        { tipo: 'escribir', consigna: 'Escribe el adjetivo correcto para alguien que trata bien a todos:', pista: 'Termina en -ble (Ama___)', respuestaCorrecta: 'Amable', explicacion: 'Las palabras terminadas en -ble se escriben con B.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra correcta:', opciones: ['Nube', 'Nuve', 'Nubbe'], respuestaCorrecta: 'Nube', explicacion: '"Nube" se escribe con B.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'La ___aca pasta tranquila en el campo.', opciones: ['v (vaca)', 'b (baca)'], respuestaCorrecta: 'v (vaca)', explicacion: 'El animal se escribe con V (vaca).' },
        { tipo: 'escribir', consigna: 'Escribe el opuesto de "bajar":', pista: 'Empieza con S y lleva B (_ubir)', respuestaCorrecta: 'Subir', explicacion: '"Subir" se escribe con B.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra está escrita con ortografía correcta?', opciones: ['Aventura', 'Abentura', 'Aventurra'], respuestaCorrecta: 'Aventura', explicacion: '"Aventura" se escribe con V.' },
        { tipo: 'completar', consigna: 'Completa el transporte aéreo:', oracionIncompleta: 'El a___ión vuela muy alto.', opciones: ['v (avión)', 'b (abión)'], respuestaCorrecta: 'v (avión)', explicacion: '"Avión" lleva V y tilde en la Ó.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del asiento largo de los parques:', pista: 'Empieza con B (_anco)', respuestaCorrecta: 'Banco', explicacion: '"Banco" se escribe con B.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra lleva V?', opciones: ['Volcán', 'Bolcán', 'Volkán'], respuestaCorrecta: 'Volcán', explicacion: '"Volcán" se escribe con V.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'Mi abuela hace un pastel muy sa___roso.', opciones: ['b (sabroso)', 'v (savroso)'], respuestaCorrecta: 'b (sabroso)', explicacion: 'Antes de R o L siempre se escribe B.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre del objeto de cera que ilumina:', pista: 'Empieza con V (_ela)', respuestaCorrecta: 'Vela', explicacion: '"Vela" se escribe con V.' }
      ]
    },
    {
      id: 'ort-j2',
      numero: 2,
      titulo: 'Detectives de C, S y Z',
      categoria: 'Uso de Letras',
      icono: '🔤',
      color: 'azul',
      descripcion: 'Aprende plurales de palabras con Z, diminutivos con -cito y sonidos suaves.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cuál es el plural correcto de "pez"?', opciones: ['Peces', 'Pezes', 'Peses'], respuestaCorrecta: 'Peces', explicacion: 'La Z final cambia a C antes de E.' },
        { tipo: 'completar', consigna: 'Completa la verdura favorita de los conejos:', oracionIncompleta: 'El conejo come una ___anahoria.', opciones: ['Z (Zanahoria)', 'S (Sanahoria)', 'C (Canahoria)'], respuestaCorrecta: 'Z (Zanahoria)', explicacion: '"Zanahoria" empieza con Z.' },
        { tipo: 'escribir', consigna: 'Escribe el plural de "lápiz":', pista: 'Cambia la Z por C (Lápi___)', respuestaCorrecta: 'Lápices', explicacion: 'Lápiz → Lápices.' },
        { tipo: 'seleccionar', consigna: '¿Cómo se escribe el diminutivo de "flor"?', opciones: ['Florecita', 'Floresita', 'Florezita'], respuestaCorrecta: 'Florecita', explicacion: 'Los diminutivos -cita/-cito van con C.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'Me puse los ___apatos nuevos.', opciones: ['z (zapatos)', 's (sapatos)', 'c (capatos)'], respuestaCorrecta: 'z (zapatos)', explicacion: '"Zapatos" se escribe con Z.' },
        { tipo: 'escribir', consigna: 'Escribe el plural de "luz":', pista: 'Lleva C antes de E (Lu___)', respuestaCorrecta: 'Luces', explicacion: 'Luz → Luces.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra bien escrita:', opciones: ['Corazón', 'Corasón', 'Coracón'], respuestaCorrecta: 'Corazón', explicacion: '"Corazón" termina en -zón con Z y tilde.' },
        { tipo: 'completar', consigna: 'Completa el astro que nos da luz de día:', oracionIncompleta: 'El ___ol brilla en el cielo.', opciones: ['S (Sol)', 'Z (Zol)', 'C (Col)'], respuestaCorrecta: 'S (Sol)', explicacion: '"Sol" se escribe con S.' },
        { tipo: 'escribir', consigna: 'Escribe el plural de "nariz":', pista: 'Cambia Z por C (Nari___)', respuestaCorrecta: 'Narices', explicacion: 'Nariz → Narices.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra está escrita correctamente?', opciones: ['Cielo', 'Sielo', 'Zielo'], respuestaCorrecta: 'Cielo', explicacion: '"Cielo" se escribe con C.' },
        { tipo: 'completar', consigna: 'Completa el nombre del número 10:', oracionIncompleta: 'Tengo ___iez dedos en las manos.', opciones: ['d (diez)', 's (siez)', 'c (ciez)'], respuestaCorrecta: 'd (diez)', explicacion: '"Diez" se escribe con D inicial y Z final.' },
        { tipo: 'escribir', consigna: 'Escribe el plural de "vez":', pista: 'Cambia Z por C (Ve___)', respuestaCorrecta: 'Veces', explicacion: 'Vez → Veces.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra es correcta?', opciones: ['Manzana', 'Mansana', 'Mancana'], respuestaCorrecta: 'Manzana', explicacion: '"Manzana" lleva Z en medio.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'El príncipe vive en un ca___tillo.', opciones: ['s (castillo)', 'z (caztillo)'], respuestaCorrecta: 's (castillo)', explicacion: '"Castillo" se escribe con S.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del color del cielo despejado:', pista: 'Termina en L y lleva Z (A_ul)', respuestaCorrecta: 'Azul', explicacion: '"Azul" se escribe con Z.' }
      ]
    },
    {
      id: 'ort-j3',
      numero: 3,
      titulo: 'Los Secretos de la H Muda',
      categoria: 'Uso de Letras',
      icono: '🏠',
      color: 'morado',
      descripcion: 'Descubre cuándo usar H inicial en hue-, hie-, hum- y palabras frecuentes.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está escrita correctamente?', opciones: ['Huevo', 'Uevo', 'Guevo'], respuestaCorrecta: 'Huevo', explicacion: 'Las palabras que empiezan con "hue-" siempre llevan H.' },
        { tipo: 'completar', consigna: 'Completa con H o sin H:', oracionIncompleta: 'El ___ielo está muy frío.', opciones: ['H (Hielo)', 'Sin H (Ielo)'], respuestaCorrecta: 'H (Hielo)', explicacion: 'Antes de "hie-" siempre se escribe H.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del insecto trabajador que vive en colonias:', pista: 'Empieza con H (_ormiga)', respuestaCorrecta: 'Hormiga', explicacion: '"Hormiga" se escribe con H.' },
        { tipo: 'seleccionar', consigna: '¿Cuál de estas palabras NO lleva H?', opciones: ['Árbol', 'Helado', 'Hospital'], respuestaCorrecta: 'Árbol', explicacion: '"Árbol" empieza directamente con Á.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'Me gusta comer ___elado de fresa.', opciones: ['h (helado)', 'sin h (elado)'], respuestaCorrecta: 'h (helado)', explicacion: '"Helado" se escribe con H.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente la palabra que nombra las partes duras del esqueleto:', pista: 'Empieza con hue- (_ueso)', respuestaCorrecta: 'Hueso', explicacion: '"Hueso" lleva H inicial.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra bien escrita:', opciones: ['Huerto', 'Uerto', 'Guerto'], respuestaCorrecta: 'Huerto', explicacion: '"Huerto" empieza con hue-, por lo tanto lleva H.' },
        { tipo: 'completar', consigna: 'Completa el saludo:', oracionIncompleta: '¡___ola, buenos días!', opciones: ['H (Hola)', 'O (Ola)'], respuestaCorrecta: 'H (Hola)', explicacion: '"Hola" de saludo lleva H.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre de las partes verdes de los árboles:', pista: 'Empieza con H (_ojas)', respuestaCorrecta: 'Hojas', explicacion: '"Hojas" se escribe con H.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está escrita correctamente?', opciones: ['Humo', 'Umo', 'Jumo'], respuestaCorrecta: 'Humo', explicacion: 'Las palabras que empiezan con "hum-" + vocal llevan H.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'La ___ada madrina agitó su varita.', opciones: ['h (hada)', 'sin h (ada)'], respuestaCorrecta: 'h (hada)', explicacion: '"Hada" se escribe con H.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del animal que vive en ríos de África:', pista: 'Empieza con H (_ipopótamo)', respuestaCorrecta: 'Hipopótamo', explicacion: 'El prefijo "hipo-" lleva H.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra está bien escrita?', opciones: ['Huella', 'Uella', 'Güella'], respuestaCorrecta: 'Huella', explicacion: '"Huella" empieza con hue-, lleva H.' },
        { tipo: 'completar', consigna: 'Completa la frase:', oracionIncompleta: 'Mis ___ermanos juegan en el parque.', opciones: ['h (hermanos)', 'sin h (ermanos)'], respuestaCorrecta: 'h (hermanos)', explicacion: '"Hermanos" lleva H inicial.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre del lugar donde curan a los enfermos:', pista: 'Empieza con H (_ospital)', respuestaCorrecta: 'Hospital', explicacion: '"Hospital" se escribe con H.' }
      ]
    },
    {
      id: 'ort-j4',
      numero: 4,
      titulo: 'Magia con G, J y Diéresis (ü)',
      categoria: 'Uso de Letras',
      icono: '🐧',
      color: 'verde',
      descripcion: 'Aprende cuándo usar G, J, gue/gui y los dos puntitos de la diéresis.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cómo se escribe el animal de cuello muy largo?', opciones: ['Jirafa', 'Girafa', 'Jiraffa'], respuestaCorrecta: 'Jirafa', explicacion: '"Jirafa" se escribe con J.' },
        { tipo: 'completar', consigna: 'Completa el instrumento musical:', oracionIncompleta: 'Toco una canción en la ___uitarra.', opciones: ['g (guitarra)', 'j (juitarra)'], respuestaCorrecta: 'g (guitarra)', explicacion: 'La sílaba "gui" lleva G y U muda.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del ave blanca y negra que vive en el polo sur (usa ü):', pista: 'Lleva diéresis en la ü (Pin___ino)', respuestaCorrecta: 'Pingüino', explicacion: 'La diéresis (ü) hace que suene la U en güi.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está escrita correctamente?', opciones: ['Girasol', 'Jirasol', 'Girazol'], respuestaCorrecta: 'Girasol', explicacion: '"Girasol" se escribe con G.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'El ___igante del cuento era muy alto.', opciones: ['g (gigante)', 'j (jigante)'], respuestaCorrecta: 'g (gigante)', explicacion: '"Gigante" se escribe con G.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del animal felino con manchas de América:', pista: 'Empieza con J (_aguar)', respuestaCorrecta: 'Jaguar', explicacion: '"Jaguar" se escribe con J.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra necesita diéresis (ü)?', opciones: ['Cigüeña', 'Cigueña', 'Jigüeña'], respuestaCorrecta: 'Cigüeña', explicacion: 'Para que suene la U en "güe", lleva diéresis: cigüeña.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'Guardo mis ___uguetes en la caja.', opciones: ['j (juguetes)', 'g (guguetes)'], respuestaCorrecta: 'j (juguetes)', explicacion: '"Juguetes" empieza con J y lleva "gue" con G.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del líquido transparente que bebemos todos los días:', pista: 'Lleva G suave (A_ua)', respuestaCorrecta: 'Agua', explicacion: '"Agua" se escribe con G.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra bien escrita:', opciones: ['Mágico', 'Májico', 'Magico'], respuestaCorrecta: 'Mágico', explicacion: '"Mágico" lleva G y tilde por ser esdrújula.' },
        { tipo: 'completar', consigna: 'Completa el insecto que hace miel:', oracionIncompleta: 'La a___eja vuela de flor en flor.', opciones: ['b (abeja)', 'v (aveja)'], respuestaCorrecta: 'b (abeja)', explicacion: '"Abeja" se escribe con B y J.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre del lugar con muchas flores y plantas:', pista: 'Empieza con J y lleva tilde (_ardín)', respuestaCorrecta: 'Jardín', explicacion: '"Jardín" se escribe con J.' },
        { tipo: 'seleccionar', consigna: '¿Cuál verbo está bien escrito?', opciones: ['Proteger', 'Protejer', 'Protexer'], respuestaCorrecta: 'Proteger', explicacion: 'Los verbos terminados en -ger van con G.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'El ___ato duerme en el sofá.', opciones: ['g (gato)', 'j (jato)'], respuestaCorrecta: 'g (gato)', explicacion: '"Gato" se escribe con G.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del ave rapaz que vuela muy alto (lleva tilde en Á):', pista: 'Empieza con Á y lleva gui (_guila)', respuestaCorrecta: 'Águila', explicacion: '"Águila" lleva G y U muda.' }
      ]
    },
    {
      id: 'ort-j5',
      numero: 5,
      titulo: 'El Rugido de la R y RR',
      categoria: 'Uso de Letras',
      icono: '🦁',
      color: 'naranja',
      descripcion: 'Aprende cuándo suena suave, cuándo fuerte y por qué nunca va RR al inicio.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está escrita correctamente?', opciones: ['Ratón', 'Rratón', 'Rattón'], respuestaCorrecta: 'Ratón', explicacion: 'Al principio de una palabra nunca se escribe RR doble.' },
        { tipo: 'completar', consigna: 'Completa el animal doméstico:', oracionIncompleta: 'Mi pe___o mueve la cola feliz.', opciones: ['rr (perro)', 'r (pero)'], respuestaCorrecta: 'rr (perro)', explicacion: 'Sonido fuerte entre dos vocales se escribe con RR.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el transporte que va sobre rieles:', pista: 'Lleva RR en medio (Ferroca_il)', respuestaCorrecta: 'Ferrocarril', explicacion: '"Ferrocarril" lleva doble RR dos veces.' },
        { tipo: 'seleccionar', consigna: 'Después de N, L o S (como en alrededor), se escribe:', opciones: ['Una sola R (alrededor)', 'Doble RR (alrrededor)'], respuestaCorrecta: 'Una sola R (alrededor)', explicacion: 'Después de consonante siempre va una sola R.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'La ___osa roja huele delicioso.', opciones: ['r (rosa)', 'rr (rrosa)'], respuestaCorrecta: 'r (rosa)', explicacion: 'Inicio de palabra lleva una sola R.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre de la joya real que usan los reyes en la cabeza:', pista: 'Suena suave con una R (Co_ona)', respuestaCorrecta: 'Corona', explicacion: 'Sonido suave entre vocales lleva una sola R.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está bien escrita?', opciones: ['Sonrisa', 'Sonrrisa', 'Zonrisa'], respuestaCorrecta: 'Sonrisa', explicacion: 'Después de N siempre se escribe una sola R.' },
        { tipo: 'completar', consigna: 'Completa el vehículo:', oracionIncompleta: 'El ca___o rojo es muy veloz.', opciones: ['rr (carro)', 'r (caro)'], respuestaCorrecta: 'rr (carro)', explicacion: '"Carro" lleva RR entre vocales.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del animal astuto de cola esponjosa:', pista: 'Empieza con Z y lleva RR (Zo_o)', respuestaCorrecta: 'Zorro', explicacion: '"Zorro" lleva Z y RR doble.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra está escrita correctamente?', opciones: ['Enrique', 'Enrrique', 'Henrique'], respuestaCorrecta: 'Enrique', explicacion: 'Después de N va una sola R.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'La ma___iposa vuela en el jardín.', opciones: ['r (mariposa)', 'rr (marriposa)'], respuestaCorrecta: 'r (mariposa)', explicacion: 'Sonido suave entre vocales: una sola R.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del planeta donde vivimos:', pista: 'Empieza con T y lleva RR (Tie_a)', respuestaCorrecta: 'Tierra', explicacion: '"Tierra" se escribe con RR entre vocales.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra correcta:', opciones: ['Reloj', 'Rreloj', 'Relox'], respuestaCorrecta: 'Reloj', explicacion: 'Inicio de palabra lleva una sola R.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'La ___ana salta en el estanque.', opciones: ['r (rana)', 'rr (rrana)'], respuestaCorrecta: 'r (rana)', explicacion: 'Inicio de palabra siempre con una R.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre de la elevación natural de tierra:', pista: 'Empieza con C y lleva RR (Ce_o)', respuestaCorrecta: 'Cerro', explicacion: '"Cerro" se escribe con C y RR.' }
      ]
    },
    {
      id: 'ort-j6',
      numero: 6,
      titulo: 'Duelo de LL y Y',
      categoria: 'Uso de Letras',
      icono: '🔑',
      color: 'azul',
      descripcion: 'Diferencia palabras con LL (llave, lluvia) y con Y (payaso, yoyo).',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cómo se escribe el objeto que abre la puerta?', opciones: ['Llave', 'Yave', 'Llabe'], respuestaCorrecta: 'Llave', explicacion: '"Llave" se escribe con LL y V.' },
        { tipo: 'completar', consigna: 'Completa el clima:', oracionIncompleta: 'Cae la ___uvia sobre las plantas.', opciones: ['ll (lluvia)', 'y (yuvia)'], respuestaCorrecta: 'll (lluvia)', explicacion: '"Lluvia" se escribe con LL y V.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del personaje gracioso del circo:', pista: 'Lleva Y en medio (Pa_aso)', respuestaCorrecta: 'Payaso', explicacion: '"Payaso" se escribe con Y.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está bien escrita?', opciones: ['Estrella', 'Estreya', 'Extrella'], respuestaCorrecta: 'Estrella', explicacion: 'Las palabras terminadas en -ella/-ello suelen escribirse con LL.' },
        { tipo: 'completar', consigna: 'Completa el animal de granja:', oracionIncompleta: 'El ca___allo galopa en la pradera.', opciones: ['b (caballo)', 'v (cavallo)'], respuestaCorrecta: 'b (caballo)', explicacion: '"Caballo" se escribe con B y LL.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del juguete que sube y baja con un hilo:', pista: 'Usa dos Y (_o_o)', respuestaCorrecta: 'Yoyo', explicacion: '"Yoyo" se escribe con Y.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra correcta:', opciones: ['Gallina', 'Gayina', 'Gallinna'], respuestaCorrecta: 'Gallina', explicacion: '"Gallina" se escribe con LL.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'En verano vamos de vacaciones a la pla___a.', opciones: ['y (playa)', 'll (plalla)'], respuestaCorrecta: 'y (playa)', explicacion: '"Playa" se escribe con Y.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del agua que cae de las nubes:', pista: 'Empieza con LL (_uvia)', respuestaCorrecta: 'Lluvia', explicacion: '"Lluvia" lleva LL.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra lleva Y?', opciones: ['Desayuno', 'Desalluno', 'Dezayuno'], respuestaCorrecta: 'Desayuno', explicacion: '"Desayuno" se escribe con Y.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'La a___uda entre amigos es muy valiosa.', opciones: ['y (ayuda)', 'll (alluda)'], respuestaCorrecta: 'y (ayuda)', explicacion: '"Ayuda" se escribe con Y.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre de la parte amarilla dentro del huevo:', pista: 'Empieza con Y (_ema)', respuestaCorrecta: 'Yema', explicacion: '"Yema" se escribe con Y.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra está escrita correctamente?', opciones: ['Silla', 'Siya', 'Cilla'], respuestaCorrecta: 'Silla', explicacion: '"Silla" termina en -illa con LL.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'La ___egua corre por el campo.', opciones: ['y (yegua)', 'll (llegua)'], respuestaCorrecta: 'y (yegua)', explicacion: '"Yegua" se escribe con Y.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre de la parte de la cara debajo de los ojos:', pista: 'Empieza con M y lleva LL (Meji_a)', respuestaCorrecta: 'Mejilla', explicacion: '"Mejilla" se escribe con J y LL.' }
      ]
    },
    {
      id: 'ort-j7',
      numero: 7,
      titulo: 'Cazadores de Palabras Agudas',
      categoria: 'Acentuación',
      icono: '🎯',
      color: 'morado',
      descripcion: 'Las agudas suenan fuerte en la última sílaba y llevan tilde si terminan en N, S o vocal.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Por qué lleva tilde la palabra "canción"?', opciones: ['Porque es aguda y termina en N', 'Porque es esdrújula', 'Porque termina en vocal'], respuestaCorrecta: 'Porque es aguda y termina en N', explicacion: 'Can-CIÓN suena fuerte al final y termina en N.' },
        { tipo: 'completar', consigna: 'Elige la forma correcta:', oracionIncompleta: 'El colibr___ vuela entre las flores.', opciones: ['í (colibrí)', 'i (colibri)'], respuestaCorrecta: 'í (colibrí)', explicacion: 'Aguda terminada en vocal lleva tilde.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre del órgano que late en el pecho:', pista: 'Termina en -zón (Cora___)', respuestaCorrecta: 'Corazón', explicacion: 'Co-ra-ZÓN es aguda terminada en N.' },
        { tipo: 'seleccionar', consigna: '¿Cuál de estas palabras agudas NO lleva tilde?', opciones: ['Reloj', 'Sofá', 'Jardín'], respuestaCorrecta: 'Reloj', explicacion: 'Re-LOJ es aguda, pero termina en J.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'El beb___ duerme tranquilo en su cuna.', opciones: ['é (bebé)', 'e (bebe)'], respuestaCorrecta: 'é (bebé)', explicacion: 'Be-BÉ es aguda terminada en vocal.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre del transporte que vuela por el cielo:', pista: 'Termina en -ón (A___)', respuestaCorrecta: 'Avión', explicacion: 'A-VIÓN es aguda terminada en N.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra aguda bien escrita:', opciones: ['Autobús', 'Autobus', 'Autobuz'], respuestaCorrecta: 'Autobús', explicacion: 'Au-to-BÚS es aguda terminada en S.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'Me gusta el jugo de lim___n.', opciones: ['ó (limón)', 'o (limon)'], respuestaCorrecta: 'ó (limón)', explicacion: 'Li-MÓN es aguda terminada en N.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre del mueble cómodo de la sala:', pista: 'Termina en Á (Sof_)', respuestaCorrecta: 'Sofá', explicacion: 'So-FÁ es aguda terminada en vocal.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra aguda NO debe llevar tilde?', opciones: ['Papel', 'Camión', 'Compás'], respuestaCorrecta: 'Papel', explicacion: 'Pa-PEL termina en L, por eso no lleva tilde.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'El rat___n comió un trozo de queso.', opciones: ['ó (ratón)', 'o (raton)'], respuestaCorrecta: 'ó (ratón)', explicacion: 'Ra-TÓN es aguda terminada en N.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre de nuestro país:', pista: 'Empieza con M y lleva tilde en la É (_éxico)', respuestaCorrecta: 'México', explicacion: '"México" lleva tilde en la É.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra está acentuada correctamente?', opciones: ['Colibrí', 'Colibri', 'Cólibri'], respuestaCorrecta: 'Colibrí', explicacion: 'Aguda terminada en vocal.' },
        { tipo: 'completar', consigna: 'Completa la frase:', oracionIncompleta: 'El le___n es el rey de la sabana.', opciones: ['ó (león)', 'o (leon)'], respuestaCorrecta: 'ó (león)', explicacion: 'Le-ÓN es aguda terminada en N.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre del lugar con muchas flores y árboles:', pista: 'Termina en -ín (Jard___)', respuestaCorrecta: 'Jardín', explicacion: 'Jar-DÍN es aguda terminada en N.' }
      ]
    },
    {
      id: 'ort-j8',
      numero: 8,
      titulo: 'Graves y Esdrújulas Campeonas',
      categoria: 'Acentuación',
      icono: '🏆',
      color: 'verde',
      descripcion: 'Recuerda: ¡todas las esdrújulas llevan tilde siempre!',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Qué palabras llevan tilde SIEMPRE sin excepción?', opciones: ['Las esdrújulas', 'Las graves', 'Las cortas'], respuestaCorrecta: 'Las esdrújulas', explicacion: 'Todas las palabras esdrújulas llevan tilde en la antepenúltima sílaba.' },
        { tipo: 'completar', consigna: 'Completa la palabra esdrújula:', oracionIncompleta: 'El p___jaro canta en la rama.', opciones: ['á (pájaro)', 'a (pajaro)'], respuestaCorrecta: 'á (pájaro)', explicacion: 'PÁ-ja-ro es esdrújula.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre de la asignatura de números:', pista: 'Lleva tilde en MÁ (Mate_ticas)', respuestaCorrecta: 'Matemáticas', explicacion: 'Ma-te-MÁ-ti-cas es esdrújula.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra grave está escrita correctamente?', opciones: ['Árbol', 'Arbol', 'Arból'], respuestaCorrecta: 'Árbol', explicacion: 'ÁR-bol es grave y termina en L, por eso lleva tilde.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'Escribo con mi l___piz de madera.', opciones: ['á (lápiz)', 'a (lapiz)'], respuestaCorrecta: 'á (lápiz)', explicacion: 'LÁ-piz es grave terminada en Z, lleva tilde.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre del arte de los sonidos y canciones:', pista: 'Lleva tilde en MÚ (_sica)', respuestaCorrecta: 'Música', explicacion: 'MÚ-si-ca es esdrújula.' },
        { tipo: 'seleccionar', consigna: '¿Cuál de estas palabras es esdrújula?', opciones: ['Brújula', 'Cuaderno', 'Ventana'], respuestaCorrecta: 'Brújula', explicacion: 'BRÚ-ju-la tiene la fuerza en la antepenúltima sílaba.' },
        { tipo: 'completar', consigna: 'Completa el día de la semana:', oracionIncompleta: 'El s___bado vamos al parque.', opciones: ['á (sábado)', 'a (sabado)'], respuestaCorrecta: 'á (sábado)', explicacion: 'SÁ-ba-do es esdrújula.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre del día que sigue al martes:', pista: 'Lleva tilde en MIÉ (_rcoles)', respuestaCorrecta: 'Miércoles', explicacion: 'MIÉR-co-les es esdrújula.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra grave NO lleva tilde porque termina en vocal?', opciones: ['Mesa', 'Ángel', 'Azúcar'], respuestaCorrecta: 'Mesa', explicacion: 'ME-sa es grave terminada en vocal, no lleva tilde.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'El tr___bol de cuatro hojas da buena suerte.', opciones: ['é (trébol)', 'e (trebol)'], respuestaCorrecta: 'é (trébol)', explicacion: 'TRÉ-bol es grave terminada en L.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre del aparato con el que llamamos a distancia:', pista: 'Lleva tilde en LÉ (Te_fono)', respuestaCorrecta: 'Teléfono', explicacion: 'Te-LÉ-fo-no es esdrújula.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la palabra bien escrita:', opciones: ['Plátano', 'Platano', 'Platáno'], respuestaCorrecta: 'Plátano', explicacion: 'PLÁ-ta-no es esdrújula.' },
        { tipo: 'completar', consigna: 'Completa la palabra:', oracionIncompleta: 'La l___mpara ilumina mi escritorio.', opciones: ['á (lámpara)', 'a (lampara)'], respuestaCorrecta: 'á (lámpara)', explicacion: 'LÁM-pa-ra es esdrújula.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde el nombre de las figuras de 3 lados:', pista: 'Lleva tilde en ÁN (Tri_gulos)', respuestaCorrecta: 'Triángulos', explicacion: 'Tri-ÁN-gu-los es esdrújula.' }
      ]
    },
    {
      id: 'ort-j9',
      numero: 9,
      titulo: 'Guardianes de las Mayúsculas',
      categoria: 'Puntuación',
      icono: '🛡️',
      color: 'naranja',
      descripcion: 'Aplica mayúscula al iniciar oraciones y en nombres de personas, ciudades y mascotas.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cuál oración está escrita correctamente?', opciones: ['Mi amigo Diego vive en Guanajuato.', 'mi amigo diego vive en guanajuato.', 'Mi Amigo Diego Vive En Guanajuato.'], respuestaCorrecta: 'Mi amigo Diego vive en Guanajuato.', explicacion: 'Llevan mayúscula el inicio, "Diego" y "Guanajuato".' },
        { tipo: 'completar', consigna: 'Completa el nombre propio:', oracionIncompleta: 'Mi perrito se llama ___anchas.', opciones: ['M (Manchas)', 'm (manchas)'], respuestaCorrecta: 'M (Manchas)', explicacion: 'Los nombres propios de mascotas se escriben con mayúscula.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre de nuestro país con mayúscula:', pista: 'Empieza con M y lleva tilde (_éxico)', respuestaCorrecta: 'México', explicacion: 'Los nombres de países van con mayúscula.' },
        { tipo: 'seleccionar', consigna: '¿Cuándo es obligatorio usar letra mayúscula?', opciones: ['Al empezar un texto y después de un punto', 'En los días de la semana', 'En todas las frutas'], respuestaCorrecta: 'Al empezar un texto y después de un punto', explicacion: 'Después de punto siempre inicia con mayúscula.' },
        { tipo: 'completar', consigna: 'Completa el nombre del volcán:', oracionIncompleta: 'El volcán ___opocatépetl tiene nieve.', opciones: ['P (Popocatépetl)', 'p (popocatépetl)'], respuestaCorrecta: 'P (Popocatépetl)', explicacion: 'Los nombres propios geográficos llevan mayúscula.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente el nombre propio "sofía" con mayúscula y tilde:', pista: 'Empieza con S (_ofía)', respuestaCorrecta: 'Sofía', explicacion: 'Nombres propios de persona llevan mayúscula inicial.' },
        { tipo: 'seleccionar', consigna: '¿Cuál lista de palabras tiene solo sustantivos propios?', opciones: ['Carlos, Monterrey, América', 'mesa, perro, montaña', 'azul, correr, feliz'], respuestaCorrecta: 'Carlos, Monterrey, América', explicacion: 'Persona, ciudad y continente son sustantivos propios.' },
        { tipo: 'completar', consigna: 'Completa después del punto:', oracionIncompleta: 'Salimos al recreo. ___ugamos a la cuerda.', opciones: ['J (Jugamos)', 'j (jugamos)'], respuestaCorrecta: 'J (Jugamos)', explicacion: 'Después de punto y seguido va mayúscula.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre de nuestro planeta con mayúscula inicial:', pista: 'Empieza con T (_ierra)', respuestaCorrecta: 'Tierra', explicacion: 'Los nombres de planetas van con mayúscula.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra NO debe llevar mayúscula en medio de una oración?', opciones: ['lunes', 'Valeria', 'Guadalajara'], respuestaCorrecta: 'lunes', explicacion: 'En español, los días de la semana van con minúscula.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'En diciembre celebramos la ___avidad.', opciones: ['N (Navidad)', 'n (navidad)'], respuestaCorrecta: 'N (Navidad)', explicacion: 'Las festividades se escriben con mayúscula.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente "dolores hidalgo" con mayúsculas:', pista: 'Dos palabras con mayúscula (_olores _idalgo)', respuestaCorrecta: 'Dolores Hidalgo', explicacion: 'Ambos nombres propios llevan mayúscula inicial.' },
        { tipo: 'seleccionar', consigna: '¿Cuál oración es correcta?', opciones: ['El río Bravo está al norte.', 'el Río bravo está al Norte.', 'El río bravo está al norte.'], respuestaCorrecta: 'El río Bravo está al norte.', explicacion: 'El nombre propio del río ("Bravo") lleva mayúscula.' },
        { tipo: 'completar', consigna: 'Completa el inicio del cuento:', oracionIncompleta: '___abía una vez tres cerditos.', opciones: ['H (Había)', 'h (había)'], respuestaCorrecta: 'H (Había)', explicacion: 'Todo texto inicia con mayúscula.' },
        { tipo: 'escribir', consigna: 'Escribe la palabra "Matemáticas" con mayúscula inicial:', pista: 'Empieza con M (_atemáticas)', respuestaCorrecta: 'Matemáticas', explicacion: 'Lleva mayúscula y tilde en MÁ.' }
      ]
    },
    {
      id: 'ort-j10',
      numero: 10,
      titulo: 'Maestros del Punto y la Coma',
      categoria: 'Puntuación',
      icono: '✒️',
      color: 'azul',
      descripcion: 'Organiza ideas, enumeraciones y pausas usando punto, coma y dos puntos.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Para qué sirve la coma (,) en una lista?', opciones: ['Para separar elementos de una enumeración', 'Para terminar todo el libro', 'Para hacer preguntas'], respuestaCorrecta: 'Para separar elementos de una enumeración', explicacion: 'Ejemplo: compré manzanas, peras, uvas y plátanos.' },
        { tipo: 'completar', consigna: 'Elige el signo correcto:', oracionIncompleta: 'En mi mochila llevo libros___ cuadernos y lápices.', opciones: [', (coma)', '? (interrogación)'], respuestaCorrecta: ', (coma)', explicacion: 'La coma separa los primeros elementos de la lista.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del signo que se pone al final de una oración:', pista: 'Empieza con P (_unto)', respuestaCorrecta: 'Punto', explicacion: 'El punto cierra un enunciado.' },
        { tipo: 'seleccionar', consigna: '¿Qué signo se usa antes de empezar una enumeración o lista?', opciones: ['Dos puntos (:)', 'Signo de admiración (!)', 'Guion (-)'], respuestaCorrecta: 'Dos puntos (:)', explicacion: 'Ejemplo: Mis colores favoritos son: azul, verde y morado.' },
        { tipo: 'completar', consigna: 'Completa el cierre de la oración:', oracionIncompleta: 'La tortuga ganó la carrera con constancia___', opciones: ['. (punto final)', ', (coma)'], respuestaCorrecta: '. (punto final)', explicacion: 'Toda oración afirmativa cierra con punto.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre del signo que indica una pausa breve dentro de una oración:', pista: 'Empieza con C (_oma)', respuestaCorrecta: 'Coma', explicacion: 'La coma indica una breve pausa al leer.' },
        { tipo: 'seleccionar', consigna: '¿Cuál oración usa bien la coma en una enumeración?', opciones: ['Tengo un perro, un gato y un canario.', 'Tengo un perro, un gato, y, un canario.', 'Tengo, un perro un gato y un canario.'], respuestaCorrecta: 'Tengo un perro, un gato y un canario.', explicacion: 'Antes de "y" no se coloca coma en enumeraciones simples.' },
        { tipo: 'completar', consigna: 'Completa el encabezado de una carta:', oracionIncompleta: 'Querida abuelita___ Te mando un abrazo.', opciones: [': (dos puntos)', '? (pregunta)'], respuestaCorrecta: ': (dos puntos)', explicacion: 'Después del saludo en una carta se escriben dos puntos.' },
        { tipo: 'escribir', consigna: 'Escribe cómo se llama el punto que separa dos párrafos distintos:', pista: 'Punto y (_parte)', respuestaCorrecta: 'Punto y aparte', explicacion: 'El punto y aparte indica cambio de párrafo.' },
        { tipo: 'seleccionar', consigna: '¿Dónde debe ir la coma cuando llamamos a alguien por su nombre?', opciones: ['Zoe, pásame el libro por favor.', 'Zoe pásame, el libro por favor.', 'Zoe pásame el libro por, favor.'], respuestaCorrecta: 'Zoe, pásame el libro por favor.', explicacion: 'El vocativo se separa con coma.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'Los días del fin de semana son___ sábado y domingo.', opciones: [': (dos puntos)', '! (admiración)'], respuestaCorrecta: ': (dos puntos)', explicacion: 'Anuncia los dos elementos siguientes.' },
        { tipo: 'escribir', consigna: 'Escribe el nombre de los tres puntos seguidos (...) que indican suspenso:', pista: 'Puntos (_uspensivos)', respuestaCorrecta: 'Puntos suspensivos', explicacion: 'Son exactamente tres puntos (...).' },
        { tipo: 'seleccionar', consigna: '¿Cuál signo indica el final definitivo de un cuento o texto?', opciones: ['Punto final', 'Punto y coma', 'Coma'], respuestaCorrecta: 'Punto final', explicacion: 'El punto final cierra todo el escrito.' },
        { tipo: 'completar', consigna: 'Completa la frase:', oracionIncompleta: 'Primero hacemos la tarea___ después salimos a jugar.', opciones: [', (coma)', '¿ (apertura)'], respuestaCorrecta: ', (coma)', explicacion: 'Separa dos ideas relacionadas en la misma oración.' },
        { tipo: 'escribir', consigna: 'Escribe qué signo NO se pone antes de Y en una enumeración simple:', pista: 'Es una palabra de 4 letras (_oma)', respuestaCorrecta: 'Coma', explicacion: 'No ponemos coma antes de "y" al cerrar la lista.' }
      ]
    },
    {
      id: 'ort-j11',
      numero: 11,
      titulo: 'Signos ¿? y ¡! en Acción',
      categoria: 'Puntuación',
      icono: '❓',
      color: 'morado',
      descripcion: 'En español siempre abrimos y cerramos preguntas (¿?) y exclamaciones (¡!).',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cuál pregunta está escrita correctamente en español?', opciones: ['¿Cómo te llamas?', 'Cómo te llamas?', '¿Cómo te llamas'], respuestaCorrecta: '¿Cómo te llamas?', explicacion: 'Siempre se escribe signo de apertura (¿) y cierre (?).' },
        { tipo: 'completar', consigna: 'Completa la exclamación:', oracionIncompleta: '___Qué hermoso día hace hoy!', opciones: ['¡ (apertura de admiración)', '¿ (apertura de pregunta)'], respuestaCorrecta: '¡ (apertura de admiración)', explicacion: 'Expresa alegría y entusiasmo.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente la pregunta "¿qué hora es?" con signos y mayúscula:', pista: 'Usa ¿ y ? (¿___ hora es?)', respuestaCorrecta: '¿Qué hora es?', explicacion: 'Abre con ¿, lleva mayúscula y tilde en Qué, y cierra con ?.' },
        { tipo: 'seleccionar', consigna: '¿Qué signos usamos para expresar sorpresa, susto o alegría?', opciones: ['¡! (admiración)', '¿? (interrogación)', '() (paréntesis)'], respuestaCorrecta: '¡! (admiración)', explicacion: 'Los signos de admiración transmiten emoción.' },
        { tipo: 'completar', consigna: 'Completa la pregunta:', oracionIncompleta: '¿Cuántos años tienes___', opciones: ['? (cierre de pregunta)', '! (cierre de admiración)'], respuestaCorrecta: '? (cierre de pregunta)', explicacion: 'Cierra una pregunta directa.' },
        { tipo: 'escribir', consigna: 'Escribe con signos de admiración la expresión "felicidades":', pista: 'Usa ¡ y ! (¡___!)', respuestaCorrecta: '¡Felicidades!', explicacion: 'Abre con ¡ y cierra con !.' },
        { tipo: 'seleccionar', consigna: '¿Cuál oración exclamativa es correcta?', opciones: ['¡Qué alegría verte!', 'Qué alegría verte!', '¡Qué alegría verte?'], respuestaCorrecta: '¡Qué alegría verte!', explicacion: 'Debe abrir con ¡ y cerrar con !.' },
        { tipo: 'completar', consigna: 'Completa el diálogo:', oracionIncompleta: '___Dónde dejaste tu cuaderno?', opciones: ['¿ (apertura de pregunta)', '¡ (apertura de admiración)'], respuestaCorrecta: '¿ (apertura de pregunta)', explicacion: 'Es una pregunta sobre ubicación.' },
        { tipo: 'escribir', consigna: 'Escribe la palabra interrogativa que lleva tilde en "¿___ vives?":', pista: 'Empieza con D y lleva tilde (_ónde)', respuestaCorrecta: 'Dónde', explicacion: '"Dónde" lleva tilde cuando hace una pregunta.' },
        { tipo: 'seleccionar', consigna: '¿Se pone punto después del signo ? o ! al final de una oración?', opciones: ['No, el propio signo ya incluye el punto', 'Sí, siempre se ponen dos puntos', 'A veces'], respuestaCorrecta: 'No, el propio signo ya incluye el punto', explicacion: 'Nunca se escribe "?." ni "!.".' },
        { tipo: 'completar', consigna: 'Completa la sorpresa:', oracionIncompleta: '¡Ganamos el partido___', opciones: ['! (cierre de admiración)', '? (cierre de pregunta)'], respuestaCorrecta: '! (cierre de admiración)', explicacion: 'Celebra un triunfo con emoción.' },
        { tipo: 'escribir', consigna: 'Escribe con tilde la palabra interrogativa de cantidad: "¿___ lápices tienes?":', pista: 'Empieza con C (_uántos)', respuestaCorrecta: 'Cuántos', explicacion: '"Cuántos" lleva tilde en pregunta.' },
        { tipo: 'seleccionar', consigna: 'Selecciona la opción correcta:', opciones: ['¿Quieres jugar conmigo?', 'Quieres jugar conmigo?', '¿Quieres jugar conmigo!'], respuestaCorrecta: '¿Quieres jugar conmigo?', explicacion: 'Pregunta bien abierta y cerrada.' },
        { tipo: 'completar', consigna: 'Completa la frase:', oracionIncompleta: '___Cuidado con el escalón!', opciones: ['¡ (apertura de admiración)', '¿ (apertura de pregunta)'], respuestaCorrecta: '¡ (apertura de admiración)', explicacion: 'Advertencia exclamativa.' },
        { tipo: 'escribir', consigna: 'Escribe con signos de pregunta "¿por qué?" con tilde:', pista: 'Dos palabras con tilde en qué (¿___ ___?)', respuestaCorrecta: '¿Por qué?', explicacion: 'En pregunta se escribe separado y con tilde: ¿Por qué?.' }
      ]
    },
    {
      id: 'ort-j12',
      numero: 12,
      titulo: 'Sinónimos y Antónimos',
      categoria: 'Gramática',
      icono: '🔄',
      color: 'verde',
      descripcion: 'Amplía tu vocabulario con palabras de significado igual y palabras opuestas.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cuál es un SINÓNIMO de "contento"?', opciones: ['Alegre', 'Triste', 'Enojado'], respuestaCorrecta: 'Alegre', explicacion: 'Contento y alegre tienen significado parecido.' },
        { tipo: 'completar', consigna: 'Completa con el ANTÓNIMO (opuesto):', oracionIncompleta: 'Lo contrario de "generoso" es ___.', opciones: ['egoísta', 'amable'], respuestaCorrecta: 'egoísta', explicacion: 'Generoso comparte; egoísta no comparte.' },
        { tipo: 'escribir', consigna: 'Escribe un sinónimo de "rápido" que empieza con V:', pista: 'Empieza con V y termina en Z (_eloz)', respuestaCorrecta: 'Veloz', explicacion: 'Rápido y veloz significan lo mismo.' },
        { tipo: 'seleccionar', consigna: '¿Cuál es el antónimo de "comenzar"?', opciones: ['Terminar', 'Iniciar', 'Empezar'], respuestaCorrecta: 'Terminar', explicacion: 'Lo opuesto a comenzar es terminar.' },
        { tipo: 'completar', consigna: 'Completa el sinónimo:', oracionIncompleta: 'Un sinónimo de "hogar" es ___.', opciones: ['casa', 'calle'], respuestaCorrecta: 'casa', explicacion: 'Hogar y casa son sinónimos.' },
        { tipo: 'escribir', consigna: 'Escribe el antónimo de "día":', pista: 'Cuando salen la luna y las estrellas (_oche)', respuestaCorrecta: 'Noche', explicacion: 'Día y noche son antónimos.' },
        { tipo: 'seleccionar', consigna: '¿Qué par de palabras son SINÓNIMOS?', opciones: ['Bonito / Hermoso', 'Alto / Bajo', 'Frío / Caliente'], respuestaCorrecta: 'Bonito / Hermoso', explicacion: 'Ambos expresan belleza.' },
        { tipo: 'completar', consigna: 'Completa con el antónimo:', oracionIncompleta: 'Si una caja no está vacía, está ___.', opciones: ['llena', 'abierta'], respuestaCorrecta: 'llena', explicacion: 'Vacía y llena son opuestos.' },
        { tipo: 'escribir', consigna: 'Escribe el antónimo de "fácil":', pista: 'Lleva tilde en FÍ (_ifícil)', respuestaCorrecta: 'Difícil', explicacion: 'Fácil y difícil son antónimos.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra es sinónimo de "escuchar"?', opciones: ['Oír', 'Hablar', 'Gritar'], respuestaCorrecta: 'Oír', explicacion: 'Oír y escuchar son sinónimos.' },
        { tipo: 'completar', consigna: 'Completa el antónimo:', oracionIncompleta: 'Lo contrario de "valiente" es ___.', opciones: ['miedoso', 'audaz'], respuestaCorrecta: 'miedoso', explicacion: 'Valiente y miedoso son opuestos.' },
        { tipo: 'escribir', consigna: 'Escribe el antónimo de "subir":', pista: 'Se escribe con B y J (_ajar)', respuestaCorrecta: 'Bajar', explicacion: 'Subir y bajar son antónimos.' },
        { tipo: 'seleccionar', consigna: '¿Cuál es un sinónimo de "maestro"?', opciones: ['Profesor', 'Alumno', 'Director'], respuestaCorrecta: 'Profesor', explicacion: 'Maestro y profesor son sinónimos.' },
        { tipo: 'completar', consigna: 'Completa con el sinónimo:', oracionIncompleta: 'Un sinónimo de "gigante" es ___.', opciones: ['enorme', 'diminuto'], respuestaCorrecta: 'enorme', explicacion: 'Gigante y enorme significan muy grande.' },
        { tipo: 'escribir', consigna: 'Escribe el antónimo de "verdad":', pista: 'Lo que hacía crecer la nariz de Pinocho (_entira)', respuestaCorrecta: 'Mentira', explicacion: 'Verdad y mentira son antónimos.' }
      ]
    },
    {
      id: 'ort-j13',
      numero: 13,
      titulo: 'Sustantivos y Adjetivos Descriptivos',
      categoria: 'Gramática',
      icono: '🏷️',
      color: 'naranja',
      descripcion: 'Identifica quién realiza la acción (sustantivo) y cómo es (adjetivo).',
      incisos: [
        { tipo: 'seleccionar', consigna: 'En "La rosa blanca perfuma el jardín", ¿cuál es el ADJETIVO?', opciones: ['Blanca', 'Rosa', 'Jardín'], respuestaCorrecta: 'Blanca', explicacion: '"Blanca" describe cómo es la rosa.' },
        { tipo: 'completar', consigna: 'Completa con un adjetivo:', oracionIncompleta: 'El león ___ ruge en la sabana.', opciones: ['valiente', 'correr'], respuestaCorrecta: 'valiente', explicacion: '"Valiente" califica al león.' },
        { tipo: 'escribir', consigna: 'Escribe el sustantivo de la oración "El perro pequeño ladra":', pista: 'Es el animal (_erro)', respuestaCorrecta: 'Perro', explicacion: '"Perro" es el sustantivo común.' },
        { tipo: 'seleccionar', consigna: '¿Qué tipo de palabra nombra personas, animales, cosas o lugares?', opciones: ['Sustantivo', 'Verbo', 'Adverbio'], respuestaCorrecta: 'Sustantivo', explicacion: 'Ejemplos: niño, bosque, libro, escuela.' },
        { tipo: 'completar', consigna: 'Completa con un sustantivo:', oracionIncompleta: 'La ___ roja está sobre la mesa.', opciones: ['manzana', 'dulce'], respuestaCorrecta: 'manzana', explicacion: '"Manzana" es el objeto nombrado.' },
        { tipo: 'escribir', consigna: 'Escribe el adjetivo en "El cielo azul brilla":', pista: 'Es el color (_zul)', respuestaCorrecta: 'Azul', explicacion: '"Azul" describe al cielo.' },
        { tipo: 'seleccionar', consigna: '¿Cuál de estas palabras es un ADJETIVO?', opciones: ['Juguetón', 'Cuaderno', 'Saltar'], respuestaCorrecta: 'Juguetón', explicacion: 'Describe una cualidad.' },
        { tipo: 'completar', consigna: 'Completa la concordancia:', oracionIncompleta: 'Las flores ___ adornan el parque.', opciones: ['amarillas', 'amarillo'], respuestaCorrecta: 'amarillas', explicacion: 'Femenino plural: flores amarillas.' },
        { tipo: 'escribir', consigna: 'Escribe el plural del sustantivo "árbol":', pista: 'Lleva tilde en Á (_rboles)', respuestaCorrecta: 'Árboles', explicacion: 'Árbol → Árboles.' },
        { tipo: 'seleccionar', consigna: 'En "El barco rápido cruza el mar", ¿cuál palabra es el adjetivo?', opciones: ['Rápido', 'Barco', 'Mar'], respuestaCorrecta: 'Rápido', explicacion: 'Indica cómo es el barco.' },
        { tipo: 'completar', consigna: 'Completa con el adjetivo correcto:', oracionIncompleta: 'Un cuento muy ___.', opciones: ['divertido', 'divertida'], respuestaCorrecta: 'divertido', explicacion: 'Masculino singular: cuento divertido.' },
        { tipo: 'escribir', consigna: 'Escribe el sustantivo colectivo que nombra a un conjunto de muchos árboles:', pista: 'Empieza con B (_osque)', respuestaCorrecta: 'Bosque', explicacion: '"Bosque" es un sustantivo colectivo.' },
        { tipo: 'seleccionar', consigna: '¿Cuál palabra es un sustantivo propio?', opciones: ['Monterrey', 'ciudad', 'montaña'], respuestaCorrecta: 'Monterrey', explicacion: 'Nombra una ciudad específica.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'Los niños ___ leen muchos libros.', opciones: ['curiosos', 'curioso'], respuestaCorrecta: 'curiosos', explicacion: 'Masculino plural: niños curiosos.' },
        { tipo: 'escribir', consigna: 'Escribe el adjetivo opuesto a "pequeño" para describir a un elefante:', pista: 'Empieza con G (_rande)', respuestaCorrecta: 'Grande', explicacion: '"Grande" es un adjetivo calificativo.' }
      ]
    },
    {
      id: 'ort-j14',
      numero: 14,
      titulo: 'Verbos en Acción (Pasado, Presente, Futuro)',
      categoria: 'Gramática',
      icono: '⚡',
      color: 'azul',
      descripcion: 'Descubre las acciones y conjúgalas en ayer, hoy y mañana.',
      incisos: [
        { tipo: 'seleccionar', consigna: 'En "Los niños leen cuentos", ¿cuál palabra es el VERBO?', opciones: ['Leen', 'Niños', 'Cuentos'], respuestaCorrecta: 'Leen', explicacion: '"Leen" indica la acción.' },
        { tipo: 'completar', consigna: 'Completa en tiempo FUTURO:', oracionIncompleta: 'Mañana nosotros ___ al museo.', opciones: ['iremos', 'fuimos'], respuestaCorrecta: 'iremos', explicacion: '"Mañana" indica una acción futura.' },
        { tipo: 'escribir', consigna: 'Escribe el verbo en infinitivo de "cantando" (termina en -ar):', pista: 'Empieza con C (_antar)', respuestaCorrecta: 'Cantar', explicacion: 'Los verbos en infinitivo terminan en -ar, -er, -ir.' },
        { tipo: 'seleccionar', consigna: '¿En qué tiempo está el verbo en "Ayer comí manzanas"?', opciones: ['Pasado (Pretérito)', 'Presente', 'Futuro'], respuestaCorrecta: 'Pasado (Pretérito)', explicacion: '"Ayer comí" ya ocurrió.' },
        { tipo: 'completar', consigna: 'Completa en PRESENTE:', oracionIncompleta: 'Hoy yo ___ mi tarea con alegría.', opciones: ['hago', 'haré'], respuestaCorrecta: 'hago', explicacion: 'Acción que ocurre ahora mismo.' },
        { tipo: 'escribir', consigna: 'Escribe el verbo en infinitivo de "escribiendo" (termina en -ir):', pista: 'Empieza con E (_scribir)', respuestaCorrecta: 'Escribir', explicacion: 'Infinitivo: escribir.' },
        { tipo: 'seleccionar', consigna: '¿Cuál de estas palabras es un VERBO?', opciones: ['Saltar', 'Pelota', 'Verde'], respuestaCorrecta: 'Saltar', explicacion: 'Expresa una acción.' },
        { tipo: 'completar', consigna: 'Completa en PASADO:', oracionIncompleta: 'El año pasado mi hermana ___ a nadar.', opciones: ['aprendió', 'aprenderá'], respuestaCorrecta: 'aprendió', explicacion: 'Lleva tilde en la ó por ser pasado.' },
        { tipo: 'escribir', consigna: 'Escribe el futuro del verbo "jugar" para "yo" (lleva tilde en É):', pista: 'Mañana yo ___ (Jugar_)', respuestaCorrecta: 'Jugaré', explicacion: 'Yo jugaré mañana.' },
        { tipo: 'seleccionar', consigna: '¿Cuál verbo está en tiempo PRESENTE?', opciones: ['Estudiamos', 'Estudiaremos', 'Estudiamos ayer'], respuestaCorrecta: 'Estudiamos', explicacion: 'Acción actual.' },
        { tipo: 'completar', consigna: 'Completa la oración:', oracionIncompleta: 'Las aves ___ por el cielo azul.', opciones: ['vuelan', 'vuela'], respuestaCorrecta: 'vuelan', explicacion: 'Sujeto en plural (las aves) → verbo en plural (vuelan).' },
        { tipo: 'escribir', consigna: 'Escribe el verbo en infinitivo de "leyendo" (termina en -er):', pista: 'Empieza con L (_eer)', respuestaCorrecta: 'Leer', explicacion: 'Infinitivo: leer.' },
        { tipo: 'seleccionar', consigna: '¿Qué terminaciones tienen los verbos en infinitivo?', opciones: ['-ar, -er, -ir', '-ito, -ita', '-ción, -sión'], respuestaCorrecta: '-ar, -er, -ir', explicacion: 'Ejemplo: amar, comer, vivir.' },
        { tipo: 'completar', consigna: 'Completa en FUTURO:', oracionIncompleta: 'El próximo domingo mi familia ___ un árbol.', opciones: ['plantará', 'plantó'], respuestaCorrecta: 'plantará', explicacion: 'Acción que sucederá en el futuro.' },
        { tipo: 'escribir', consigna: 'Escribe el verbo de la oración "El sol ilumina el bosque":', pista: 'Empieza con I (_lumina)', respuestaCorrecta: 'Ilumina', explicacion: '"Ilumina" es la acción que realiza el sol.' }
      ]
    },
    {
      id: 'ort-j15',
      numero: 15,
      titulo: 'Gran Desafío Final de Ortografía',
      categoria: 'Gramática',
      icono: '👑',
      color: 'morado',
      descripcion: 'Mezcla final de letras, acentos, puntuación y gramática para coronarte experto.',
      incisos: [
        { tipo: 'seleccionar', consigna: '¿Cuál oración está 100% libre de errores?', opciones: ['¿Dónde compraste ese lápiz azul?', 'Donde compraste ese lapiz asul?', '¿Dónde compraste ese lápis azul?'], respuestaCorrecta: '¿Dónde compraste ese lápiz azul?', explicacion: 'Signos ¿?, tilde en Dónde y lápiz, y Z en azul.' },
        { tipo: 'completar', consigna: 'Completa con B o V:', oracionIncompleta: 'El ___iento mueve las hojas del ár___ol.', opciones: ['V / b (viento / árbol)', 'B / v (biento / árvol)'], respuestaCorrecta: 'V / b (viento / árbol)', explicacion: '"Viento" con V y "árbol" con B.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente con tilde la palabra esdrújula "pajaros":', pista: 'Lleva tilde en PÁ (_ájaros)', respuestaCorrecta: 'Pájaros', explicacion: 'PÁ-ja-ros es esdrújula.' },
        { tipo: 'seleccionar', consigna: '¿Cuál es el plural correcto de "cruz"?', opciones: ['Cruces', 'Cruzes', 'Cruses'], respuestaCorrecta: 'Cruces', explicacion: 'Z final cambia a C antes de E.' },
        { tipo: 'completar', consigna: 'Completa con H o sin H:', oracionIncompleta: 'En el bosque vimos las ___uellas de un oso.', opciones: ['h (huellas)', 'sin h (uellas)'], respuestaCorrecta: 'h (huellas)', explicacion: 'Empieza con hue- → lleva H.' },
        { tipo: 'escribir', consigna: 'Escribe con signos de admiración la palabra "bravo":', pista: 'Usa ¡ y ! (¡___!)', respuestaCorrecta: '¡Bravo!', explicacion: 'Abre con ¡ y cierra con !.' },
        { tipo: 'seleccionar', consigna: '¿Qué palabra está bien escrita?', opciones: ['Pingüino', 'Pinguino', 'Pinjüino'], respuestaCorrecta: 'Pingüino', explicacion: 'Lleva diéresis en la ü.' },
        { tipo: 'completar', consigna: 'Completa después de M:', oracionIncompleta: 'Tocamos la ca___pana de la escuela.', opciones: ['mp (campana)', 'np (canpana)'], respuestaCorrecta: 'mp (campana)', explicacion: 'Siempre se escribe M antes de P y B.' },
        { tipo: 'escribir', consigna: 'Escribe el antónimo de "triste" que empieza con A:', pista: 'Sinónimo de contento (_legre)', respuestaCorrecta: 'Alegre', explicacion: 'Triste y alegre son antónimos.' },
        { tipo: 'seleccionar', consigna: '¿Por qué lleva tilde la palabra "colibrí"?', opciones: ['Porque es aguda y termina en vocal', 'Porque es grave', 'Porque empieza con C'], respuestaCorrecta: 'Porque es aguda y termina en vocal', explicacion: 'Co-li-BRÍ suena fuerte al final y termina en Í.' },
        { tipo: 'completar', consigna: 'Completa con R o RR:', oracionIncompleta: 'El tren pasa por el fe___ocarril.', opciones: ['rr (ferrocarril)', 'r (ferocarril)'], respuestaCorrecta: 'rr (ferrocarril)', explicacion: 'Sonido fuerte entre vocales lleva RR.' },
        { tipo: 'escribir', consigna: 'Escribe el verbo en "La niña dibuja una estrella":', pista: 'Es la acción (_ibuja)', respuestaCorrecta: 'Dibuja', explicacion: '"Dibuja" es el verbo.' },
        { tipo: 'seleccionar', consigna: '¿Qué signo se usa para separar elementos en una lista?', opciones: ['La coma (,)', 'El punto final (.)', 'El guion (-)'], respuestaCorrecta: 'La coma (,)', explicacion: 'Separa los elementos enumerados.' },
        { tipo: 'completar', consigna: 'Completa con mayúscula:', oracionIncompleta: 'Visitamos la ciudad de ___uanajuato.', opciones: ['G (Guanajuato)', 'g (guanajuato)'], respuestaCorrecta: 'G (Guanajuato)', explicacion: 'Nombre propio de lugar.' },
        { tipo: 'escribir', consigna: 'Escribe correctamente la palabra "bicicleta":', pista: 'Empieza con B y lleva C (_icicleta)', respuestaCorrecta: 'Bicicleta', explicacion: '¡Felicidades por dominar los 15 juegos de ortografía!' }
      ]
    }
  ];

  get juegosFiltrados(): JuegoOrtografia[] {
    if (this.filtroCategoria === 'Todos') return this.catalogoJuegos;
    return this.catalogoJuegos.filter((j) => j.categoria === this.filtroCategoria);
  }

  async ngOnInit(): Promise<void> {
    this.subs.push(
      this.firebaseService.puntos$.subscribe((pts) => {
        this.puntos = pts;
        this.cdr.detectChanges();
      })
    );

    const nube = await this.firebaseService.obtenerDatosUsuario();
    if (nube) {
      this.puntos = Number(nube.puntos ?? 0);
      this.edadNino = Number(nube.edad ?? 7);
      if (Array.isArray(nube.ortografiaCompletados)) {
        nube.ortografiaCompletados.forEach((id: string) => this.juegosCompletados.add(id));
      }
      this.cdr.detectChanges();
      return;
    }

    const uRaw = localStorage.getItem('usuario_apilando');
    if (uRaw) {
      const u = JSON.parse(uRaw);
      this.puntos = Number(u.puntos ?? 0);
      this.edadNino = Number(u.edad ?? 7);
    } else {
      const pts = localStorage.getItem('apilando_puntos');
      if (pts !== null) this.puntos = Number(pts);
    }

    const compRaw = localStorage.getItem('apilando_ortografia_completados');
    if (compRaw) {
      JSON.parse(compRaw).forEach((id: string) => this.juegosCompletados.add(id));
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
  }

  abrirJuego(juego: JuegoOrtografia): void {
    this.juegoActivo = juego;
    this.indiceInciso = 0;
    this.respuestaEscrita = '';
    this.opcionElegida = null;
    this.estadoInciso = null;
    this.aciertosJuego = 0;
    this.juegoTerminado = false;
  }

  cerrarJuego(): void {
    this.juegoActivo = null;
  }

  async seleccionarOpcion(opcion: string): Promise<void> {
    if (!this.juegoActivo || this.estadoInciso !== null) return;
    this.opcionElegida = opcion;
    const inciso = this.juegoActivo.incisos[this.indiceInciso];
    await this.evaluarRespuesta(opcion === inciso.respuestaCorrecta);
  }

  async comprobarEscritura(): Promise<void> {
    if (!this.juegoActivo || this.estadoInciso !== null || !this.respuestaEscrita.trim()) return;
    const inciso = this.juegoActivo.incisos[this.indiceInciso];
    const normalizar = (txt: string) => txt.trim().toLowerCase().replace(/\s+/g, '');
    await this.evaluarRespuesta(normalizar(this.respuestaEscrita) === normalizar(inciso.respuestaCorrecta));
  }

  private async evaluarRespuesta(esCorrecto: boolean): Promise<void> {
    if (esCorrecto) {
      this.estadoInciso = 'correcto';
      this.aciertosJuego++;
      this.puntos = await this.firebaseService.sumarPuntos(10);
    } else {
      this.estadoInciso = 'incorrecto';
    }
  }

  async siguienteInciso(): Promise<void> {
    if (!this.juegoActivo) return;
    if (this.indiceInciso + 1 < this.juegoActivo.incisos.length) {
      this.indiceInciso++;
      this.respuestaEscrita = '';
      this.opcionElegida = null;
      this.estadoInciso = null;
    } else {
      this.juegoTerminado = true;
      this.juegosCompletados.add(this.juegoActivo.id);
      localStorage.setItem(
        'apilando_ortografia_completados',
        JSON.stringify(Array.from(this.juegosCompletados))
      );

      if (this.aciertosJuego >= 12) {
        this.puntos = await this.firebaseService.sumarPuntos(30);
      }

      const pctProgreso = Math.min(
        100,
        Math.round((this.juegosCompletados.size / this.catalogoJuegos.length) * 100)
      );
      localStorage.setItem('apilando_progreso_ortografia', String(pctProgreso));

      const datosActuales: any = await this.firebaseService.obtenerDatosUsuario();
      const progresoPadresPrevio = datosActuales?.progresoPadres || {};
      const porModuloPrevio = progresoPadresPrevio.porModulo || {};
      const progresoPadresActualizado = {
        ...progresoPadresPrevio,
        actualizadoEl: new Date().toISOString(),
        porModulo: {
          ...porModuloPrevio,
          ortografia: {
            ...(porModuloPrevio.ortografia || {}),
            nombre: 'Ortografía y Gramática',
            testsCompletados: this.juegosCompletados.size,
            totalTests: this.catalogoJuegos.length,
            porcentaje: pctProgreso
          }
        }
      };
      localStorage.setItem('apilando_progreso_padres', JSON.stringify(progresoPadresActualizado));

      await this.firebaseService.registrarActividadCompletada(
        0,
        {
          puntos: this.puntos,
          ortografiaCompletados: Array.from(this.juegosCompletados),
          progresoPadres: progresoPadresActualizado
        },
        'Ortografía y Escritura'
      );
      this.cdr.detectChanges();
    }
  }

  volverAlPanel(): void {
    this.router.navigate(['/panel']);
  }
}
