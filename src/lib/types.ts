export interface Photo { file: string; caption?: string }
export interface Compare { before?: string; after?: string }
export interface Item { id: string; hidden?: boolean }

export interface Person {
  name: string; nameBangla?: string; tagline: string; roles?: string[]; email: string;
  location?: string; university?: string; photo?: string; videoResume?: string; videoCover?: string;
  intro?: string; aboutTitle?: string; story?: string;
}
export interface Site { url: string; logo?: string; cvUrl?: string; formEndpoint?: string; formKey?: string }

export interface Achievement extends Item {
  title: string; result: string; date: string; dateLabel?: string; organiser?: string;
  type?: string; description?: string; certificate?: string; photos?: Photo[]; link?: string; featured?: boolean;
}
export interface Project extends Item {
  title: string; summary?: string; tools?: string[]; year?: string; role?: string; team?: string[]; type?: string;
  drawing?: string; game?: string; photos?: Photo[]; problem?: string; built?: string; wentWrong?: string; result?: string; next?: string;
  compare?: Compare; video?: string; code?: string; demo?: string; docs?: string; featured?: boolean;
}
export interface JourneyStep extends Item { period: string; title: string; text: string; drawing?: string; links?: string[]; showSolved?: boolean }
export interface Focus extends Item { title: string; text: string }
export interface Talk extends Item { title: string; event?: string; date: string; summary?: string; photos?: Photo[]; slides?: string; video?: string }
export interface Research extends Item {
  title: string; status?: string; summary: string; problem?: string; method?: string;
  hardware?: string; software?: string; future?: string; link?: string;
}
export interface Video extends Item { title: string; url: string; date?: string; summary?: string; compare?: Compare }
export interface SkillGroup extends Item { title: string; items: string[]; note?: string }
export interface Education extends Item { title: string; place: string; period?: string; detail?: string }
export interface Experience extends Item { title: string; place?: string; period?: string; detail?: string }
export interface Participation extends Item { title: string; short?: string; organiser?: string; date?: string; detail?: string; certificate?: string; link?: string }
export interface Language extends Item { name: string; level?: string }
export interface Profile extends Item {
  name: string; network?: string; handle: string; url: string; solved?: number; rating?: number; checked?: string;
}
export interface Link extends Item { label: string; url: string }
export interface MoreEntry { title: string; detail?: string; date?: string; link?: string }
export interface More extends Item { heading: string; entries?: MoreEntry[] }

export interface Portfolio {
  version: number; updated: string; person: Person; site: Site;
  achievements: Achievement[]; projects: Project[]; journey: JourneyStep[]; focus: Focus[];
  talks: Talk[]; research: Research[]; videos: Video[]; skills: SkillGroup[];
  education: Education[]; experience: Experience[]; participation: Participation[];
  languages: Language[]; profiles: Profile[]; links: Link[]; more: More[];
}
