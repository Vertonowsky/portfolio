export interface ProjectSection {
  title: string;
  projects: Project[];
}

export interface Project {
  title: string;
  image: string;
  description: string;
  technologies: string[];
  live?: ExternalButton;
  sourceCodes: ExternalButton[];
}

export interface ExternalButton {
  value: string;
  url: string;
}
