import { generateUniqueUsername } from '../username';

describe('generateUniqueUsername', () => {
  it('should have a length less than or equal to 30', () => {
    const username = generateUniqueUsername();
    console.log(username);
    expect(username.length).toBeLessThanOrEqual(30);
  });

  it('should have an 8-character suffix', () => {
    const username = generateUniqueUsername();
    const suffix = username.slice(-8);
    expect(suffix).toHaveLength(8);
  });
});
