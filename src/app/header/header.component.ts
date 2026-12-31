import {AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, HostListener, Input, NgZone, OnDestroy, OnInit, Output, ViewChild} from '@angular/core';
import {Language} from "../language/language.enum";
import {NgClass, NgForOf, NgIf} from "@angular/common";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {Header} from "./header.model";

const SECTIONS = ['banner', 'about_me', 'projects_section', 'timeline_section', 'contact'];

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    NgIf,
    NgForOf,
    TranslateModule,
    NgClass
  ],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent implements OnInit, AfterViewInit, OnDestroy {
  @Input() selectedLanguage!: Language;
  @Input() isHeaderBarActive!: boolean;
  @Input() isHeaderOpened!: boolean;
  @Output() languageChange = new EventEmitter<Language>();
  @ViewChild('nav') nav?: ElementRef<HTMLElement>;

  languages : string[] = Object.values(Language);
  showOptions : boolean = false;
  model?: Header;
  activeSection = SECTIONS[0];

  private listeners = new AbortController();
  private resizeObserver?: ResizeObserver;
  private frame = 0;

  constructor(private translate: TranslateService, private changeDetector: ChangeDetectorRef, private zone: NgZone) {}

  ngOnInit() {
    this.toggleHeaderClass();

    this.translate.stream('header').subscribe((data: Header) => {
      this.model = data;
      this.changeDetector.markForCheck();
    });
  }

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      addEventListener('scroll', () => this.scheduleHighlight(), {signal: this.listeners.signal, passive: true});

      this.resizeObserver = new ResizeObserver(() => this.moveHighlight());
      this.resizeObserver.observe(this.nav!.nativeElement);
    });
  }

  ngOnDestroy() {
    this.listeners.abort();
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.frame);
  }

  private scheduleHighlight() {
    if (!this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        this.toggleHeaderClass();
        this.updateActiveSection();
      });
  }

  private updateActiveSection() {
    const line = innerHeight * 0.45;
    const passed = SECTIONS.filter(id => {
      const section = document.getElementById(id);
      return section && section.getBoundingClientRect().top <= line;
    });
    const current = passed[passed.length - 1] ?? SECTIONS[0];

    if (current !== this.activeSection) {
      this.activeSection = current;
      this.changeDetector.detectChanges();
      this.moveHighlight();
    }
  }

  private moveHighlight() {
    const nav = this.nav!.nativeElement;
    const active = nav.querySelector<HTMLElement>('a.active')!;
    const {offsetLeft, offsetWidth} = active;
    nav.style.setProperty('--left', `${offsetLeft}px`);
    nav.style.setProperty('--width', `${offsetWidth}px`);
  }

  private toggleHeaderClass() {
    if (this.isHeaderOpened)
      return;

    const active = scrollY > 40;
    if (active === this.isHeaderBarActive)
      return;

    this.isHeaderBarActive = active;
    this.changeDetector.markForCheck();
  }

  toggleOptions() {
    this.showOptions = !this.showOptions;
  }

  toggleMenu() {
    this.isHeaderOpened = !this.isHeaderOpened;

    if (!this.isHeaderBarActive && this.isHeaderOpened)
      this.isHeaderBarActive = true;
  }

  @HostListener('document:click', ['$event'])
  handleClick(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.custom-select'))
      this.showOptions = false;

    if (!target.closest('#min-header') && !target.closest('#header') && this.isHeaderOpened)
      this.isHeaderOpened = false;
  }

  changeLanguage(event: Event, lang: string) {
    event.stopPropagation();
    this.showOptions = false;
    this.languageChange.emit(Object.values(Language).find(l => l === lang) as Language | undefined);
  }

}
