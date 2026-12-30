import {Component, Input} from '@angular/core';

@Component({
  selector: 'app-project-image',
  standalone: true,
  templateUrl: './project-image.component.html',
  styleUrl: './project-image.component.css'
})
export class ProjectImageComponent {

  @Input() image!: string;
  @Input() title!: string;

}
