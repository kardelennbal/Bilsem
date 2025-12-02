export enum AppScreen {
  MENU = 'MENU',
  CREATE_CHARACTER = 'CREATE_CHARACTER',
  PLAY_GAME = 'PLAY_GAME',
  COLORING = 'COLORING',
  SHADOW_GAME = 'SHADOW_GAME',
  PATTERN_GAME = 'PATTERN_GAME',
  DIFFERENCE_GAME = 'DIFFERENCE_GAME',
}

export interface Character {
  id: string;
  imageUrl: string;
  description: string;
}
