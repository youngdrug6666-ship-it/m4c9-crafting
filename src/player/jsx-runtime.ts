import { jsx as create, jsxs as createMany } from 'react/jsx-runtime';
import { playerProps } from './text';
export { Fragment } from 'react/jsx-runtime';
export type { JSX } from 'react/jsx-runtime';
export const jsx: typeof create = (type, props, key) => create(type, playerProps(type, props), key);
export const jsxs: typeof createMany = (type, props, key) => createMany(type, playerProps(type, props), key);
