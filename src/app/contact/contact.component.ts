import {Component} from '@angular/core';
import {TranslateModule} from "@ngx-translate/core";
import {AppModule} from "../app.module";
import {FooterComponent} from "../footer/footer.component";
import {WavesBackgroundDirective} from "./waves-background.directive";

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [
    TranslateModule,
    AppModule,
    FooterComponent,
    WavesBackgroundDirective
  ],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css'
})
export class ContactComponent {

  readonly email = 'bartosz.malec@onet.pl';

}
