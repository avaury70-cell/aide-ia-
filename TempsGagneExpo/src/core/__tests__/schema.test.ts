jest.mock('expo-constants', () => ({ __esModule: true, default: { expoConfig: { name: 'Snack' } } }));

import Constants from 'expo-constants';
import { completerSchema, redirectSystemPath } from '../../app/+native-intent';

describe('schéma de l’app (Snack)', () => {
  test('ajoute tempsgagne quand la configuration n’a pas de schéma', () => {
    expect((Constants.expoConfig as { scheme?: string }).scheme).toBe('tempsgagne');
  });
  test('ne touche pas un schéma existant', () => {
    const config = { scheme: 'autre' };
    completerSchema(config);
    expect(config.scheme).toBe('autre');
    expect(() => completerSchema(null)).not.toThrow();
  });
  test('les adresses passent sans changement', () => {
    expect(redirectSystemPath({ path: '/charte', initial: true })).toBe('/charte');
  });
});
