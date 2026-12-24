import { niceTicks } from './bar-chart.component';

describe('niceTicks', () => {
  it('cubre los valores con marcas redondas y siempre incluye el cero', () => {
    expect(niceTicks([35700, 25800])).toEqual([0, 10000, 20000, 30000, 40000]);
    expect(niceTicks([35700, -23800])).toEqual([-40000, -20000, 0, 20000, 40000]);
    expect(niceTicks([0, 0])).toContain(0);
    expect(niceTicks([])).toContain(0);
  });
});
