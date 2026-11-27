/**
 * Utility function for combining CSS class names
 */

type ClassValue = string | number | boolean | null | undefined | ClassArray | ClassObject;
type ClassArray = ClassValue[];
type ClassObject = { [key: string]: ClassValue };

export function cn(...inputs: ClassValue[]): string {
  const classes: string[] = [];

  for (const input of inputs) {
    if (!input) continue;
    
    if (typeof input === 'string' || typeof input === 'number') {
      classes.push(String(input));
    } else if (Array.isArray(input)) {
      classes.push(...cn(...input as ClassArray));
    } else if (typeof input === 'object') {
      for (const [key, value] of Object.entries(input as ClassObject)) {
        if (value) {
          classes.push(key);
        }
      }
    }
  }

  return classes.join(' ');
}