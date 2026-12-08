// All rating criteria. Every category has exactly 8 attributes,
// so every category chart is a real octagon.

export type CategoryKey =
  | 'shooting'
  | 'inside'
  | 'playmaking'
  | 'defense'
  | 'rebounding'
  | 'athleticism'
  | 'mental';

export interface Category {
  key: CategoryKey;
  name: string;
  short: string; // 3-letter code shown on the player card
  description: string;
  attributes: string[];
}

export const MIN = 1;
export const MAX = 20;
export const DEFAULT = 10;

export const POSITIONS = ['PG', 'SG', 'SF', 'PF', 'C'] as const;

export const CATEGORIES: Category[] = [
  {
    key: 'shooting',
    name: 'Shooting',
    short: 'SHO',
    description: 'Jumpers from everywhere on the floor.',
    attributes: ['Close Shot', 'Mid-Range', 'Three-Point', 'Free Throw', 'Shot IQ', 'Off-Dribble', 'Catch & Shoot', 'Consistency'],
  },
  {
    key: 'inside',
    name: 'Inside Scoring',
    short: 'INS',
    description: 'Finishing at the rim and in the post.',
    attributes: ['Layup', 'Standing Dunk', 'Driving Dunk', 'Post Hook', 'Post Fade', 'Post Control', 'Draw Foul', 'Hands'],
  },
  {
    key: 'playmaking',
    name: 'Playmaking',
    short: 'PLY',
    description: 'Handling the ball and creating for others.',
    attributes: ['Ball Handle', 'Speed w/ Ball', 'Pass Accuracy', 'Pass Vision', 'Pass IQ', 'Ball Security', 'Pick & Roll', 'Off-Ball'],
  },
  {
    key: 'defense',
    name: 'Defense',
    short: 'DEF',
    description: 'Stopping the other team.',
    attributes: ['Perimeter D', 'Interior D', 'Steal', 'Block', 'Help D IQ', 'Pass Perception', 'Lateral Quickness', 'Consistency'],
  },
  {
    key: 'rebounding',
    name: 'Rebounding',
    short: 'REB',
    description: 'Owning the glass.',
    attributes: ['Offensive Reb', 'Defensive Reb', 'Box Out', 'Positioning', 'Timing', 'Second Jump', 'Tip-In', 'Outlet Pass'],
  },
  {
    key: 'athleticism',
    name: 'Athleticism',
    short: 'ATH',
    description: 'Raw physical tools.',
    attributes: ['Speed', 'Acceleration', 'Vertical', 'Strength', 'Stamina', 'Agility', 'Hustle', 'Durability'],
  },
  {
    key: 'mental',
    name: 'Mental',
    short: 'MEN',
    description: 'Basketball brain and intangibles.',
    attributes: ['Basketball IQ', 'Clutch', 'Leadership', 'Composure', 'Work Ethic', 'Coachability', 'Competitiveness', 'Potential'],
  },
];
