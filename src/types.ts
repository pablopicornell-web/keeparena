export type NoteColor =
  | 'default'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'brown'
  | 'gray';

export interface Label {
  id: string;
  name: string;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  imageUrl?: string;
  color: NoteColor;
  pinned: boolean;
  archived: boolean;
  deleted: boolean;
  labelIds: string[];
  createdAt: number;
  updatedAt: number;
}

export type ViewMode = 'grid' | 'list';
export type ActiveSection = 'notes' | 'archive' | 'trash' | `label:${string}`;
