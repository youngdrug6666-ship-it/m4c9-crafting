import {privateTable} from "../privateRuntime/tables";
export const ingredientLabels = privateTable<{ blood: string; bone: string; brain: string; egg: string; eye: string; fat: string; flesh: string; heart: string; liver: string; spice: string; }>("src/components/HelianaCooking.tsx#ingredientLabels@9de8dfffbaeb");
export const essenceLabels = privateTable<{ frail: string; robust: string; potent: string; mythic: string; }>("src/components/HelianaCooking.tsx#essenceLabels@a4a00c5ffe23");
export const dishLabels: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/components/HelianaCooking.tsx#dishLabels@9d99beaae7c7");
