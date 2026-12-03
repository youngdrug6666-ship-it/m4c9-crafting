import { jsxDEV as create } from 'react/jsx-dev-runtime';
import { playerProps } from './text';
export { Fragment } from 'react/jsx-dev-runtime';
export type { JSX } from 'react/jsx-dev-runtime';
export const jsxDEV: typeof create = (type, props, ...rest) => create(type, playerProps(type, props), ...rest);
