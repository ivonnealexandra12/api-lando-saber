import { Component, OnInit, OnDestroy, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Unsubscribe } from 'firebase/firestore';
import { FirebaseService, ArticuloColocado, DatosUsuarioFirebase } from '../../services/firebase.service';

export interface ArticuloTienda {
  id: string;
  nombre: string;
  categoria: 'avatar' | 'mascota' | 'accesorio';
  precio: number;
  imagenUrl: string;
  emojiRespaldo: string;
}

@Component({
  selector: 'app-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './panel.html',
  styleUrl: './panel.css'
})
export class Panel implements OnInit, OnDestroy {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private cdr = inject(ChangeDetectorRef);

  private puntosSub: Subscription | null = null;
  private rachaSub: Subscription | null = null;
  private firestoreUnsub: Unsubscribe | null = null;
  private timerPantalla: any = null;
  private audioFondo: HTMLAudioElement | null = null;

  // Datos principales del estudiante
  nombreUsuario: string = 'Explorador';
  edadUsuario: number = 8;
  puntos: number = Number(localStorage.getItem('apilando_puntos') || 0);
  racha: number = 1;
  protectoresRacha: number = 1;
  actividadesCompletadas: number = 0;
  mensajeRacha: string = '';

  // Tema visual y música
  temaActivo: 'rosa' | 'cielo' | 'menta' | 'lavanda' = 'menta';
  musicaActiva: boolean = false;

  // Avatar, clóset y probador interactivo arrastrable
  avatarActual: string = 'avatar 1.png';
  desbloqueados: string[] = ['avatar 1.png'];
  articulosColocados: ArticuloColocado[] = [];
  categoriaTiendaActiva: 'todos' | 'avatar' | 'mascota' | 'accesorio' = 'todos';
  articuloArrastrandoId: string | null = null;
  mensajeTienda: string = '';

  // Temporizador y tareas del día
  tiempoRestanteSegundos: number = 30 * 60;
  avisoDescansoVisible: boolean = false;
  tareasDia: any[] = [];

  catalogoTienda: ArticuloTienda[] = [
    // Avatares
    { id: 'avatar 1.png', nombre: 'Explorador Inicial', categoria: 'avatar', precio: 0, imagenUrl: '/avatar 1.png', emojiRespaldo: '🧒' },
    { id: 'avatar 2.png', nombre: 'Aventurera Estelar', categoria: 'avatar', precio: 40, imagenUrl: '/avatar 2.png', emojiRespaldo: '👧' },
    { id: 'avatar 3.png', nombre: 'Científico Curioso', categoria: 'avatar', precio: 60, imagenUrl: '/avatar 3.png', emojiRespaldo: '🧑‍🔬' },
    { id: 'avatar 4.png', nombre: 'Guardiana del Bosque', categoria: 'avatar', precio: 80, imagenUrl: '/avatar 4.png', emojiRespaldo: '🧝‍♀️' },

    // Mascotas
    { id: 'mascota_perrito.png', nombre: 'Perrito Leal', categoria: 'mascota', precio: 50, imagenUrl: '/mascota_perrito.png', emojiRespaldo: '🐶' },
    { id: 'mascota_gatito.png', nombre: 'Gatito Mágico', categoria: 'mascota', precio: 50, imagenUrl: '/mascota_gatito.png', emojiRespaldo: '🐱' },
    { id: 'mascota_buho.png', nombre: 'Búho Sabio', categoria: 'mascota', precio: 75, imagenUrl: '/mascota_buho.png', emojiRespaldo: '🦉' },
    { id: 'mascota_dragon.png', nombre: 'Dragón Amistoso', categoria: 'mascota', precio: 120, imagenUrl: '/mascota_dragon.png', emojiRespaldo: '🐲' },

    // Accesorios para colocar sobre el avatar
    { id: 'acc_corona.png', nombre: 'Corona Real', categoria: 'accesorio', precio: 45, imagenUrl: '/acc_corona.png', emojiRespaldo: '👑' },
    { id: 'acc_lentes.png', nombre: 'Lentes Geniales', categoria: 'accesorio', precio: 35, imagenUrl: '/acc_lentes.png', emojiRespaldo: '🕶️' },
    { id: 'acc_sombrero.png', nombre: 'Sombrero Mágico', categoria: 'accesorio', precio: 55, imagenUrl: '/acc_sombrero.png', emojiRespaldo: '🎩' },
    { id: 'acc_mochila.png', nombre: 'Mochila Cohete', categoria: 'accesorio', precio: 70, imagenUrl: '/acc_mochila.png', emojiRespaldo: '🎒' }
  ];

