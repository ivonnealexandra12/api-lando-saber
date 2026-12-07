import { Component, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { createUserWithEmailAndPassword, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { auth } from '../../firebase';
import { FirebaseService } from '../../services/firebase.service';
import { AuthService } from '../../services/auth.service';

export interface Avatar {
  id: number;
  nombre: string;
  url: string;
}

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './registro.html',
  styleUrl: './registro.css'
})
export class Registro {
  private router = inject(Router);
  private firebaseService = inject(FirebaseService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

  nombre = '';
  edad: number | null = 7;
  correo = '';
  contrasena = '';
  errorMensaje = '';
  exitoMensaje = '';
  cargando = false;
  mostrarAvisoPrivacidad = false;
  aceptaPrivacidad = false;

  avatares: Avatar[] = [
    { id: 1, nombre: 'Verdecito', url: 'avatar 1.png' },
    { id: 2, nombre: 'Naranjita', url: 'avatar 2.png' },
    { id: 3, nombre: 'Rosita', url: 'avatar 3.png' },
    { id: 4, nombre: 'Amarillito', url: 'avatar 4.png' },
    { id: 5, nombre: 'Moradito', url: 'avatar 5.png' },
    { id: 6, nombre: 'Verdecito 2', url: 'avatar 6.png' },
    { id: 7, nombre: 'Naranjita 2', url: 'avatar 7.png' },
    { id: 8, nombre: 'Rosita 2', url: 'avatar 8.png' },
    { id: 9, nombre: 'Amarillito 2', url: 'avatar 9.png' },
    { id: 10, nombre: 'Moradito 2', url: 'avatar 10.png' },
    { id: 11, nombre: 'Especial', url: 'avatar 11.png' }
  ];

  avatarSeleccionado: Avatar = this.avatares[0];

  seleccionarAvatar(avatar: Avatar): void {
    this.avatarSeleccionado = avatar;
  }

  irALogin(): void {
    this.router.navigate(['/login']);
  }

  async registrarUsuario(): Promise<void> {
    const nombreFinal = this.nombre.trim();
    const correoLimpio = this.correo.trim().toLowerCase();
    const edadFinal = Math.min(12, Math.max(6, Number(this.edad) || 7));

    if (!nombreFinal) {
      this.errorMensaje = 'Por favor escribe el nombre o alias del estudiante.';
      return;
    }

    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio);
    if (!emailValido) {
      this.errorMensaje = 'Por favor escribe un correo electrónico válido (ejemplo: tutor@correo.com).';
      return;
    }

    if (!this.contrasena || this.contrasena.length < 6) {
      this.errorMensaje = 'La contraseña debe tener al menos 6 caracteres para proteger la cuenta.';
      return;
    }

    if (!this.aceptaPrivacidad) {
      this.errorMensaje = 'Por favor marca la casilla de autorización del padre, madre o tutor para continuar.';
      return;
    }

    this.cargando = true;
    this.errorMensaje = '';
    this.exitoMensaje = '';

    try {
      await setPersistence(auth, browserLocalPersistence);
      const cred = await createUserWithEmailAndPassword(auth, correoLimpio, this.contrasena);

      const perfilCompleto = await this.firebaseService.inicializarUsuarioNuevo(
        cred.user.uid,
        nombreFinal,
        edadFinal,
        correoLimpio,
        true,
        this.avatarSeleccionado.url
      );

      this.authService.setCachePerfil({
        uid: cred.user.uid,
        nombre: nombreFinal,
        edad: edadFinal,
        email: correoLimpio,
        correo: correoLimpio,
        avatar: this.avatarSeleccionado.url,
        avatarSeleccionado: this.avatarSeleccionado.url,
        racha: 1,
        rachaDias: 1,
        ultimoAcceso: perfilCompleto.ultimoAcceso || this.firebaseService.obtenerFechaHoyISO(),
        puntos: 0,
        comprasIds: [this.avatarSeleccionado.url],
        desbloqueados: [this.avatarSeleccionado.url],
        articulosColocados: []
      });

      localStorage.setItem('avatar_usuario_id', this.avatarSeleccionado.id.toString());
      localStorage.setItem(
        'perfil_usuario',
        JSON.stringify({
          uid: cred.user.uid,
          nombre: nombreFinal,
          edad: edadFinal,
          correo: correoLimpio,
          avatar: this.avatarSeleccionado.url
        })
      );

      this.exitoMensaje = `🎉 ¡Cuenta creada con éxito! Bienvenido(a), ${nombreFinal}. Entrando a tu panel...`;
      this.cdr.detectChanges();

      setTimeout(() => {
        this.router.navigate(['/panel']);
      }, 1200);
    } catch (error: any) {
      if (error?.code === 'auth/email-already-in-use') {
        this.errorMensaje = '⚠️ Ese correo ya está registrado. Pulsa en "Inicia sesión aquí".';
      } else if (error?.code === 'auth/weak-password') {
        this.errorMensaje = 'La contraseña es muy débil. Usa al menos 6 caracteres.';
      } else if (error?.code === 'auth/invalid-email') {
        this.errorMensaje = 'El formato del correo electrónico no es válido.';
      } else {
        this.errorMensaje = 'No se pudo crear la cuenta. Revisa tu conexión e inténtalo de nuevo.';
      }
    } finally {
      this.cargando = false;
      this.cdr.detectChanges();
    }
  }
    }
