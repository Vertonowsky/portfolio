import {AfterViewInit, Directive, ElementRef, Input, NgZone, OnDestroy, numberAttribute} from '@angular/core';

@Directive({
  selector: '[appScrollAnimation]'
})
export class ScrollAnimationDirective implements AfterViewInit, OnDestroy {
  @Input({transform: numberAttribute, alias: "appScrollAnimation"}) visibilityThreshold: number = 0.9;

  private observer?: IntersectionObserver;

  constructor(private el: ElementRef<HTMLElement>, private zone: NgZone) {}

  ngAfterViewInit() {
    const element = this.el.nativeElement;
    const belowThreshold = Math.round((1 - this.visibilityThreshold) * 100);

    this.zone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) {
          element.classList.add('is-hidden');
          return;
        }

        if (element.classList.contains('is-hidden'))
          element.classList.replace('is-hidden', 'slideAnimation');
        this.observer?.disconnect();
      }, {rootMargin: `100000px 100% -${belowThreshold}% 100%`});
      this.observer.observe(element);
    });
  }

  ngOnDestroy() {
    this.observer?.disconnect();
  }
}
