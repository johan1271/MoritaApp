import { Directive, ElementRef, Injector, afterNextRender, inject, signal, viewChild } from '@angular/core';
import { ControlBase } from './control';

/** Lo común de los campos donde se escribe. Lo tecleado no se vuelve a escribir encima: solo cambia si llega otro valor. */
@Directive()
export abstract class TextControl<T> extends ControlBase<T> {
  private injector = inject(Injector);
  private element = viewChild<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('field');
  text = signal('');

  protected show(text: string) {
    this.text.set(text);
    const element = this.element()?.nativeElement;
    if (element && element.value !== text) element.value = text;
  }

  /** Al terminar de escribir: si la pantalla corrigió o rechazó el valor, se ve el que quedó. */
  protected resync(show: () => void) {
    afterNextRender(show, { injector: this.injector });
  }
}
