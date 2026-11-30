import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { FirebaseService } from '../../services/firebase.service';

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

  nombre = '';
  edad: number | null = 7;
  correo = '';
  contrasena = '';
  errorMensaje = '';
  cargando = false;

  avatares: Avatar[] = [
    { id: 1, nombre: 'Verdecito', url: 'avatar 1.png' },
    { id: 2, nombre: 'Naranjita', url: 'avatar 2.png' },
    { id: 3, nombre: 'Rosita', url: 'avatar 3.png' },
    { id: 4, nombre: 'Amarillito', url: 'avatar 4.png' },
    { id: 5, nombre: 'Moradito', url: 'avatar 5.png' },
    { id: 6, nombre: 'Verdecito', url: 'avatar 6.png' },
    { id: 7, nombre: 'Naranjita', url: 'avatar 7.png' },
    { id: 8, nombre: 'Rosita', url: 'avatar 8.png' },
    { id: 9, nombre: 'Amarillito', url: 'avatar 9.png' },
    { id: 10, nombre: 'Moradito', url: 'avatar 10.png' },
    { id: 11, nombre: 'Moradito', url: 'avatar 11.png' }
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
    const edadFinal = Math.min(15, Math.max(4, Number(this.edad) || 7));

    if (!nombreFinal) {
      this.errorMensaje = 'Por favor escribe tu nombre completo.';
      return;
    }

    const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio);
    if (!emailValido) {
      this.errorMensaje = 'Por favor escribe un correo electrónico válido (ejemplo: alumno@correo.com).';
      return;
    }

    if (!this.contrasena || this.contrasena.length < 6) {
      this.errorMensaje = 'La contraseña debe tener al menos 6 caracteres para proteger tu cuenta.';
      return;
    }

    this.cargando = true;
    this.errorMensaje = '';

    try {
      const auth = getAuth();
      const cred = await createUserWithEmailAndPassword(
        auth,
        correoLimpio,
        this.contrasena
      );

      // Crea el perfil completo en Firestore (usuarios/{uid})
      await this.firebaseService.inicializarUsuarioNuevo(
        cred.user.uid,
        nombreFinal,
        edadFinal,
        correoLimpio
      );

      const rutaAvatar = `/${this.avatarSeleccionado.url}`;
      await this.firebaseService.actualizarDatosUsuario({
        avatarSeleccionado: rutaAvatar,
        desbloqueados: [rutaAvatar]
      });

      localStorage.setItem('avatar_usuario_id', this.avatarSeleccionado.id.toString());
      localStorage.setItem(
        'perfil_usuario',
        JSON.stringify({ nombre: nombreFinal, edad: edadFinal, correo: correoLimpio })
      );

      this.router.navigate(['/panel']);
    } catch (error: any) {
      if (error?.code === 'auth/email-already-in-use') {
        this.errorMensaje = '⚠️ Ese correo ya está registrado. No se pueden repetir correos; pulsa en "Inicia sesión aquí".';
      } else if (error?.code === 'auth/weak-password') {
        this.errorMensaje = 'La contraseña es muy débil. Usa al menos 6 caracteres combinando letras y números.';
      } else if (error?.code === 'auth/invalid-email') {
        this.errorMensaje = 'El formato del correo electrónico no es válido.';
      } else {
        this.errorMensaje = 'No se pudo crear la cuenta. Revisa tu conexión e inténtalo de nuevo.';
      }
    } finally {
      this.cargando = false;
    }
  }
}