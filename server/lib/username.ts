import { nanoid } from 'nanoid';
import {
  adjectives,
  animals,
  uniqueNamesGenerator,
} from 'unique-names-generator';

export const generateUniqueUsername = () => {
  // Generate a base readable name (e.g., "HappyLion")
  const baseName = uniqueNamesGenerator({
    dictionaries: [adjectives, animals],
    separator: '',
    style: 'capital',
  });

  // Create a short unique suffix (5 characters should be sufficient for low collision probability)
  const suffix = nanoid(7);

  // Combine both parts
  let username = `${baseName}-${suffix}`;

  // Optionally enforce the 30-character limit by trimming the baseName if needed
  if (username.length > 30) {
    const maxBaseLength = 30 - suffix.length;
    username = `${baseName.substring(0, maxBaseLength)}${suffix}`;
  }

  return username;
};
