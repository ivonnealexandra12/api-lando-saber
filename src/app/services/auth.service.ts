
import { Injectable, inject } from '@angular/core';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  User
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { FirebaseService } from './firebase.service';

export interface PerfilUsuario {
  uid?: string;
  nombre: string;
  edad: number;
  email: string;
  correo?: string;
  avatar: string;
  avatarSeleccionado?: string;
  racha?: number;
  rachaDias: number;
  ultimoAcceso: string;
  ultimaFechaConexion?: string;
  puntos: number;
  comprasIds: string[];
  desbloqueados?: string[];
  articulosColocados: any[];
  temaPastel?: 'rosa' | 'cielo' | 'menta' | 'lavanda';
  minutosLimitePantalla?: number;
  metaFamiliarSemana?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private firebaseService = inject(FirebaseService);
  private readonly STORAGE_KEY = 'user_perfil_cache';

  constructor() {
    setPersistence(auth, browserLocalPersistence).catch((err) =>
      console.warn('No se pudo configurar persistencia local:', err)
    );
  }

  setCachePerfil(perfil: PerfilUsuario): void {
    const completo = {
      ...perfil,
      correo: perfil.email,
      avatarSeleccionado: perfil.avatarSeleccionado || perfil.avatar,
      racha: perfil.racha ?? perfil.rachaDias ?? 0,
      rachaDias: perfil.rachaDias ?? perfil.racha ?? 0,
      desbloqueados: perfil.desbloqueados || perfil.comprasIds || ['avatar 1.png'],
      comprasIds: perfil.comprasIds || perfil.desbloqueados || ['avatar 1.png']
    };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(completo));
    localStorage.setItem('usuario_apilando', JSON.stringify(completo));
    localStorage.setItem('perfil_usuario', JSON.stringify(completo));
    localStorage.setItem('apilando_puntos', String(completo.puntos ?? 0));
  }

  getCachePerfil(): PerfilUsuario | null {
    const data =
      localStorage.getItem('usuario_apilando') ||
      localStorage.getItem(this.STORAGE_KEY) ||
      localStorage.getItem('perfil_usuario');
    return data ? JSON.parse(data) : null;
  }

  async registrarUsuario(datos: {
    nombre: string;
    edad: number;
    email: string;
    password: string;
    avatar: string;
  }): Promise<User> {
    await setPersistence(auth, browserLocalPersistence);
    const emailLimpio = datos.email.trim().toLowerCase();
    const credencial = await createUserWithEmailAndPassword(auth, emailLimpio, datos.password);
    const user = credencial.user;
    const hoy = this.firebaseService.obtenerFechaHoyISO();

    const perfil: PerfilUsuario = {
      uid: user.uid,
      nombre: datos.nombre.trim() || 'Aventurero',
      edad: datos.edad || 8,
      email: emailLimpio,
      correo: emailLimpio,
      avatar: datos.avatar || 'avatar 1.png',
      avatarSeleccionado: datos.avatar || 'avatar 1.png',
      racha: 0,
      rachaDias: 0,
      ultimoAcceso: hoy,
      ultimaFechaConexion: hoy,
      puntos: 0,
      comprasIds: ['avatar 1.png'],
      desbloqueados: ['avatar 1.png'],
      articulosColocados: [],
      temaPastel: 'menta',
      minutosLimitePantalla: 30,
      metaFamiliarSemana: 'Completar 1 examen diario antes de jugar.'
    };

    this.setCachePerfil(perfil);
    await setDoc(doc(db, 'usuarios', emailLimpio), perfil, { merge: true });
    await setDoc(doc(db, 'usuarios', user.uid), perfil, { merge: true });
    return user;
  }

  async iniciarSesion(email: string, password: string): Promise<User> {
    await setPersistence(auth, browserLocalPersistence);
    const emailLimpio = email.trim().toLowerCase();
    const credencial = await signInWithEmailAndPassword(auth, emailLimpio, password);
    await this.obtenerPerfilUsuario(credencial.user.uid, emailLimpio);
    return credencial.user;
  }

  async obtenerPerfilUsuario(uid: string, emailParam?: string): Promise<PerfilUsuario | null> {
    const emailDoc = (emailParam || auth.currentUser?.email || this.getCachePerfil()?.email || '')
      .trim()
      .toLowerCase();
    const hoy = this.firebaseService.obtenerFechaHoyISO();

    try {
      let data: any = null;
      if (uid) {
        const snapUid = await getDoc(doc(db, 'usuarios', uid));
        if (snapUid.exists()) data = snapUid.data();
      }
      if (!data && emailDoc) {
        const snapEmail = await getDoc(doc(db, 'usuarios', emailDoc));
        if (snapEmail.exists()) data = snapEmail.data();
      }

      if (data) {
        const compras = Array.from(
          new Set<string>([
            ...(Array.isArray(data.desbloqueados) ? data.desbloqueados : []),
            ...(Array.isArray(data.comprasIds) ? data.comprasIds : [])
          ])
        );
        const rachaVal = Number(data.racha ?? data.rachaDias ?? 0);

        const perfil: PerfilUsuario = {
          uid,
          nombre: data.nombre || 'Aventurero',
          edad: data.edad || 8,
          email: data.email || data.correo || emailDoc,
          correo: data.correo || data.email || emailDoc,
          avatar: data.avatarSeleccionado || data.avatar || 'avatar 1.png',
          avatarSeleccionado: data.avatarSeleccionado || data.avatar || 'avatar 1.png',
          racha: rachaVal,
          rachaDias: rachaVal,
          ultimoAcceso: hoy,
          ultimaFechaConexion: hoy,
          puntos: Number(data.puntos ?? 0),
          comprasIds: compras,
          desbloqueados: compras,
          articulosColocados: data.articulosColocados || [],
          temaPastel: data.temaPastel || 'menta',
          minutosLimitePantalla: data.minutosLimitePantalla || 30,
          metaFamiliarSemana: data.metaFamiliarSemana || 'Completar 1 examen diario antes de jugar.'
        };

        this.setCachePerfil(perfil);
        await this.actualizarCamposUsuario(uid, {
          ultimoAcceso: hoy,
          ultimaFechaConexion: hoy
        });
        return perfil;
      }
    } catch (e) {
      console.warn('Error leyendo Firestore, usando respaldo local:', e);
    }

    return this.getCachePerfil();
  }

  async actualizarCamposUsuario(uid: string, campos: Partial<PerfilUsuario>): Promise<void> {
    const cache = this.getCachePerfil();
    const actualizado = { ...(cache || {}), ...campos } as PerfilUsuario;
    this.setCachePerfil(actualizado);
    await this.firebaseService.actualizarDatosUsuario(actualizado as any);

    if (uid) {
      try {
        await setDoc(doc(db, 'usuarios', uid), actualizado, { merge: true });
      } catch {}
    }
  }

  async cerrarSesion(): Promise<void> {
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem('usuario_apilando');
    localStorage.removeItem('perfil_usuario');
    localStorage.removeItem('apilando_puntos');
    await this.firebaseService.cerrarSesion();
    await signOut(auth);
  }

  escucharEstadoAutenticacion(callback: (user: User | null) => void) {
    return onAuthStateChanged(auth, callback);
  }
}