  async ngOnInit(): Promise<void> {
    this.puntosSub = this.firebaseService.puntos$.subscribe((pts) => {
      this.puntos = pts;
      this.cdr.detectChanges();
    });

    this.rachaSub = this.firebaseService.racha$.subscribe((r) => {
      this.racha = r;
      this.cdr.detectChanges();
    });

    const datos = await this.firebaseService.obtenerDatosUsuario();
    if (datos) {
      this.aplicarDatosUsuario(datos);
      const resRacha = await this.firebaseService.verificarYDescontarRacha(datos);
      this.racha = resRacha.racha;
      this.protectoresRacha = resRacha.protectores;
      if (resRacha.mensaje) {
        this.mensajeRacha = resRacha.mensaje;
      }
    }

    this.firestoreUnsub = this.firebaseService.escucharDatosUsuario((actualizados) => {
      this.aplicarDatosUsuario(actualizados);
      this.cdr.detectChanges();
    });

    this.iniciarTemporizadorPantalla();
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    if (this.puntosSub) this.puntosSub.unsubscribe();
    if (this.rachaSub) this.rachaSub.unsubscribe();
    if (this.firestoreUnsub) this.firestoreUnsub();
    if (this.timerPantalla) clearInterval(this.timerPantalla);
    if (this.audioFondo) {
      this.audioFondo.pause();
      this.audioFondo = null;
    }
  }

