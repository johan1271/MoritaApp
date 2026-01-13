import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, LucideIconData } from 'lucide-angular';

@Component({
  selector: 'app-stats-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './stats-card.component.html',
  styleUrls: ['./stats-card.component.scss']
})
export class StatsCardComponent {
  label = input.required<string>();
  value = input.required<string | number>();
  info = input<string>('');
  icon = input<LucideIconData | null>(null);
  variant = input<'default' | 'warning' | 'success' | 'danger'>('default');
}
