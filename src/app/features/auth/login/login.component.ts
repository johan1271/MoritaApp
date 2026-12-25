import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Gem, LucideAngularModule } from 'lucide-angular';
import { apiErrorMessage } from '@core/services/api-error';
import { AuthService } from '@core/services/auth.service';
import { UI } from '@ui';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, LucideAngularModule, UI],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  readonly Gem = Gem;
  private auth = inject(AuthService);
  private router = inject(Router);

  loading = signal(false);
  error = signal('');
  form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  async submit() {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.login(email, password);
      void this.router.navigateByUrl('/inventory');
    } catch (error) {
      this.error.set(apiErrorMessage(error, 'No se pudo iniciar sesión. Intenta de nuevo.'));
    } finally {
      this.loading.set(false);
    }
  }
}