  private aplicarDatosUsuario(datos: DatosUsuarioFirebase): void {
    this.nombreUsuario = datos.nombre || 'Explorador';
    this.edadUsuario = Number(datos.edad ?? 8);
    this.puntos = Number(datos.puntos ?? this.puntos ?? 0);
    this.racha = Number(datos.racha ?? datos.rachaDias ?? 1);
    this.protectoresRacha = Number(datos.protectoresRacha ?? 0);
    this.actividadesCompletadas = Number(datos.actividadesCompletadasCount ?? 0);

    if (datos.temaPastel) {
      this.temaActivo = datos.temaPastel;
    }
    if (datos.avatarSeleccionado) {
      this.avatarActual = datos.avatarSeleccionado.replace(/^\//, '');
    }

    const lista = Array.from(
      new Set<string>([
        'avatar 1.png',
        ...(Array.isArray(datos.desbloqueados) ? datos.desbloqueados : []),
        ...(Array.isArray(datos.comprasIds) ? datos.comprasIds : [])
      ])
    ).map((i) => String(i).replace(/^\//, ''));
    this.desbloqueados = lista;

    if (Array.isArray(datos.articulosColocados)) {
      this.articulosColocados = datos.articulosColocados.map((art) => ({
        ...art,
        imagenUrl: art.imagenUrl || art.url || `/${art.id}`,
        xPercent: art.xPercent ?? art.x ?? 50,
        yPercent: art.yPercent ?? art.y ?? 50,
        tamanoPx: art.tamanoPx ?? 68
      }));
    }

    if (Array.isArray(datos.tareasDiaLista)) {
      this.tareasDia = datos.tareasDiaLista;
    }
  }

  // ==================== TEMAS Y MÚSICA ====================
  async cambiarTema(tema: 'rosa' | 'cielo' | 'menta' | 'lavanda'): Promise<void> {
    this.temaActivo = tema;
    await this.firebaseService.actualizarDatosUsuario({ temaPastel: tema });
  }

  alternarMusica(): void {
    if (!this.audioFondo) {
      this.audioFondo = new Audio('/musica-fondo.mp3');
      this.audioFondo.loop = true;
      this.audioFondo.volume = 0.25;
    }

    if (this.musicaActiva) {
      this.audioFondo.pause();
      this.musicaActiva = false;
    } else {
      this.audioFondo
        .play()
        .then(() => {
          this.musicaActiva = true;
          this.cdr.detectChanges();
        })
        .catch(() => {
          this.musicaActiva = false;
        });
    }
  }

  // ==================== TIENDA, CLÓSET Y PROBADOR ARRASTRABLE ====================
  get articulosFiltrados(): ArticuloTienda[] {
    if (this.categoriaTiendaActiva === 'todos') return this.catalogoTienda;
    return this.catalogoTienda.filter((a) => a.categoria === this.categoriaTiendaActiva);
  }

  estaDesbloqueado(id: string): boolean {
    const limpio = id.replace(/^\//, '');
    return this.desbloqueados.includes(limpio) || this.desbloqueados.includes(id);
  }

  estaEnProbador(id: string): boolean {
    return this.articulosColocados.some((a) => a.id === id);
  }

  async interactuarArticulo(item: ArticuloTienda): Promise<void> {
    this.mensajeTienda = '';
    const limpio = item.id.replace(/^\//, '');

    if (!this.estaDesbloqueado(limpio)) {
      if (this.puntos < item.precio) {
        this.mensajeTienda = `Te faltan ${item.precio - this.puntos} Pts para desbloquear "${item.nombre}".`;
        return;
      }

      const nuevoSaldo = this.puntos - item.precio;
      const nuevosDesbloqueados = Array.from(new Set([...this.desbloqueados, limpio]));
      this.puntos = nuevoSaldo;
      this.desbloqueados = nuevosDesbloqueados;
      this.mensajeTienda = `🎉 ¡Desbloqueaste "${item.nombre}"! Ahora puedes equiparlo.`;

      await this.firebaseService.actualizarDatosUsuario({
        puntos: nuevoSaldo,
        desbloqueados: nuevosDesbloqueados,
        comprasIds: nuevosDesbloqueados
      });
    }

    if (item.categoria === 'avatar') {
      this.avatarActual = limpio;
      await this.firebaseService.actualizarDatosUsuario({ avatarSeleccionado: limpio });
      this.cdr.detectChanges();
      return;
    }

    // Mascota o accesorio: agregar o quitar del escenario interactivo
    const yaPuesto = this.articulosColocados.findIndex((a) => a.id === limpio);
    if (yaPuesto >= 0) {
      this.articulosColocados.splice(yaPuesto, 1);
    } else {
      this.articulosColocados.push({
        id: limpio,
        nombre: item.nombre,
        imagenUrl: item.imagenUrl,
        url: item.imagenUrl,
        xPercent: item.categoria === 'mascota' ? 78 : 50,
        yPercent: item.categoria === 'mascota' ? 76 : 24,
        tamanoPx: item.categoria === 'mascota' ? 74 : 62
      });
    }

    await this.guardarArticulosColocados();
    this.cdr.detectChanges();
  }

  iniciarArrastre(event: PointerEvent, id: string): void {
    event.preventDefault();
    this.articuloArrastrandoId = id;
  }

  moverArrastre(event: PointerEvent, contenedor: HTMLElement): void {
    if (!this.articuloArrastrandoId) return;
    const rect = contenedor.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(8, Math.min(92, ((event.clientY - rect.top) / rect.height) * 100));

    const art = this.articulosColocados.find((a) => a.id === this.articuloArrastrandoId);
    if (art) {
      art.xPercent = Math.round(xPct);
      art.yPercent = Math.round(yPct);
      art.x = art.xPercent;
      art.y = art.yPercent;
    }
  }

  async soltarArrastre(): Promise<void> {
    if (!this.articuloArrastrandoId) return;
    this.articuloArrastrandoId = null;
    await this.guardarArticulosColocados();
  }

  async cambiarTamanoArticulo(id: string, delta: number, event: Event): Promise<void> {
    event.stopPropagation();
    const art = this.articulosColocados.find((a) => a.id === id);
    if (!art) return;
    art.tamanoPx = Math.max(36, Math.min(130, (art.tamanoPx || 68) + delta));
    await this.guardarArticulosColocados();
  }

  async quitarArticuloProbador(id: string, event: Event): Promise<void> {
    event.stopPropagation();
    this.articulosColocados = this.articulosColocados.filter((a) => a.id !== id);
    await this.guardarArticulosColocados();
  }

  private async guardarArticulosColocados(): Promise<void> {
    await this.firebaseService.actualizarDatosUsuario({
      articulosColocados: this.articulosColocados
    });
  }

  manejarErrorImagen(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    const fallback = img.nextElementSibling as HTMLElement | null;
    if (fallback) fallback.style.display = 'flex';
  }

  // ==================== TEMPORIZADOR Y NAVEGACIÓN ====================
  private iniciarTemporizadorPantalla(): void {
    this.timerPantalla = setInterval(() => {
      if (this.tiempoRestanteSegundos > 0) {
        this.tiempoRestanteSegundos--;
        if (this.tiempoRestanteSegundos === 0) {
          this.avisoDescansoVisible = true;
        }
        this.cdr.detectChanges();
      }
    }, 1000);
  }

  get tiempoFormateado(): string {
    const min = Math.floor(this.tiempoRestanteSegundos / 60);
    const seg = this.tiempoRestanteSegundos % 60;
    return `${String(min).padStart(2, '0')}:${String(seg).padStart(2, '0')}`;
  }

  irAModulo(ruta: string): void {
    this.router.navigate([ruta]);
  }

  async cerrarSesion(): Promise<void> {
    await this.firebaseService.cerrarSesion();
    this.router.navigate(['/login']);
  }
}
