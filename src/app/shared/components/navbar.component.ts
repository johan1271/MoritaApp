import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ButtonComponent } from './button/button.component';
import { LucideAngularModule, Package, Grid3x3, Users, ShoppingCart, LogOut, Sparkles, Truck } from 'lucide-angular';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, ButtonComponent, LucideAngularModule],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  // Icons
  readonly Package = Package;
  readonly Grid3x3 = Grid3x3;
  readonly Users = Users;
  readonly ShoppingCart = ShoppingCart;
  readonly LogOut = LogOut;
  readonly Sparkles = Sparkles;
  readonly Truck = Truck;

  authService = inject(AuthService);
  private router = inject(Router);

  async logout() {
    try {
      await this.authService.logout();
      this.router.navigate(['/auth/login']);
    } catch (error) {
      console.error('Logout error:', error);
    }
  }
}
