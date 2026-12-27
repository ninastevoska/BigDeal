export const colors = {
  primary: '#34462F',
  primaryPressed: '#293825',

  accent: '#DDE8B5',
  accentSoft: '#EBF0D8',

  background: '#F0F1E8',
  surface: '#FAFAF5',
  surfaceSecondary: '#E7EADF',

  text: '#262D25',
  textSecondary: '#677065',
  textInverse: '#FFFFFF',

  mapReservable: '#087F6D',
  mapPromotion: '#C25524',
  mapMixed: '#6C52A7',

  border: '#D9DDCF',
  disabled: '#B9BDB1',

  discount: '#B94C2C',
  success: '#287A50',
  error: '#C43D3D',
  warning: '#986015',

  offerReservable: '#176B55',
  offerReservableSoft: '#E5F1E9',

  offerPromotion: '#AD501D',
  offerPromotionSoft: '#FBEBDD',
  
  offerReservableAction: '#447C69',
  offerPromotionAction: '#A96236',
} as const;

export type AppColors = typeof colors;