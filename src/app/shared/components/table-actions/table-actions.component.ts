import { Component, input, output } from '@angular/core';
import { LucideAngularModule, LucideIconData, SquarePen, Trash2, Eye } from 'lucide-angular';
import { ButtonComponent } from '../button/button.component';

export type ActionType = 'edit' | 'delete' | 'view' | 'custom';

export interface TableAction {
  type: ActionType;
  icon: LucideIconData;
  tooltip?: string;
  visible?: boolean;
}

@Component({
  selector: 'app-table-actions',
  standalone: true,
  imports: [ButtonComponent, LucideAngularModule],
  templateUrl: './table-actions.component.html',
  styleUrl: './table-actions.component.scss'
})
export class TableActionsComponent {
  // Predefined actions (show by default)
  showEdit = input<boolean>(true);
  showDelete = input<boolean>(true);
  showView = input<boolean>(false);
  
  // Custom actions
  customActions = input<TableAction[]>([]);
  
  // Button size
  size = input<'sm' | 'md' | 'lg'>('md');
  
  // Outputs
  edit = output<void>();
  delete = output<void>();
  view = output<void>();
  customAction = output<TableAction>();
  
  // Icons
  readonly EditIcon = SquarePen;
  readonly DeleteIcon = Trash2;
  readonly ViewIcon = Eye;
  
  onEdit(): void {
    this.edit.emit();
  }
  
  onDelete(): void {
    this.delete.emit();
  }
  
  onView(): void {
    this.view.emit();
  }
  
  onCustomAction(action: TableAction): void {
    this.customAction.emit(action);
  }
}
