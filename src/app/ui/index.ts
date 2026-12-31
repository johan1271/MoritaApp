/**
 * Sistema de diseño. Las pantallas lo usan completo: `imports: [UI]`; lo que no aparece en la plantilla no pesa.
 * Aquí no entra nada del negocio: eso va en `shared/components`.
 */
import { BadgeComponent } from './atoms/badge.component';
import { ButtonComponent } from './atoms/button.component';
import { CheckboxComponent } from './atoms/checkbox.component';
import { InputComponent } from './atoms/input.component';
import { LinkComponent } from './atoms/link.component';
import { NumberInputComponent } from './atoms/number-input.component';
import { SelectComponent } from './atoms/select.component';
import { ActionsComponent } from './molecules/actions.component';
import { DateComponent } from './molecules/date.component';
import { DisclosureComponent } from './molecules/disclosure.component';
import { EmptyComponent } from './molecules/empty.component';
import { FieldComponent } from './molecules/field.component';
import { ItemComponent } from './molecules/item.component';
import { MetricComponent } from './molecules/metric.component';
import { MetricsComponent } from './molecules/metrics.component';
import { NoticeComponent } from './molecules/notice.component';
import { PaginationComponent } from './molecules/pagination.component';
import { PanelComponent } from './molecules/panel.component';
import { PhotoButtonComponent } from './molecules/photo-button.component';
import { SearchBoxComponent } from './molecules/search-box.component';
import { NavTabsComponent, TabsComponent } from './molecules/tabs.component';
import { ThumbnailComponent } from './molecules/thumbnail.component';
import { ConfirmModalComponent } from './organisms/confirm-modal.component';
import { ImageSelectorComponent } from './organisms/image-selector.component';
import { ModalComponent } from './organisms/modal.component';
import { PageComponent } from './organisms/page.component';
import { TableComponent } from './organisms/table.component';

export * from './atoms/badge.component';
export * from './atoms/button.component';
export * from './atoms/checkbox.component';
export * from './atoms/input.component';
export * from './atoms/link.component';
export * from './atoms/number-input.component';
export * from './atoms/select.component';
export * from './molecules/actions.component';
export * from './molecules/date.component';
export * from './molecules/disclosure.component';
export * from './molecules/empty.component';
export * from './molecules/field.component';
export * from './molecules/item.component';
export * from './molecules/metric.component';
export * from './molecules/metrics.component';
export * from './molecules/notice.component';
export * from './molecules/pagination.component';
export * from './molecules/panel.component';
export * from './molecules/photo-button.component';
export * from './molecules/search-box.component';
export * from './molecules/tabs.component';
export * from './molecules/thumbnail.component';
export * from './organisms/confirm-modal.component';
export * from './organisms/image-selector.component';
export * from './organisms/modal.component';
export * from './organisms/page.component';
export * from './organisms/table.component';

export const UI = [
  // Átomos
  BadgeComponent, ButtonComponent, CheckboxComponent, InputComponent, LinkComponent, NumberInputComponent, SelectComponent,
  // Moléculas
  ActionsComponent, DateComponent, DisclosureComponent, EmptyComponent, FieldComponent, ItemComponent, MetricComponent, MetricsComponent,
  NavTabsComponent, NoticeComponent, PaginationComponent, PanelComponent, PhotoButtonComponent, SearchBoxComponent, TabsComponent, ThumbnailComponent,
  // Organismos
  ConfirmModalComponent, ImageSelectorComponent, ModalComponent, PageComponent, TableComponent,
] as const;
