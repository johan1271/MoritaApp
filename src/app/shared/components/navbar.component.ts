import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="navbar">
      <div class="navbar-brand">
        <h2>MoritaApp</h2>
      </div>
      @if (authService.currentUserSig()) {
        <div class="navbar-menu">
          <a routerLink="/inventory" routerLinkActive="active" class="nav-link">Inventory</a>
          <a routerLink="/sales" routerLinkActive="active" class="nav-link">Sales</a>
        </div>
        <div class="navbar-user">
          <span class="user-name">{{ authService.currentUserSig()?.displayName || authService.currentUserSig()?.email }}</span>
          <button class="btn btn-logout" (click)="logout()">Logout</button>
        </div>
      }
    </nav>
  `,
  styles: [`
    .navbar {
      background: #007bff;
      color: white;
      padding: 1rem 2rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .navbar-brand h2 {
      margin: 0;
      font-size: 1.5rem;
    }

    .navbar-menu {
      display: flex;
      gap: 2rem;
    }

    .nav-link {
      color: white;
      text-decoration: none;
      padding: 0.5rem 1rem;
      border-radius: 4px;
      transition: background 0.3s;
    }

    .nav-link:hover {
      background: rgba(255,255,255,0.1);
    }

    .nav-link.active {
      background: rgba(255,255,255,0.2);
    }

    .navbar-user {
      display: flex;
      align-items: center;
      gap: 1rem;
    }

    .user-name {
      font-size: 0.9rem;
    }

    .btn-logout {
      background: rgba(255,255,255,0.2);
      color: white;
      border: 1px solid white;
      padding: 0.5rem 1rem;
      border-radius: 4px;
      cursor: pointer;
      transition: background 0.3s;
    }

    .btn-logout:hover {
      background: rgba(255,255,255,0.3);
    }
  `]
})
export class NavbarComponent {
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
