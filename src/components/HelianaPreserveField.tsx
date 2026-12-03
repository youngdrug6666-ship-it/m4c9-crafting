import { privateTable } from "../privateRuntime/tables";
export default function HelianaPreserveField() {
  return <label className="checkbox-label">
    <input name="diedWhileSoulbound" type="checkbox" />
    {privateTable<string>("src/components/HelianaPreserveField.tsx#text@0db6f0f6e73a87ba")}</label>;
}
