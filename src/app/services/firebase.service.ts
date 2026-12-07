import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { doc, getDoc, setDoc, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, db } from '../firebase';

export type TemaPastel = 'rosa' | 'cielo' | 'menta' | 'lavanda';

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
  temaPastel?: TemaPastel;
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
  racha$ = new BehaviorSubject<number>(Number(localStorage.getItem('apilando_racha') || 0));
  temaPastel$ = new BehaviorSubject<TemaPastel>(this.obtenerTemaActual());

  constructor() {
    const local = localStorage.getItem('usuario_apilando');
    if (local) {
      try {
        const u = JSON.parse(local);
        if (typeof u.puntos === 'number') this.puntos$.next(u.puntos);
        if (typeof u.racha === 'number') this.racha$.next(u.racha);
        if (u.temaPastel) this.temaPastel$.next(u.temaPastel);
      } catch {}
    }
  }

  obtenerTemaActual(): TemaPastel {
    const directo = localStorage.getItem('apilando_tema_pastel') as TemaPastel | null;
    if (directo && ['rosa', 'cielo', 'menta', 'lavanda'].includes(directo)) {
      return directo;
    }
    const local = localStorage.getItem('usuario_apilando');
    if (local) {
      try {
        const u = JSON.parse(local);
        if (u.temaPastel && ['rosa', 'cielo', 'menta', 'lavanda'].includes(u.temaPastel)) {
          return u.temaPastel;
        }
      } catch {}
    }
    return 'menta';
  }

  private obtenerDb() {
    return db;
  }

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
            try {
              unsubscribe();
            } catch {}
            resolve(this.obtenerUidLocal());
          }
        }, 2000);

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

  private limpiarObjetoParaFirestore<T extends Record<string, any>>(obj: T): T {
    const limpio: Record<string, any> = {};
    for (const [clave, valor] of Object.entries(obj)) {
      if (valor !== undefined) {
        limpio[clave] = valor;
      }
    }
    return limpio as T;
  }

  private fusionarArraysUnicos<T>(a?: T[], b?: T[]): T[] {
    return Array.from(
      new Set<T>([
        ...(Array.isArray(a) ? a : []),
        ...(Array.isArray(b) ? b : [])
      ])
    );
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
      lecturasCompletadas: [],
      cuentosCompletados: [],
      ortografiaCompletados: [],
      matematicasCompletados: [],
      tablasDominadas: [],
      ambienteCompletados: [],
      manualidadesCompletadas: [],
      resultadosEvaluador: {},
      progresoPadres: {
        actualizadoEl: new Date().toISOString(),
        porModulo: {
          matematicas: { nombre: 'Matemáticas', testsCompletados: 0, totalTests: 15, porcentaje: 0 },
          lectura: { nombre: 'Comprensión Lectora', testsCompletados: 0, totalTests: 40, porcentaje: 0 },
          ambiente: { nombre: 'Ciencias y Ambiente', testsCompletados: 0, totalTests: 10, porcentaje: 0 },
          ortografia: { nombre: 'Ortografía y Gramática', testsCompletados: 0, totalTests: 15, porcentaje: 0 }
        }
      },
      privacidadAceptada,
      fechaAceptacionPrivacidad: new Date().toISOString()
    };

    this.puntos$.next(50);
    this.racha$.next(1);
    this.temaPastel$.next('menta');
    localStorage.setItem('usuario_apilando', JSON.stringify(perfilInicial));
    localStorage.setItem('apilando_puntos', '50');
    localStorage.setItem('apilando_racha', '1');
    localStorage.setItem('apilando_tema_pastel', 'menta');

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

  async obtenerDatosUsuario(uidDirecto?: string, emailDirecto?: string): Promise<DatosUsuarioFirebase | null> {
    const uid = uidDirecto || (await this.esperarUidAuth());
    const email = (emailDirecto || this.obtenerEmailLocal() || '').trim().toLowerCase();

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
        data.email = email || data.email || data.correo || '';
        data.correo = data.email;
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

        if (data.temaPastel && ['rosa', 'cielo', 'menta', 'lavanda'].includes(data.temaPastel)) {
          localStorage.setItem('apilando_tema_pastel', data.temaPastel);
          this.temaPastel$.next(data.temaPastel);
        }

        this.puntos$.next(data.puntos);
        this.racha$.next(data.racha);
        localStorage.setItem('usuario_apilando', JSON.stringify(data));
        localStorage.setItem('apilando_puntos', String(data.puntos));
        localStorage.setItem('apilando_racha', String(data.racha));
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
        this.racha$.next(Number(parsed.racha ?? parsed.rachaDias ?? 0));
        if (parsed.temaPastel) this.temaPastel$.next(parsed.temaPastel);
        return parsed;
      } catch {}
    }
    return null;
  }

  escucharDatosUsuario(
    callback: (datos: DatosUsuarioFirebase) => void,
    uidForzado?: string
  ): Unsubscribe | null {
    const uid = uidForzado || this.obtenerUidLocal();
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
        ).map((item) => String(item).replace(/^\//, ''));

        data.desbloqueados = listaDesbloqueados;
        data.comprasIds = listaDesbloqueados;

        if (data.temaPastel && ['rosa', 'cielo', 'menta', 'lavanda'].includes(data.temaPastel)) {
          localStorage.setItem('apilando_tema_pastel', data.temaPastel);
          this.temaPastel$.next(data.temaPastel);
        }

        this.puntos$.next(data.puntos);
        this.racha$.next(data.racha);
        localStorage.setItem('usuario_apilando', JSON.stringify(data));
        localStorage.setItem('apilando_puntos', String(data.puntos));
        localStorage.setItem('apilando_racha', String(data.racha));
        callback(data);
      }
    });
  }

  async actualizarDatosUsuario(cambios: Partial<DatosUsuarioFirebase>): Promise<void> {
    const localRaw = localStorage.getItem('usuario_apilando');
    let actual: Partial<DatosUsuarioFirebase> = localRaw ? JSON.parse(localRaw) : {};

    const uid = actual.uid || (await this.esperarUidAuth()) || undefined;
    const email = (
      cambios.email ||
      cambios.correo ||
      actual.email ||
      actual.correo ||
      this.obtenerEmailLocal() ||
      ''
    )
      .trim()
      .toLowerCase();

    if ((!actual.nombre || !actual.uid) && (uid || email)) {
      try {
        const refPath = uid ? `usuarios/${uid}` : `usuarios/${email}`;
        const snap = await this.conTimeout(getDoc(doc(this.obtenerDb(), refPath)), 3000);
        if (snap.exists()) {
          actual = { ...(snap.data() as DatosUsuarioFirebase), ...actual };
        }
      } catch {}
    }

    const copiaCambios: Partial<DatosUsuarioFirebase> = { ...cambios };

    if (copiaCambios.racha !== undefined && copiaCambios.rachaDias === undefined) {
      copiaCambios.rachaDias = copiaCambios.racha;
    } else if (copiaCambios.rachaDias !== undefined && copiaCambios.racha === undefined) {
      copiaCambios.racha = copiaCambios.rachaDias;
    }

    if (copiaCambios.desbloqueados || copiaCambios.comprasIds) {
      const acumulados = this.fusionarArraysUnicos<string>(
        this.fusionarArraysUnicos(actual.desbloqueados, actual.comprasIds),
        this.fusionarArraysUnicos(copiaCambios.desbloqueados, copiaCambios.comprasIds)
      ).map((item) => String(item).replace(/^\//, ''));
      copiaCambios.desbloqueados = acumulados;
      copiaCambios.comprasIds = acumulados;
    }

    if (copiaCambios.lecturasCompletadas) {
      copiaCambios.lecturasCompletadas = this.fusionarArraysUnicos(
        actual.lecturasCompletadas,
        copiaCambios.lecturasCompletadas
      );
    }
    if (copiaCambios.ortografiaCompletados) {
      copiaCambios.ortografiaCompletados = this.fusionarArraysUnicos(
        actual.ortografiaCompletados,
        copiaCambios.ortografiaCompletados
      );
    }
    if (copiaCambios.matematicasCompletados) {
      copiaCambios.matematicasCompletados = this.fusionarArraysUnicos(
        actual.matematicasCompletados,
        copiaCambios.matematicasCompletados
      );
    }
    if (copiaCambios.ambienteCompletados) {
      copiaCambios.ambienteCompletados = this.fusionarArraysUnicos(
        actual.ambienteCompletados,
        copiaCambios.ambienteCompletados
      );
    }
    if (copiaCambios.tablasDominadas) {
      copiaCambios.tablasDominadas = this.fusionarArraysUnicos(
        actual.tablasDominadas,
        copiaCambios.tablasDominadas
      );
    }
    if (copiaCambios.resultadosEvaluador) {
      copiaCambios.resultadosEvaluador = {
        ...(actual.resultadosEvaluador || {}),
        ...copiaCambios.resultadosEvaluador
      };
    }
    if (copiaCambios.progresoPadres) {
      copiaCambios.progresoPadres = {
        ...(actual.progresoPadres || {}),
        ...copiaCambios.progresoPadres,
        porModulo: {
          ...(actual.progresoPadres?.porModulo || {}),
          ...(copiaCambios.progresoPadres?.porModulo || {})
        }
      };
    }

    const actualizado = this.limpiarObjetoParaFirestore({
      ...actual,
      ...copiaCambios,
      ...(uid ? { uid } : {}),
      ...(email ? { email, correo: email } : {})
    });

    localStorage.setItem('usuario_apilando', JSON.stringify(actualizado));

    if (copiaCambios.puntos !== undefined) {
      const pts = Number(copiaCambios.puntos);
      localStorage.setItem('apilando_puntos', String(pts));
      this.puntos$.next(pts);
    }
    if (copiaCambios.racha !== undefined) {
      const r = Number(copiaCambios.racha);
      localStorage.setItem('apilando_racha', String(r));
      this.racha$.next(r);
    }
    if (copiaCambios.temaPastel) {
      localStorage.setItem('apilando_tema_pastel', copiaCambios.temaPastel);
      this.temaPastel$.next(copiaCambios.temaPastel);
    }

    try {
      if (uid) {
        await this.conTimeout(
          setDoc(doc(this.obtenerDb(), `usuarios/${uid}`), actualizado, { merge: true }),
          4500
        );
      }
      if (email) {
        setDoc(doc(this.obtenerDb(), `usuarios/${email}`), actualizado, { merge: true }).catch(() => {});
      }
    } catch (error) {
      console.error('Error guardando en Firebase:', error);
    }
  }

  async sumarPuntos(cantidad: number): Promise<number> {
    const actual = Number(this.puntos$.value || localStorage.getItem('apilando_puntos') || 0);
    const nuevoTotal = Math.max(0, actual + Number(cantidad || 0));
    this.puntos$.next(nuevoTotal);
    localStorage.setItem('apilando_puntos', String(nuevoTotal));
    await this.actualizarDatosUsuario({ puntos: nuevoTotal });
    return nuevoTotal;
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
          mensaje = `🛡️ ¡Tu Protector de Racha salvó tus ${rachaActual} día(s)! Te quedan ${protectores} escudo(s).`;
        } else {
          const diasSinCubrir = diasFaltados - protectores;
          protectores = 0;
          rachaActual = Math.max(0, rachaActual - diasSinCubrir);
          mensaje = `⚠️ Faltaste ${diasFaltados} día(s) sin usar la app y tu racha bajó a ${rachaActual} día(s). ¡Usa la app hoy para recuperarla!`;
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
    const datos =
      (await this.obtenerDatosUsuario()) ||
      ({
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

    const tareasLista = Array.isArray(datos.tareasDiaLista) ? [...datos.tareasDiaLista] : [];
    const tareasComplIds = Array.isArray(datos.tareasCompletadasIds)
      ? [...datos.tareasCompletadasIds]
      : [];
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
    localStorage.removeItem('apilando_racha');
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
}
