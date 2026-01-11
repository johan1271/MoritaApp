import { Injectable, inject, signal } from '@angular/core';
import { Auth, User, user, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, updateProfile } from '@angular/fire/auth';
import { Observable, firstValueFrom } from 'rxjs';
import { filter } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private auth = inject(Auth);
  user$ = user(this.auth);
  currentUserSig = signal<User | null | undefined>(undefined);
  private authStateInitialized = signal<boolean>(false);

  constructor() {
    this.user$.subscribe(user => {
      this.currentUserSig.set(user);
      this.authStateInitialized.set(true);
    });
  }

  async login(email: string, password: string): Promise<void> {
    try {
      await signInWithEmailAndPassword(this.auth, email, password);
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }

  async register(email: string, password: string, displayName?: string): Promise<void> {
    try {
      const userCredential = await createUserWithEmailAndPassword(this.auth, email, password);
      if (displayName && userCredential.user) {
        await updateProfile(userCredential.user, { displayName });
      }
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await signOut(this.auth);
    } catch (error) {
      console.error('Logout error:', error);
      throw error;
    }
  }

  isAuthenticated(): boolean {
    return !!this.currentUserSig();
  }

  async waitForAuthState(): Promise<User | null> {
    // Wait for Firebase to finish checking auth state
    if (!this.authStateInitialized()) {
      await firstValueFrom(
        this.user$.pipe(filter(() => this.authStateInitialized()))
      );
    }
    return this.currentUserSig() ?? null;
  }
}
