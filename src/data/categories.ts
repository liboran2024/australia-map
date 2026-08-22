export interface Category {
  id: 'agriculture' | 'mining' | 'wildlife';
  name: string;
  nameCn: string;
  icon: string;
  color: string;
}

export const categories: Category[] = [
  {
    id: 'agriculture',
    name: 'Agriculture',
    nameCn: '农牧',
    icon: '🌾',
    color: '#276749'
  },
  {
    id: 'mining',
    name: 'Mining',
    nameCn: '矿产',
    icon: '⛏️',
    color: '#744210'
  },
  {
    id: 'wildlife',
    name: 'Wildlife',
    nameCn: '动物',
    icon: '🦘',
    color: '#553c9a'
  }
];

export const getCategoryById = (id: 'agriculture' | 'mining' | 'wildlife'): Category | undefined => {
  return categories.find(cat => cat.id === id);
};
