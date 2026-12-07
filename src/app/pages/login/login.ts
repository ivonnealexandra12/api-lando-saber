import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { signInWithEmailAndPassword, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { auth } from '../../firebase';
import { AuthService } from '../../services/auth.service';
import { FirebaseService } from '../../services/firebase.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class Login {
  private firebaseService = inject(FirebaseService);

  email = '';
  password = '';
  errorMsg = '';
  cargando = false;

  constructor(private authService: AuthService, private router: Router) {}

  async iniciarSesion() {
    if (this.cargando) return;

    const correoLimpio = this.email.trim().toLowerCase();
    if (!correoLimpio || !this.password) {
      this.errorMsg = 'Por favor completa tu correo y contraseña.';
      return;
    }

    this.cargando = true;
    this.errorMsg = '';

    try {
      await setPersistence(auth, browserLocalPersistence);
      const cred = await signInWithEmailAndPassword(auth, correoLimpio, this.password);
      const uidFinal = cred.user.uid;

      // Guarda sesión mínima inmediata para que ningún Guard bloquee el acceso
      localStorage.setItem(
        'usuario_apilando',
        JSON.stringify({ uid: uidFinal, email: correoLimpio, correo: correoLimpio })
      );

      // Descarga datos del usuario desde Firestore (con protección anti-bloqueo)
      let datosNube = await this.firebaseService.obtenerDatosUsuario();

      if (!datosNube && uidFinal) {
        const nombreFallback = correoLimpio.split('@')[0] || 'Estudiante';
        datosNube = await this.firebaseService.inicializarUsuarioNuevo(
          uidFinal,
          nombreFallback,
          7,
          correoLimpio
        );
      }

      if (datosNube && typeof (this.authService as any).setCachePerfil === 'function') {
        (this.authService as any).setCachePerfil({
          nombre: datosNube.nombre,
          edad: datosNube.edad,
          email: correoLimpio,
          correo: correoLimpio,
          avatar: datosNube.avatarSeleccionado || 'avatar 1.png',
          rachaDias: datosNube.racha ?? datosNube.rachaDias ?? 1,
          ultimoAcceso: new Date().toISOString().split('T')[0],
          puntos: datosNube.puntos ?? 0,
          comprasIds: datosNube.comprasIds ?? datosNube.desbloqueados ?? [],
          articulosColocados: datosNube.articulosColocados ?? []
        });
      }

      localStorage.setItem(
        'perfil_usuario',
        JSON.stringify({
          nombre: datosNube?.nombre || correoLimpio.split('@')[0],
          edad: datosNube?.edad || 7,
          correo: correoLimpio
        })
      );

      await this.router.navigate(['/panel']);
    } catch (err: any) {
      if (err?.code === 'auth/too-many-requests') {
        this.errorMsg = 'Demasiados intentos fallidos. Espera un momento e inténtalo de nuevo.';
      } else if (err?.code === 'auth/invalid-email') {
        this.errorMsg = 'El formato del correo electrónico no es válido.';
      } else if (
        err?.code === 'auth/invalid-credential' ||
        err?.code === 'auth/wrong-password' ||
        err?.code === 'auth/user-not-found'
      ) {
        this.errorMsg = 'Correo o contraseña incorrectos.';
      } else if (err?.code === 'auth/network-request-failed') {
        this.errorMsg = 'Sin conexión a internet. Verifica tu red e inténtalo de nuevo.';
      } else {
        this.errorMsg = 'No se pudo iniciar sesión. Verifica tus datos e inténtalo de nuevo.';
      }
    } finally {
      this.cargando = false;
    }
  }

  fallbackLogo(event: Event) {
    const img = event.target as HTMLImageElement;
    img.src = 'https://api.iconify.design/twemoji:bear.svg';
  }
}
