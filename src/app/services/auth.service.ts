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
  nombre: string;
  edad: number;
  email: string;
  correo?: string;
  avatar: string;
  rachaDias: number;
  ultimoAcceso: string;
  puntos: number;
  comprasIds: string[];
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
    // Asegura persistencia local apenas arranca el servicio
    setPersistence(auth, browserLocalPersistence).catch((err) =>
      console.warn('No se pudo configurar persistencia local:', err)
    );
  }

  setCachePerfil(perfil: PerfilUsuario): void {
    const completo = { ...perfil, correo: perfil.email };
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(completo));
    localStorage.setItem('usuario_apilando', JSON.stringify(completo));
    localStorage.setItem('perfil_usuario', JSON.stringify(completo));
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
    const hoy = new Date().toISOString().split('T')[0];

    const perfil: PerfilUsuario = {
      nombre: datos.nombre.trim() || 'Aventurero',
      edad: datos.edad || 8,
      email: emailLimpio,
      correo: emailLimpio,
      avatar: datos.avatar || 'avatar 1.png',
      rachaDias: 1,
      ultimoAcceso: hoy,
      puntos: 500,
      comprasIds: [],
      articulosColocados: [],
      temaPastel: 'rosa',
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
    const hoy = new Date().toISOString().split('T')[0];

    try {
      let data: any = null;
      if (emailDoc) {
        const snapEmail = await getDoc(doc(db, 'usuarios', emailDoc));
        if (snapEmail.exists()) data = snapEmail.data();
      }
      if (!data && uid) {
        const snapUid = await getDoc(doc(db, 'usuarios', uid));
        if (snapUid.exists()) data = snapUid.data();
      }

      if (data) {
        const perfil: PerfilUsuario = {
          nombre: data.nombre || 'Aventurero',
          edad: data.edad || 8,
          email: data.email || data.correo || emailDoc,
          correo: data.correo || data.email || emailDoc,
          avatar: data.avatar || 'avatar 1.png',
          rachaDias: data.rachaDias ?? 1,
          ultimoAcceso: data.ultimoAcceso || hoy,
          puntos: data.puntos ?? 500,
          comprasIds: data.comprasIds || [],
          articulosColocados: data.articulosColocados || [],
          temaPastel: data.temaPastel || 'rosa',
          minutosLimitePantalla: data.minutosLimitePantalla || 30,
          metaFamiliarSemana: data.metaFamiliarSemana || 'Completar 1 examen diario antes de jugar.'
        };

        const fechaGuardada = (perfil.ultimoAcceso || '').split('T')[0];
        if (fechaGuardada !== hoy) {
          const ayer = new Date(Date.now() - 86400000).toISOString().split('T')[0];
          perfil.rachaDias = fechaGuardada === ayer ? perfil.rachaDias + 1 : 1;
          perfil.ultimoAcceso = hoy;
          await this.actualizarCamposUsuario(uid, {
            rachaDias: perfil.rachaDias,
            ultimoAcceso: hoy
          });
        }

        this.setCachePerfil(perfil);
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
    await this.firebaseService.actualizarDatosUsuario(actualizado);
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
    await this.firebaseService.cerrarSesion();
    await signOut(auth);
  }

  escucharEstadoAutenticacion(callback: (user: User | null) => void) {
    return onAuthStateChanged(auth, callback);
  }
}