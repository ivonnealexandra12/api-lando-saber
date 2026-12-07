import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { doc, getDoc, setDoc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '../firebase';

export interface ArticuloColocado {
  id: string;
  nombre: string;
  imagenUrl?: string;
  url?: string;
  xPercent?: number;
  yPercent?: number;
  tamanoPx?: number;
  x?: number;
  y?: number;
}
export interface DatosUsuarioFirebase {
  uid?: string;
  email?: string;
  correo?: string;
  nombre: string;
  edad: number;
  puntos: number;
  racha?: number;
  rachaDias?: number;
  ultimaFechaConexion: string;
  ultimaFechaActividad?: string;
  ultimoAcceso?: string;
  protectoresRacha: number;
  actividadesCompletadasCount: number;
  avatarSeleccionado: string;
  accesorioEquipado: string;
  mascotaEquipada: string;
  articulosColocados?: ArticuloColocado[];
  desbloqueados: string[];
  comprasIds?: string[];
  tiempoRestanteSegundos: number;
  fechaTiempoRestante: string;
  minutosLimitePantalla?: number;
  metaFamiliarSemana?: string;
  temaPastel?: 'rosa' | 'cielo' | 'menta' | 'lavanda';
  tareasPersonalizadas?: any[];
  tareasCompletadasIds?: string[];
  tareasDiaFecha?: string;
  tareasDiaLista?: any[];
  resultadosEvaluador?: Record<string, any>;
  progresoPadres?: any;
  ortografiaCompletados?: string[];
  matematicasCompletados?: string[];
  tablasDominadas?: number[];
  cuentosCompletados?: string[];
  lecturasCompletadas?: string[];
  ambienteCompletados?: string[];
  manualidadesCompletadas?: string[];
  progresoEco?: number;
  privacidadAceptada?: boolean;
  fechaAceptacionPrivacidad?: string;
}

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  puntos$ = new BehaviorSubject<number>(Number(localStorage.getItem('apilando_puntos') || 0));
  racha$ = new BehaviorSubject<number>(0);

  constructor() {
    const local = localStorage.getItem('usuario_apilando');
    if (local) {
      try {
        const u = JSON.parse(local);
        if (typeof u.puntos === 'number') this.puntos$.next(u.puntos);
        if (typeof u.racha === 'number') this.racha$.next(u.racha);
      } catch {}
    }
  }

  private obtenerDb() {
    return db;
  }

  // Evita que una consulta lenta a Firestore congele el login o el panel
  private conTimeout<T>(promesa: Promise<T>, ms: number = 4500): Promise<T> {
    return Promise.race([
      promesa,
      new Promise<T>((_, reject) => setTimeout(() => reject(new Error('timeout_firestore')), ms))
    ]);
  }

  private esperarUidAuth(): Promise<string | null> {
    return new Promise((resolve) => {
      try {
        if (auth.currentUser?.uid) {
          resolve(auth.currentUser.uid);
          return;
        }
        let resuelto = false;
        const timer = setTimeout(() => {
          if (!resuelto) {
            resuelto = true;
            try { unsubscribe(); } catch {}
            resolve(this.obtenerUidLocal());
          }
        }, 2500);

        const unsubscribe = onAuthStateChanged(auth, (user) => {
          if (!resuelto) {
            resuelto = true;
            clearTimeout(timer);
            unsubscribe();
            resolve(user?.uid || this.obtenerUidLocal());
          }
        });
      } catch {
        resolve(this.obtenerUidLocal());
      }
    });
  }

  private obtenerUidLocal(): string | null {
    try {
      if (auth.currentUser?.uid) return auth.currentUser.uid;
    } catch {}
    const uRaw = localStorage.getItem('usuario_apilando');
    if (uRaw) {
      try {
        const u = JSON.parse(uRaw);
        return u.uid || u.id || null;
      } catch {}
    }
    return null;
  }

  private obtenerEmailLocal(): string | null {
    try {
      if (auth.currentUser?.email) return auth.currentUser.email.trim().toLowerCase();
    } catch {}
    const uRaw = localStorage.getItem('usuario_apilando');
    if (uRaw) {
      try {
        const u = JSON.parse(uRaw);
        const mail = u.email || u.correo;
        return mail ? String(mail).trim().toLowerCase() : null;
      } catch {}
    }
    return null;
  }

  async inicializarUsuarioNuevo(
    uid: string,
    nombre: string,
    edad: number,
    email?: string,
    privacidadAceptada: boolean = true,
    avatarInicial: string = 'avatar 1.png'
  ): Promise<DatosUsuarioFirebase> {
    const hoy = this.obtenerFechaHoyISO();
    const mailLimpio = (email || '').trim().toLowerCase();
    const avatarLimpio = avatarInicial.replace(/^\//, '');

    const perfilInicial: DatosUsuarioFirebase = {
      uid,
      email: mailLimpio,
      correo: mailLimpio,
      nombre: nombre || 'Estudiante',
      edad: edad || 7,
      puntos: 50,
      racha: 1,
      rachaDias: 1,
      ultimaFechaConexion: hoy,
      ultimaFechaActividad: hoy,
      ultimoAcceso: hoy,
      protectoresRacha: 1,
      actividadesCompletadasCount: 0,
      avatarSeleccionado: avatarLimpio,
      accesorioEquipado: '',
      mascotaEquipada: '',
      articulosColocados: [],
      desbloqueados: [avatarLimpio],
      comprasIds: [avatarLimpio],
      tiempoRestanteSegundos: 30 * 60,
      fechaTiempoRestante: hoy,
      minutosLimitePantalla: 30,
      temaPastel: 'menta',
      privacidadAceptada,
      fechaAceptacionPrivacidad: new Date().toISOString()
    };

    this.puntos$.next(50);
    this.racha$.next(1);
    localStorage.setItem('usuario_apilando', JSON.stringify(perfilInicial));
    localStorage.setItem('apilando_puntos', '50');

    try {
      await this.conTimeout(
        setDoc(doc(this.obtenerDb(), `usuarios/${uid}`), perfilInicial, { merge: true }),
        4000
      );
      if (mailLimpio) {
        setDoc(doc(this.obtenerDb(), `usuarios/${mailLimpio}`), perfilInicial, { merge: true }).catch(() => {});
      }
    } catch (e) {
      console.warn('Guardado local inmediato; sincronizando nube en segundo plano:', e);
    }

    return perfilInicial;
  }

  async obtenerDatosUsuario(): Promise<DatosUsuarioFirebase | null> {
    const uid = await this.esperarUidAuth();
    const email = this.obtenerEmailLocal();

    try {
      let data: any = null;

      if (uid) {
        const snapUid = await this.conTimeout(getDoc(doc(this.obtenerDb(), `usuarios/${uid}`)), 4500);
        if (snapUid.exists()) data = snapUid.data();
      }

      if (!data && email) {
        const snapEmail = await this.conTimeout(getDoc(doc(this.obtenerDb(), `usuarios/${email}`)), 4500);
        if (snapEmail.exists()) data = snapEmail.data();
      }

      if (data) {
        data.uid = uid || data.uid;
        data.racha = Number(data.racha ?? data.rachaDias ?? 1);
        data.rachaDias = data.racha;
        data.puntos = Number(data.puntos ?? 0);

        const listaDesbloqueados = Array.from(
          new Set<string>([
            ...(Array.isArray(data.desbloqueados) ? data.desbloqueados : []),
            ...(Array.isArray(data.comprasIds) ? data.comprasIds : [])
          ])
        ).map((item) => String(item).replace(/^\//, ''));

        data.desbloqueados = listaDesbloqueados;
        data.comprasIds = listaDesbloqueados;
        if (!Array.isArray(data.articulosColocados)) {
          data.articulosColocados = [];
        }

        this.puntos$.next(data.puntos);
        this.racha$.next(data.racha);
        localStorage.setItem('usuario_apilando', JSON.stringify(data));
        localStorage.setItem('apilando_puntos', String(data.puntos));
        return data as DatosUsuarioFirebase;
      }
    } catch (error) {
      console.warn('Usando respaldo local por lentitud o fallo de red:', error);
    }

    const local = localStorage.getItem('usuario_apilando');
    if (local) {
      try {
        const parsed = JSON.parse(local);
        this.puntos$.next(Number(parsed.puntos ?? 0));
        this.racha$.next(Number(parsed.racha ?? 0));
        return parsed;
      } catch {}
    }

    return null;
  }

  escucharDatosUsuario(callback: (datos: DatosUsuarioFirebase) => void): Unsubscribe | null {
    const uid = this.obtenerUidLocal();
    if (!uid) return null;

    return onSnapshot(doc(this.obtenerDb(), `usuarios/${uid}`), (snap) => {
      if (snap.exists()) {
        const data = snap.data() as DatosUsuarioFirebase;
        data.uid = uid;
        data.puntos = Number(data.puntos ?? 0);
        data.racha = Number(data.racha ?? data.rachaDias ?? 0);
        data.rachaDias = data.racha;
        const listaDesbloqueados = Array.from(
          new Set<string>([
            ...(Array.isArray(data.desbloqueados) ? data.desbloqueados : []),
            ...(Array.isArray(data.comprasIds) ? data.comprasIds : [])
          ])
        );
        data.desbloqueados = listaDesbloqueados;
        data.comprasIds = listaDesbloqueados;

        this.puntos$.next(data.puntos);
        this.racha$.next(data.racha);
        localStorage.setItem('usuario_apilando', JSON.stringify(data));
        localStorage.setItem('apilando_puntos', String(data.puntos));
        callback(data);
      }
    });
  }

  async actualizarDatosUsuario(cambios: Partial<DatosUsuarioFirebase>): Promise<void> {
    const localRaw = localStorage.getItem('usuario_apilando');
    const actual = localRaw ? JSON.parse(localRaw) : {};

    if (cambios.racha !== undefined && cambios.rachaDias === undefined) {
      cambios.rachaDias = cambios.racha;
    } else if (cambios.rachaDias !== undefined && cambios.racha === undefined) {
      cambios.racha = cambios.rachaDias;
    }

    // Fusión acumulativa de compras/clóset para que nunca se borren los anteriores
    if (cambios.desbloqueados || cambios.comprasIds) {
      const acumulados = Array.from(
        new Set<string>([
          ...(Array.isArray(actual.desbloqueados) ? actual.desbloqueados : []),
          ...(Array.isArray(actual.comprasIds) ? actual.comprasIds : []),
          ...(Array.isArray(cambios.desbloqueados) ? cambios.desbloqueados : []),
          ...(Array.isArray(cambios.comprasIds) ? cambios.comprasIds : [])
        ])
      );
      cambios.desbloqueados = acumulados;
      cambios.comprasIds = acumulados;
    }

    const actualizado = { ...actual, ...cambios };
    localStorage.setItem('usuario_apilando', JSON.stringify(actualizado));

    if (cambios.puntos !== undefined) {
      const pts = Number(cambios.puntos);
      localStorage.setItem('apilando_puntos', String(pts));
      this.puntos$.next(pts);
    }

    if (cambios.racha !== undefined) {
      this.racha$.next(Number(cambios.racha));
    }

    const uid = await this.esperarUidAuth();
    const email = (actualizado.email || actualizado.correo || this.obtenerEmailLocal() || '')
      .trim()
      .toLowerCase();

    try {
      if (uid) {
        await this.conTimeout(
          setDoc(doc(this.obtenerDb(), `usuarios/${uid}`), { ...actualizado, uid }, { merge: true }),
          4500
        );
      }
      if (email) {
        setDoc(
          doc(this.obtenerDb(), `usuarios/${email}`),
          { ...actualizado, uid: uid || actualizado.uid },
          { merge: true }
        ).catch(() => {});
      }
    } catch (error) {
      console.error('Error guardando en Firebase:', error);
    }
  }

  async verificarYDescontarRacha(datos: DatosUsuarioFirebase): Promise<{
    racha: number;
    protectores: number;
    mensaje: string;
  }> {
    const hoyISO = this.obtenerFechaHoyISO();
    let rachaActual = Number(datos.racha ?? datos.rachaDias ?? 0);
    let protectores = Number(datos.protectoresRacha ?? 0);
    const ultimaAct = datos.ultimaFechaActividad || '';
    let mensaje = '';

    if (ultimaAct && rachaActual > 0) {
      const hoyDate = new Date(`${hoyISO}T00:00:00`);
      const ultimaDate = new Date(`${ultimaAct}T00:00:00`);
      const diffDias = Math.floor((hoyDate.getTime() - ultimaDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDias >= 2) {
        const diasFaltados = diffDias - 1;
        const ayerISO = this.obtenerFechaAyerISO();

        if (protectores >= diasFaltados) {
          protectores -= diasFaltados;
          mensaje = `¡Tu Protector de Racha salvó tus ${rachaActual} día(s)! Te quedan ${protectores} escudo(s).`;
        } else {
          const diasSinCubrir = diasFaltados - protectores;
          protectores = 0;
          rachaActual = Math.max(0, rachaActual - diasSinCubrir);
          mensaje = `Faltaste ${diasFaltados} día(s) sin usar la app y tu racha bajó a ${rachaActual} día(s). ¡Usa la app hoy para recuperarla!`;
        }

        await this.actualizarDatosUsuario({
          racha: rachaActual,
          rachaDias: rachaActual,
          protectoresRacha: protectores,
          ultimaFechaActividad: rachaActual > 0 ? ayerISO : hoyISO,
          ultimaFechaConexion: hoyISO
        });

        return { racha: rachaActual, protectores, mensaje };
      }
    }

    if (datos.ultimaFechaConexion !== hoyISO) {
      await this.actualizarDatosUsuario({ ultimaFechaConexion: hoyISO });
    }

    return { racha: rachaActual, protectores, mensaje };
  }

  async registrarActividadCompletada(
    puntosGanados: number = 0,
    extraCambios: Partial<DatosUsuarioFirebase> = {},
    materiaCompletada?: string
  ): Promise<DatosUsuarioFirebase | null> {
    const datos = (await this.obtenerDatosUsuario()) || ({
      nombre: 'Estudiante',
      edad: 7,
      puntos: Number(localStorage.getItem('apilando_puntos') || 0),
      racha: 1,
      ultimaFechaConexion: this.obtenerFechaHoyISO(),
      protectoresRacha: 0,
      actividadesCompletadasCount: 0,
      avatarSeleccionado: 'avatar 1.png',
      accesorioEquipado: '',
      mascotaEquipada: '',
      desbloqueados: ['avatar 1.png'],
      tiempoRestanteSegundos: 1800,
      fechaTiempoRestante: this.obtenerFechaHoyISO()
    } as DatosUsuarioFirebase);

    const hoyISO = this.obtenerFechaHoyISO();
    const basePuntos =
      extraCambios.puntos !== undefined
        ? Number(extraCambios.puntos)
        : Number(datos.puntos ?? localStorage.getItem('apilando_puntos') ?? 0);
    const puntosNuevos = basePuntos + Math.max(0, Number(puntosGanados));
    const actividadesNuevas = (datos.actividadesCompletadasCount ?? 0) + 1;

    let rachaNueva = Number(datos.racha ?? datos.rachaDias ?? 0);
    let protectoresNuevos = Number(datos.protectoresRacha ?? 0);

    if (datos.ultimaFechaActividad !== hoyISO) {
      rachaNueva += 1;
    }
    if (actividadesNuevas % 5 === 0) {
      protectoresNuevos += 1;
    }

    let tareasLista = Array.isArray(datos.tareasDiaLista) ? [...datos.tareasDiaLista] : [];
    let tareasComplIds = Array.isArray(datos.tareasCompletadasIds) ? [...datos.tareasCompletadasIds] : [];
    let bonoTarea = 0;

    if (materiaCompletada && tareasLista.length > 0) {
      const tareaPendiente = tareasLista.find(
        (t: any) =>
          !t.completada &&
          (t.materia || '').toLowerCase().includes(materiaCompletada.toLowerCase())
      );

      if (tareaPendiente) {
        tareaPendiente.completada = true;
        if (!tareasComplIds.includes(tareaPendiente.id)) {
          tareasComplIds.push(tareaPendiente.id);
          bonoTarea = 10;
        }
      }
    }

    const totalFinal = puntosNuevos + bonoTarea;
    this.puntos$.next(totalFinal);
    localStorage.setItem('apilando_puntos', String(totalFinal));

    const cambios: Partial<DatosUsuarioFirebase> = {
      ...extraCambios,
      puntos: totalFinal,
      racha: rachaNueva,
      rachaDias: rachaNueva,
      ultimaFechaActividad: hoyISO,
      ultimaFechaConexion: hoyISO,
      actividadesCompletadasCount: actividadesNuevas,
      protectoresRacha: protectoresNuevos,
      ...(tareasLista.length > 0
        ? { tareasDiaLista: tareasLista, tareasCompletadasIds: tareasComplIds }
        : {})
    };

    await this.actualizarDatosUsuario(cambios);
    return { ...datos, ...cambios };
  }

  async cerrarSesion(): Promise<void> {
    try {
      await signOut(auth);
    } catch {}
    this.puntos$.next(0);
    this.racha$.next(0);
    localStorage.removeItem('usuario_apilando');
    localStorage.removeItem('perfil_usuario');
    localStorage.removeItem('apilando_puntos');
  }

  obtenerFechaHoyISO(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  obtenerFechaAyerISO(): string {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  async sumarPuntos(cantidad: number): Promise<number> {
    const actual = Number(this.puntosSubject.value || localStorage.getItem('apilando_puntos') || 0);
    const nuevoTotal = Math.max(0, actual + Number(cantidad || 0));
    this.puntosSubject.next(nuevoTotal);
    localStorage.setItem('apilando_puntos', String(nuevoTotal));
    await this.actualizarDatosUsuario({ puntos: nuevoTotal });
    return nuevoTotal;
  }
}
