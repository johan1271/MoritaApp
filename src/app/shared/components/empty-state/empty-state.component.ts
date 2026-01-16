import { Component, input, output } from '@angular/core';
import { LucideAngularModule, LucideIconData, PackageOpen } from 'lucide-angular';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [LucideAngularModule],
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.scss'
})
export class EmptyStateComponent {
  // Inputs
  icon = input<LucideIconData>(PackageOpen);
  iconSize = input<number>(64);
  title = input<string>('No hay datos disponibles');
  description = input<string>('');
  showButton = input<boolean>(false);
  buttonText = input<string>('Agregar nuevo');
  buttonIcon = input<LucideIconData | null>(null);
  
  // Outputs
  buttonClicked = output<void>();
  
  onButtonClick(): void {
    this.buttonClicked.emit();
  }
}
