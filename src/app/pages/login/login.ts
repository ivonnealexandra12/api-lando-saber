import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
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
    const correoLimpio = this.email.trim().toLowerCase();
    if (!correoLimpio || !this.password) {
      this.errorMsg = 'Por favor completa tu correo y contraseña.';
      return;
    }

    this.cargando = true;
    this.errorMsg = '';

    try {
      let uid = '';

      if (typeof (this.authService as any).login === 'function') {
        const res = await (this.authService as any).login(correoLimpio, this.password);
        uid = res?.user?.uid || '';
      } else if (typeof (this.authService as any).iniciarSesion === 'function') {
        const res = await (this.authService as any).iniciarSesion(correoLimpio, this.password);
        uid = res?.user?.uid || '';
      } else if (typeof (this.authService as any).loginWithEmail === 'function') {
        const res = await (this.authService as any).loginWithEmail(correoLimpio, this.password);
        uid = res?.user?.uid || '';
      } else {
        const auth = getAuth();
        const cred = await signInWithEmailAndPassword(auth, correoLimpio, this.password);
        uid = cred.user.uid;
      }

      const auth = getAuth();
      const uidFinal = uid || auth.currentUser?.uid || '';

      // Sincroniza y descarga todos los datos del usuario desde Firestore
      const datosNube = await this.firebaseService.obtenerDatosUsuario();
      if (!datosNube && uidFinal) {
        const nombreFallback = correoLimpio.split('@')[0] || 'Estudiante';
        await this.firebaseService.inicializarUsuarioNuevo(uidFinal, nombreFallback, 7, correoLimpio);
      }

      this.router.navigate(['/panel']);
    } catch (err: any) {
      if (err?.code === 'auth/too-many-requests') {
        this.errorMsg = 'Demasiados intentos fallidos. Espera un momento e inténtalo de nuevo.';
      } else if (err?.code === 'auth/invalid-email') {
        this.errorMsg = 'El formato del correo electrónico no es válido.';
      } else {
        this.errorMsg = 'Correo o contraseña incorrectos.';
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