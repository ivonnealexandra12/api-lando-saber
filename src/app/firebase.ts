import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Pega aquí los datos de la configuración de tu proyecto en Firebase Console
const firebaseConfig = {
  apiKey: "AIzaSyCZy5NCJEIuBX4cyh48ShnWoGbRF4QByug",
  authDomain: "api-lando-saber.firebaseapp.com",
  projectId: "api-lando-saber",
  storageBucket: "api-lando-saber.firebasestorage.app",
  messagingSenderId: "814139866636",
  appId: "1:814139866636:web:0ce2356de7a1c0a8a67829",
  measurementId: "G-DCEHJ41P91"
};
// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar instancias de servicios
export const auth = getAuth(app);
export const db = getFirestore(app);