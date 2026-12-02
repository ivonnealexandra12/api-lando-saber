import { Injectable } from '@angular/core';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { getAuth, onAuthStateChanged, signOut } from 'firebase/auth';

export interface DatosUsuarioFirebase {
  uid?: string;
  email?: string;
  nombre: string;
  edad: number;
  puntos: number;
  racha: number;
  rachaDias?: number;
  ultimaFechaConexion: string;
  ultimaFechaActividad?: string;
  protectoresRacha: number;
  actividadesCompletadasCount: number;
  avatarSeleccionado: string;
  accesorioEquipado: string;
  mascotaEquipada: string;
  articulosColocados?: any[];
  desbloqueados: string[];
  tiempoRestanteSegundos: number;
  fechaTiempoRestante: string;
  minutosLimitePantalla?: number;
  metaFamiliarSemana?: string;
  temaPastel?: string;
  tareasPersonalizadas?: any[];
  tareasCompletadasIds?: string[];
  resultadosEvaluador?: Record<string, any>;
  progresoPadres?: any;
  ortografiaCompletados?: string[];
  matematicasCompletados?: string[];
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
  private obtenerDb() {
    return getFirestore();
  }

  private esperarUidAuth(): Promise<string | null> {
    return new Promise((resolve) => {
      try {
        const auth = getAuth();
        if (auth.currentUser?.uid) {
          resolve(auth.currentUser.uid);
          return;
        }
        const unsubscribe = onAuthStateChanged(auth, (user) => {
          unsubscribe();
          if (user?.uid) {
            resolve(user.uid);
          } else {
            resolve(this.obtenerUidLocal());
          }
        });
      } catch {
        resolve(this.obtenerUidLocal());
      }
    });
  }

  private obtenerUidLocal(): string | null {
    try {
      const auth = getAuth();
      if (auth.currentUser?.uid) return auth.currentUser.uid;
    } catch {}

    const uRaw = localStorage.getItem('usuario_apilando');
    if (uRaw) {
      try {
        const u = JSON.parse(uRaw);
        return u.uid || u.id || null;
      } catch {
        return null;
      }
    }
    return null;
  }

  async inicializarUsuarioNuevo(
    uid: string,
    nombre: string,
    edad: number,
    email?: string,
    privacidadAceptada: boolean = true
  ): Promise<DatosUsuarioFirebase> {
    const hoy = this.obtenerFechaHoyISO();
    const perfilInicial: DatosUsuarioFirebase = {
      uid,
      email: email || '',
      nombre: nombre || 'Estudiante',
      edad: edad || 7,
      puntos: 0,
      racha: 0,
      rachaDias: 0,
      ultimaFechaConexion: hoy,
      ultimaFechaActividad: '',
      protectoresRacha: 0,
      actividadesCompletadasCount: 0,
      avatarSeleccionado: 'avatar 1.png',
      accesorioEquipado: '',
      mascotaEquipada: '',
      articulosColocados: [],
      desbloqueados: ['avatar 1.png'],
      tiempoRestanteSegundos: 45 * 60,
      fechaTiempoRestante: hoy,
      minutosLimitePantalla: 45,
      temaPastel: 'menta',
      privacidadAceptada,
      fechaAceptacionPrivacidad: new Date().toISOString()
    };

    const ref = doc(this.obtenerDb(), `usuarios/${uid}`);
    await setDoc(ref, perfilInicial, { merge: true });
    localStorage.setItem('usuario_apilando', JSON.stringify(perfilInicial));
    localStorage.setItem('apilando_puntos', '0');
    return perfilInicial;
  }

  async obtenerDatosUsuario(): Promise<DatosUsuarioFirebase | null> {
    const uid = await this.esperarUidAuth();
    if (!uid) {
      const local = localStorage.getItem('usuario_apilando');
      return local ? JSON.parse(local) : null;
    }

    try {
      const ref = doc(this.obtenerDb(), `usuarios/${uid}`);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data() as DatosUsuarioFirebase;
        data.uid = uid;
        data.racha = data.racha ?? data.rachaDias ?? 0;
        data.rachaDias = data.racha;
        localStorage.setItem('usuario_apilando', JSON.stringify(data));
        localStorage.setItem('apilando_puntos', String(data.puntos ?? 0));
        return data;
      }
    } catch (error) {
      console.error('Error leyendo Firebase:', error);
    }

    const local = localStorage.getItem('usuario_apilando');
    return local ? JSON.parse(local) : null;
  }

  async actualizarDatosUsuario(cambios: Partial<DatosUsuarioFirebase>): Promise<void> {
    const localRaw = localStorage.getItem('usuario_apilando');
    const actual = localRaw ? JSON.parse(localRaw) : {};

    if (cambios.racha !== undefined && cambios.rachaDias === undefined) {
      cambios.rachaDias = cambios.racha;
    } else if (cambios.rachaDias !== undefined && cambios.racha === undefined) {
      cambios.racha = cambios.rachaDias;
    }

    const actualizado = { ...actual, ...cambios };
    localStorage.setItem('usuario_apilando', JSON.stringify(actualizado));

    if (cambios.puntos !== undefined) {
      localStorage.setItem('apilando_puntos', String(cambios.puntos));
    }

    const uid = await this.esperarUidAuth();
    if (!uid) return;

    try {
      const ref = doc(this.obtenerDb(), `usuarios/${uid}`);
      await setDoc(ref, { ...actualizado, uid }, { merge: true });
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
    let rachaActual = datos.racha ?? datos.rachaDias ?? 0;
    let protectores = datos.protectoresRacha ?? 0;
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
          mensaje = `⚠️ Faltaste ${diasFaltados} día(s) sin actividades y tu racha bajó a ${rachaActual} día(s). ¡Completa una actividad hoy para recuperarla!`;
        }

        // Actualiza ultimaFechaActividad a ayer para que no vuelva a descontar si recarga hoy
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
    extraCambios: Partial<DatosUsuarioFirebase> = {}
  ): Promise<DatosUsuarioFirebase | null> {
    const datos = await this.obtenerDatosUsuario();
    if (!datos) return null;

    const hoyISO = this.obtenerFechaHoyISO();
    const puntosNuevos = (datos.puntos ?? 0) + Math.max(0, puntosGanados);
    const actividadesNuevas = (datos.actividadesCompletadasCount ?? 0) + 1;
    let rachaNueva = datos.racha ?? datos.rachaDias ?? 0;
    let protectoresNuevos = datos.protectoresRacha ?? 0;

    if (datos.ultimaFechaActividad !== hoyISO) {
      rachaNueva += 1;
    }

    if (actividadesNuevas % 5 === 0) {
      protectoresNuevos += 1;
    }

    const cambios: Partial<DatosUsuarioFirebase> = {
      ...extraCambios,
      puntos: puntosNuevos,
      racha: rachaNueva,
      rachaDias: rachaNueva,
      ultimaFechaActividad: hoyISO,
      ultimaFechaConexion: hoyISO,
      actividadesCompletadasCount: actividadesNuevas,
      protectoresRacha: protectoresNuevos
    };

    await this.actualizarDatosUsuario(cambios);
    return { ...datos, ...cambios };
  }

  async cerrarSesion(): Promise<void> {
    try {
      const auth = getAuth();
      await signOut(auth);
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
    localStorage.removeItem('usuario_apilando');
    localStorage.removeItem('perfil_usuario');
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