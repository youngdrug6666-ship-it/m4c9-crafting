import {example} from '../player/exampleMode';
import {ranked} from '../encyclopedia/search';
import ItemPropertyDetails from './ItemPropertyDetails';
import {findItemDescription} from '../encyclopedia/descriptions';
import {availableHelianaRecipeText as loadHelianaRecipeText,availableHelianaHarvestText as loadHelianaHarvestText} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { helianaItemTypeLabel, helianaCheckLabel, helianaComponentLabel, helianaCreatureTypeLabel, helianaEssenceLabel, helianaRarityLabel } from '../data/helianaLabels';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {helianaHeldVariantReasons,helianaRecipesForComponent,helianaSlayingArrowSources,parseHelianaRecipeCatalog,saveHelianaRecipeText,type HelianaRecipeRecord} from '../private/helianaRecipeCatalog';
import {parseHelianaTypeHarvest} from '../private/helianaHarvestCatalog';
import { helianaBroodmotherRecipeLinks, helianaKoboldzillaRecipeLinks, helianaSpecialHuntRecipeLinks } from '../private/helianaHuntRecipeLinks';
import { planHelianaCatalogEnchantment } from '../rulesets/helianaCrafting';
import HelianaCatalogEnchantment from './HelianaCatalogEnchantment';
import HelianaAlternativeRecipes from './HelianaAlternativeRecipes';
const srd51Items=privateTable<{ "arrow-of-slaying": { name: string; page: number; }; "adamantine-armor": { name: string; page: number; }; "mithral-armor": { name: string; page: number; }; "armor-of-invulnerability": { name: string; page: number; }; "demon-armor": { name: string; page: number; }; "dwarven-plate": { name: string; page: number; }; "glamoured-studded-leather": { name: string; page: number; }; "elven-chain": { name: string; page: number; }; "armor-of-vulnerability": { name: string; page: number; }; "plate-armor-of-etherealness": { name: string; page: number; }; "animated-shield": { name: string; page: number; }; "arrow-catching-shield": { name: string; page: number; }; "shield-of-missile-attraction": { name: string; page: number; }; "spellguard-shield": { name: string; page: number; }; "oil-of-etherealness": { name: string; page: number; }; "oil-of-sharpness": { name: string; page: number; }; "oil-of-slipperiness": { name: string; page: number; }; "philter-of-love": { name: string; page: number; }; "potion-of-animal-friendship": { name: string; page: number; }; "potion-of-clairvoyance": { name: string; page: number; }; "potion-of-climbing": { name: string; page: number; }; "potion-of-diminution": { name: string; page: number; }; "potion-of-flying": { name: string; page: number; }; "potion-of-gaseous-form": { name: string; page: number; }; "potion-of-growth": { name: string; page: number; }; "potion-of-healing": { name: string; page: number; }; "potion-of-heroism": { name: string; page: number; }; "potion-of-invisibility": { name: string; page: number; }; "potion-of-mind-reading": { name: string; page: number; }; "potion-of-poison": { name: string; page: number; }; "potion-of-speed": { name: string; page: number; }; "potion-of-water-breathing": { name: string; page: number; }; "ring-of-animal-influence": { name: string; page: number; }; "ring-of-djinni-summoning": { name: string; page: number; }; "ring-of-evasion": { name: string; page: number; }; "ring-of-feather-falling": { name: string; page: number; }; "ring-of-free-action": { name: string; page: number; }; "ring-of-invisibility": { name: string; page: number; }; "ring-of-jumping": { name: string; page: number; }; "ring-of-mind-shielding": { name: string; page: number; }; "ring-of-protection": { name: string; page: number; }; "ring-of-regeneration": { name: string; page: number; }; "ring-of-shooting-stars": { name: string; page: number; }; "ring-of-spell-storing": { name: string; page: number; }; "ring-of-spell-turning": { name: string; page: number; }; "ring-of-swimming": { name: string; page: number; }; "ring-of-telekinesis": { name: string; page: number; }; "ring-of-the-ram": { name: string; page: number; }; "ring-of-three-wishes": { name: string; page: number; }; "ring-of-warmth": { name: string; page: number; }; "ring-of-water-walking": { name: string; page: number; }; "ring-of-x-ray-vision": { name: string; page: number; }; "immovable-rod": { name: string; page: number; }; "rod-of-absorption": { name: string; page: number; }; "rod-of-alertness": { name: string; page: number; }; "rod-of-lordly-might": { name: string; page: number; }; "rod-of-rulership": { name: string; page: number; }; "rod-of-security": { name: string; page: number; }; "staff-of-charming": { name: string; page: number; }; "staff-of-fire": { name: string; page: number; }; "staff-of-frost": { name: string; page: number; }; "staff-of-healing": { name: string; page: number; }; "staff-of-power": { name: string; page: number; }; "staff-of-striking": { name: string; page: number; }; "staff-of-swarming-insects": { name: string; page: number; }; "staff-of-thunder-and-lightning": { name: string; page: number; }; "staff-of-withering": { name: string; page: number; }; "staff-of-the-magi": { name: string; page: number; }; "staff-of-the-python": { name: string; page: number; }; "staff-of-the-woodlands": { name: string; page: number; }; "wand-of-binding": { name: string; page: number; }; "wand-of-enemy-detection": { name: string; page: number; }; "wand-of-fear": { name: string; page: number; }; "wand-of-fireballs": { name: string; page: number; }; "wand-of-lightning-bolts": { name: string; page: number; }; "wand-of-magic-detection": { name: string; page: number; }; "wand-of-magic-missiles": { name: string; page: number; }; "wand-of-paralysis": { name: string; page: number; }; "wand-of-polymorph": { name: string; page: number; }; "wand-of-secrets": { name: string; page: number; }; "wand-of-web": { name: string; page: number; }; "wand-of-wonder": { name: string; page: number; }; "dagger-of-venom": { name: string; page: number; }; "berserker-axe": { name: string; page: number; }; "dancing-sword": { name: string; page: number; }; defender: { name: string; page: number; }; "dragon-slayer": { name: string; page: number; }; "flame-tongue": { name: string; page: number; }; "frost-brand": { name: string; page: number; }; "giant-slayer": { name: string; page: number; }; "holy-avenger": { name: string; page: number; }; "luck-blade": { name: string; page: number; }; "nine-lives-stealer": { name: string; page: number; }; "sword-of-life-stealing": { name: string; page: number; }; "sword-of-wounding": { name: string; page: number; }; "vicious-weapon": { name: string; page: number; }; "javelin-of-lightning": { name: string; page: number; }; oathbow: { name: string; page: number; }; "sun-blade": { name: string; page: number; }; "mace-of-disruption": { name: string; page: number; }; "mace-of-smiting": { name: string; page: number; }; "mace-of-terror": { name: string; page: number; }; "hammer-of-thunderbolts": { name: string; page: number; }; "scimitar-of-speed": { name: string; page: number; }; "trident-of-fish-command": { name: string; page: number; }; "dwarven-thrower": { name: string; page: number; }; "amulet-of-health": { name: string; page: number; }; "amulet-of-the-planes": { name: string; page: number; }; "apparatus-of-the-crab": { name: string; page: number; }; "bag-of-beans": { name: string; page: number; }; "bag-of-devouring": { name: string; page: number; }; "bag-of-holding": { name: string; page: number; }; "bead-of-force": { name: string; page: number; }; "belt-of-dwarvenkind": { name: string; page: number; }; "boots-of-elvenkind": { name: string; page: number; }; "boots-of-levitation": { name: string; page: number; }; "boots-of-speed": { name: string; page: number; }; "boots-of-striding-and-springing": { name: string; page: number; }; "boots-of-the-winterlands": { name: string; page: number; }; "bowl-of-commanding-water-elementals": { name: string; page: number; }; "bracers-of-archery": { name: string; page: number; }; "bracers-of-defense": { name: string; page: number; }; "brazier-of-commanding-fire-elementals": { name: string; page: number; }; "brooch-of-shielding": { name: string; page: number; }; "broom-of-flying": { name: string; page: number; }; "candle-of-invocation": { name: string; page: number; }; "cape-of-the-mountebank": { name: string; page: number; }; "censer-of-controlling-air-elementals": { name: string; page: number; }; "chime-of-opening": { name: string; page: number; }; "circlet-of-blasting": { name: string; page: number; }; "cloak-of-arachnida": { name: string; page: number; }; "cloak-of-displacement": { name: string; page: number; }; "cloak-of-elvenkind": { name: string; page: number; }; "cloak-of-protection": { name: string; page: number; }; "cloak-of-the-bat": { name: string; page: number; }; "cloak-of-the-manta-ray": { name: string; page: number; }; "crystal-ball": { name: string; page: number; }; "cube-of-force": { name: string; page: number; }; "cubic-gate": { name: string; page: number; }; "decanter-of-endless-water": { name: string; page: number; }; "deck-of-illusions": { name: string; page: number; }; "deck-of-many-things": { name: string; page: number; }; "dimensional-shackles": { name: string; page: number; }; "dust-of-disappearance": { name: string; page: number; }; "dust-of-dryness": { name: string; page: number; }; "dust-of-sneezing-and-choking": { name: string; page: number; }; "efficient-quiver": { name: string; page: number; }; "efreeti-bottle": { name: string; page: number; }; "eversmoking-bottle": { name: string; page: number; }; "eyes-of-charming": { name: string; page: number; }; "eyes-of-minute-seeing": { name: string; page: number; }; "eyes-of-the-eagle": { name: string; page: number; }; "folding-boat": { name: string; page: number; }; "gauntlets-of-ogre-power": { name: string; page: number; }; "gem-of-brightness": { name: string; page: number; }; "gem-of-seeing": { name: string; page: number; }; "gloves-of-missile-snaring": { name: string; page: number; }; "gloves-of-swimming-and-climbing": { name: string; page: number; }; "goggles-of-night": { name: string; page: number; }; "hat-of-disguise": { name: string; page: number; }; "headband-of-intellect": { name: string; page: number; }; "helm-of-brilliance": { name: string; page: number; }; "helm-of-comprehending-languages": { name: string; page: number; }; "helm-of-telepathy": { name: string; page: number; }; "helm-of-teleportation": { name: string; page: number; }; "handy-haversack": { name: string; page: number; }; "horn-of-blasting": { name: string; page: number; }; "horseshoes-of-speed": { name: string; page: number; }; "horseshoes-of-a-zephyr": { name: string; page: number; }; "instant-fortress": { name: string; page: number; }; "iron-bands-of-binding": { name: string; page: number; }; "iron-flask": { name: string; page: number; }; "lantern-of-revealing": { name: string; page: number; }; "mantle-of-spell-resistance": { name: string; page: number; }; "manual-of-bodily-health": { name: string; page: number; }; "manual-of-gainful-exercise": { name: string; page: number; }; "manual-of-quickness-of-action": { name: string; page: number; }; "marvelous-pigments": { name: string; page: number; }; "medallion-of-thoughts": { name: string; page: number; }; "mirror-of-life-trapping": { name: string; page: number; }; "necklace-of-adaptation": { name: string; page: number; }; "necklace-of-fireballs": { name: string; page: number; }; "pearl-of-power": { name: string; page: number; }; "periapt-of-health": { name: string; page: number; }; "periapt-of-proof-against-poison": { name: string; page: number; }; "periapt-of-wound-closure": { name: string; page: number; }; "pipes-of-haunting": { name: string; page: number; }; "pipes-of-the-sewers": { name: string; page: number; }; "portable-hole": { name: string; page: number; }; "restorative-ointment": { name: string; page: number; }; "robe-of-eyes": { name: string; page: number; }; "robe-of-scintillating-colors": { name: string; page: number; }; "robe-of-stars": { name: string; page: number; }; "robe-of-useful-items": { name: string; page: number; }; "robe-of-the-archmagi": { name: string; page: number; }; "rope-of-climbing": { name: string; page: number; }; "rope-of-entanglement": { name: string; page: number; }; "scarab-of-protection": { name: string; page: number; }; "slippers-of-spider-climbing": { name: string; page: number; }; "sovereign-glue": { name: string; page: number; }; "sphere-of-annihilation": { name: string; page: number; }; "stone-of-controlling-earth-elementals": { name: string; page: number; }; "talisman-of-pure-good": { name: string; page: number; }; "talisman-of-ultimate-evil": { name: string; page: number; }; "talisman-of-the-sphere": { name: string; page: number; }; "tome-of-clear-thought": { name: string; page: number; }; "tome-of-leadership-and-influence": { name: string; page: number; }; "tome-of-understanding": { name: string; page: number; }; "universal-solvent": { name: string; page: number; }; "well-of-many-worlds": { name: string; page: number; }; "wind-fan": { name: string; page: number; }; "winged-boots": { name: string; page: number; }; "wings-of-flying": { name: string; page: number; }; "ammunition-plus-one": { name: string; page: number; family: boolean; }; "ammunition-plus-two": { name: string; page: number; family: boolean; }; "ammunition-plus-three": { name: string; page: number; family: boolean; }; "armor-plus-one": { name: string; page: number; family: boolean; }; "armor-plus-two": { name: string; page: number; family: boolean; }; "armor-plus-three": { name: string; page: number; family: boolean; }; "armor-of-resistance-acid": { name: string; page: number; family: boolean; }; "armor-of-resistance-cold": { name: string; page: number; family: boolean; }; "armor-of-resistance-fire": { name: string; page: number; family: boolean; }; "armor-of-resistance-force": { name: string; page: number; family: boolean; }; "armor-of-resistance-lightning": { name: string; page: number; family: boolean; }; "armor-of-resistance-necrotic": { name: string; page: number; family: boolean; }; "armor-of-resistance-poison": { name: string; page: number; family: boolean; }; "armor-of-resistance-psychic": { name: string; page: number; family: boolean; }; "armor-of-resistance-radiant": { name: string; page: number; family: boolean; }; "armor-of-resistance-thunder": { name: string; page: number; family: boolean; }; "dragon-scale-mail-black": { name: string; page: number; family: boolean; }; "dragon-scale-mail-blue": { name: string; page: number; family: boolean; }; "dragon-scale-mail-brass": { name: string; page: number; family: boolean; }; "dragon-scale-mail-bronze": { name: string; page: number; family: boolean; }; "dragon-scale-mail-copper": { name: string; page: number; family: boolean; }; "dragon-scale-mail-gold": { name: string; page: number; family: boolean; }; "dragon-scale-mail-green": { name: string; page: number; family: boolean; }; "dragon-scale-mail-red": { name: string; page: number; family: boolean; }; "dragon-scale-mail-silver": { name: string; page: number; family: boolean; }; "dragon-scale-mail-white": { name: string; page: number; family: boolean; }; "plus-1-shield": { name: string; page: number; family: boolean; }; "plus-2-shield": { name: string; page: number; family: boolean; }; "plus-3-shield": { name: string; page: number; family: boolean; }; "potion-of-giant-strength-cloud": { name: string; page: number; family: boolean; }; "potion-of-giant-strength-fire": { name: string; page: number; family: boolean; }; "potion-of-giant-strength-frost": { name: string; page: number; family: boolean; }; "potion-of-giant-strength-hill": { name: string; page: number; family: boolean; }; "potion-of-giant-strength-stone": { name: string; page: number; family: boolean; }; "potion-of-giant-strength-storm": { name: string; page: number; family: boolean; }; "potion-of-healing-greater": { name: string; page: number; family: boolean; }; "potion-of-healing-superior": { name: string; page: number; family: boolean; }; "potion-of-healing-supreme": { name: string; page: number; family: boolean; }; "potion-of-resistance-acid": { name: string; page: number; family: boolean; }; "potion-of-resistance-cold": { name: string; page: number; family: boolean; }; "potion-of-resistance-fire": { name: string; page: number; family: boolean; }; "potion-of-resistance-force": { name: string; page: number; family: boolean; }; "potion-of-resistance-lightning": { name: string; page: number; family: boolean; }; "potion-of-resistance-necrotic": { name: string; page: number; family: boolean; }; "potion-of-resistance-poison": { name: string; page: number; family: boolean; }; "potion-of-resistance-psychic": { name: string; page: number; family: boolean; }; "potion-of-resistance-radiant": { name: string; page: number; family: boolean; }; "potion-of-resistance-thunder": { name: string; page: number; family: boolean; }; "ring-of-elemental-command-air": { name: string; page: number; family: boolean; }; "ring-of-elemental-command-earth": { name: string; page: number; family: boolean; }; "ring-of-elemental-command-fire": { name: string; page: number; family: boolean; }; "ring-of-elemental-command-water": { name: string; page: number; family: boolean; }; "ring-of-resistance-acid": { name: string; page: number; family: boolean; }; "ring-of-resistance-cold": { name: string; page: number; family: boolean; }; "ring-of-resistance-fire": { name: string; page: number; family: boolean; }; "ring-of-resistance-force": { name: string; page: number; family: boolean; }; "ring-of-resistance-lightning": { name: string; page: number; family: boolean; }; "ring-of-resistance-necrotic": { name: string; page: number; family: boolean; }; "ring-of-resistance-poison": { name: string; page: number; family: boolean; }; "ring-of-resistance-psychic": { name: string; page: number; family: boolean; }; "ring-of-resistance-radiant": { name: string; page: number; family: boolean; }; "ring-of-resistance-thunder": { name: string; page: number; family: boolean; }; "cantrip-spell-scroll": { name: string; page: number; family: boolean; }; "1st-level-spell-scroll": { name: string; page: number; family: boolean; }; "2nd-level-spell-scroll": { name: string; page: number; family: boolean; }; "3rd-level-spell-scroll": { name: string; page: number; family: boolean; }; "4th-level-spell-scroll": { name: string; page: number; family: boolean; }; "5th-level-spell-scroll": { name: string; page: number; family: boolean; }; "6th-level-spell-scroll": { name: string; page: number; family: boolean; }; "7th-level-spell-scroll": { name: string; page: number; family: boolean; }; "8th-level-spell-scroll": { name: string; page: number; family: boolean; }; "9th-level-spell-scroll": { name: string; page: number; family: boolean; }; "plus-1-wand-of-the-war-mage": { name: string; page: number; family: boolean; }; "plus-2-wand-of-the-war-mage": { name: string; page: number; family: boolean; }; "plus-3-wand-of-the-war-mage": { name: string; page: number; family: boolean; }; "plus-1-weapon": { name: string; page: number; family: boolean; }; "plus-2-weapon": { name: string; page: number; family: boolean; }; "plus-3-weapon": { name: string; page: number; family: boolean; }; "vorpal-sword": { name: string; page: number; family: boolean; }; "sword-of-sharpness": { name: string; page: number; family: boolean; }; "amulet-of-proof-against-detection-and-location": { name: string; page: number; family: boolean; }; "bag-of-tricks-any": { name: string; page: number; family: boolean; }; "belt-of-giant-strength-cloud": { name: string; page: number; family: boolean; }; "belt-of-giant-strength-fire": { name: string; page: number; family: boolean; }; "belt-of-giant-strength-frost": { name: string; page: number; family: boolean; }; "belt-of-giant-strength-hill": { name: string; page: number; family: boolean; }; "belt-of-giant-strength-stone": { name: string; page: number; family: boolean; }; "belt-of-giant-strength-storm": { name: string; page: number; family: boolean; }; "carpet-of-flying-3-ft-by-5-ft": { name: string; page: number; family: boolean; }; "carpet-of-flying-4-ft-by-6-ft": { name: string; page: number; family: boolean; }; "carpet-of-flying-5-ft-by-7-ft": { name: string; page: number; family: boolean; }; "carpet-of-flying-6-ft-by-9-ft": { name: string; page: number; family: boolean; }; "elemental-gem-blue-sapphire": { name: string; page: number; family: boolean; }; "elemental-gem-emerald": { name: string; page: number; family: boolean; }; "elemental-gem-red-corundum": { name: string; page: number; family: boolean; }; "elemental-gem-yellow-diamond": { name: string; page: number; family: boolean; }; "feather-token-anchor": { name: string; page: number; family: boolean; }; "feather-token-bird": { name: string; page: number; family: boolean; }; "feather-token-fan": { name: string; page: number; family: boolean; }; "feather-token-swan-boat": { name: string; page: number; family: boolean; }; "feather-token-tree": { name: string; page: number; family: boolean; }; "feather-token-whip": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-bronze-griffon": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-ebony-fly": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-golden-lions": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-ivory-goats": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-marble-elephant": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-obsidian-steed": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-onyx-dog": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-serpentine-owl": { name: string; page: number; family: boolean; }; "figurine-of-wondrous-power-silver-raven": { name: string; page: number; family: boolean; }; "horn-of-valhalla-brass": { name: string; page: number; family: boolean; }; "horn-of-valhalla-bronze": { name: string; page: number; family: boolean; }; "horn-of-valhalla-iron": { name: string; page: number; family: boolean; }; "horn-of-valhalla-silver": { name: string; page: number; family: boolean; }; "ioun-stone-absorption": { name: string; page: number; family: boolean; }; "ioun-stone-agility": { name: string; page: number; family: boolean; }; "ioun-stone-awareness": { name: string; page: number; family: boolean; }; "ioun-stone-fortitude": { name: string; page: number; family: boolean; }; "ioun-stone-greater-absorption": { name: string; page: number; family: boolean; }; "ioun-stone-insight": { name: string; page: number; family: boolean; }; "ioun-stone-intellect": { name: string; page: number; family: boolean; }; "ioun-stone-leadership": { name: string; page: number; family: boolean; }; "ioun-stone-mastery": { name: string; page: number; family: boolean; }; "ioun-stone-protection": { name: string; page: number; family: boolean; }; "ioun-stone-regeneration": { name: string; page: number; family: boolean; }; "ioun-stone-reserve": { name: string; page: number; family: boolean; }; "ioun-stone-strength": { name: string; page: number; family: boolean; }; "ioun-stone-sustenance": { name: string; page: number; family: boolean; }; "manual-of-golems-clay": { name: string; page: number; family: boolean; }; "manual-of-golems-flesh": { name: string; page: number; family: boolean; }; "manual-of-golems-iron": { name: string; page: number; family: boolean; }; "manual-of-golems-stone": { name: string; page: number; family: boolean; }; "prayer-bead-bless": { name: string; page: number; family: boolean; }; "prayer-bead-curing": { name: string; page: number; family: boolean; }; "prayer-bead-favor": { name: string; page: number; family: boolean; }; "prayer-bead-smiting": { name: string; page: number; family: boolean; }; "prayer-bead-summons": { name: string; page: number; family: boolean; }; "prayer-bead-wind-walk": { name: string; page: number; family: boolean; }; "orb-of-dragonkind": { name: string; page: number; family: boolean; }; "stone-of-good-luck": { name: string; page: number; family: boolean; }; }>("src/data/helianaSrd51Items.json");
import { dndsu2014Item, helianaDisplayName } from '../data/dndsu2014';

const srd51Sources: Readonly<Partial<Record<string, { name: string; page: number; family?: boolean }>>> = srd51Items;
const attunementLabels: Readonly<Partial<Record<string, string>>> = privateTable<Readonly<Partial<Record<string, string>>>>("src/components/HelianaRecipeCatalog.tsx#attunementLabels@fe9272ba4370");

export default function HelianaRecipeCatalog({manageSources = false}: {manageSources?: boolean} = {}) {
  const [params, setParams] = useSearchParams();
  const componentName = params.get('helianaComponent');
  const creatureType = params.get('helianaType');
  const requestedId = params.get('helianaRecipe');
  const component = componentName && creatureType ? { name: componentName, creatureType } : undefined;
  const [records, setRecords] = useState<HelianaRecipeRecord[]>([]);
  const [harvest, setHarvest] = useState<ReturnType<typeof parseHelianaTypeHarvest>>([]);
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [id, setId] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    setId(undefined);
    if (requestedId) {
      setQuery('');
      setSourceFilter('');
    }
  }, [requestedId]);
  useEffect(() => {
    let active = true;
    Promise.all([loadHelianaRecipeText(), loadHelianaHarvestText()]).then(([text, harvestText]) => {
      if (!active) return;
      if (text) setRecords(parseHelianaRecipeCatalog(text));
      if (harvestText) setHarvest(parseHelianaTypeHarvest(harvestText));
    }).catch(reason => { if (active) setError(String(reason)); }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);
  const needle = query.trim().toLowerCase();
  const candidates = component ? helianaRecipesForComponent(records, component) : records;
  const standardCount = candidates.filter(record => planHelianaCatalogEnchantment(record, 0, harvest)).length;
  const filtered = ranked(candidates.filter(record => {
    const source = Object.hasOwn(srd51Sources, record.id);
    const changedRarity = record.variants.some(variant => variant.originalRarity && variant.originalRarity !== variant.rarity);
    return (!sourceFilter || (sourceFilter === 'srd51' ? source : sourceFilter === 'srd-rarity' ? source && changedRarity : sourceFilter === 'appendix' ? record.appendixPage !== undefined : !source && record.appendixPage === undefined));
  }),needle,r=>[helianaDisplayName(r),[r.name,r.russianName,r.localizedName].join(';'),
    [r.itemType,helianaItemTypeLabel(r.itemType),r.componentType,helianaCreatureTypeLabel(r.componentType),...r.ingredientNames,...r.ingredientNames.map(helianaComponentLabel)].join(' ')]);
  const selected = filtered.find(record => record.id === (id ?? requestedId));
  const trying=example==='potion'&&selected?.id==='potion-of-healing';
  const properties = selected && findItemDescription(selected.id, selected.name);
  const srdSource = selected && srd51Sources[selected.id];
  const broodLink=Object.entries(helianaBroodmotherRecipeLinks).find(([,link])=>link.recipeId===selected?.id);
  const huntSource=broodLink?.[1];
  const koboldzilla=Object.entries(helianaKoboldzillaRecipeLinks).find(([id])=>id===selected?.id)?.[1];
  const special = selected && Object.hasOwn(helianaSpecialHuntRecipeLinks, selected.id)
    ? helianaSpecialHuntRecipeLinks[selected.id] : undefined;
  const sources = selected && selected.itemType !== 'scroll' && !huntSource && !koboldzilla && !special
    ? harvest.filter(row => helianaRecipesForComponent([selected], row).length > 0) : [];
  const scrollMaterial = selected?.itemType === 'scroll' && component
    ? harvest.find(row => row.creatureType === component.creatureType && row.name === component.name) : undefined;

  async function importFile(file: File) {
    setBusy(true);
    setError('');
    try {
      setRecords(await saveHelianaRecipeText(await file.text()));
      setId(undefined);
    } catch (reason) { setError(String(reason)); }
    finally { setBusy(false); }
  }

  if (manageSources) return <><section className="panel stack">
    <h2>Импорт таблиц</h2>
<label className="roll-field">Локальный каталог Heliana (.json)<input type="file" accept=".json,application/json" disabled={busy}
      onChange={event => {
        const file = event.target.files?.[0];
        if (file) void importFile(file);
        event.target.value = '';
      }}/></label>
    <p>После импорта откройте бестиарий или мастерскую.</p>
  </section>{error && <p role="alert">{error}</p>}</>;
  return <details className="panel" open={component || requestedId ? true : undefined}>
    <summary>Heliana · каталог рецептов</summary>
    {manageSources && <label className="roll-field">Локальный каталог Heliana (.json)<input type="file" accept=".json,application/json" disabled={busy}
      onChange={event => {
        const file = event.target.files?.[0];
        if (file) void importFile(file);
        event.target.value = '';
      }}/></label>}
    {error && <p className="error-banner" role="alert">{error}</p>}
    {!!records.length && <>
      {component && <p>{helianaCreatureTypeLabel(component.creatureType)} · {helianaComponentLabel(component.name)}. <Link to="/workshop">Все рецепты</Link></p>}
      {trying&&<p className="rule-note">Попробуйте получить зелье. Для готовой основы потребуется полчаса. Добавьте к к20 модификатор заклинательной характеристики. При владении Выживанием прибавьте бонус мастерства, при компетентности в навыке — удвоенный бонус. Введите итог ниже.</p>}
      <div hidden={trying}>
      <label className="roll-field">Поиск по рецепту или ингредиенту<input value={query} onChange={event => setQuery(event.target.value)}/></label>
      <label className="roll-field">Источник карточки предмета<select value={sourceFilter} onChange={event => setSourceFilter(event.target.value)}>
        <option value="">Все записи</option>
        <option value="srd51">Есть ссылка на SRD 5.1</option>
        <option value="srd-rarity">SRD 5.1 · изменена редкость</option>
        <option value="appendix">Heliana · приложение А</option>
        <option value="other">Другие предметы</option>
      </select></label>
      <p>Найдено {filtered.length} из {records.length}. Обычное зачарование доступно для {standardCount} записей в текущем разделе.</p>
      <label className="roll-field">Рецепт<select value={selected?.id ?? ''} onChange={event => {
        const next = event.target.value;
        setId(next);
        if (!component && !manageSources) {
          setParams(current => {
            const updated = new URLSearchParams(current);
            updated.set('activity','heliana');
            updated.delete('plan');
            if (next) updated.set('helianaRecipe',next);
            else updated.delete('helianaRecipe');
            return updated;
          });
        }
      }}>
        <option value="">Выберите рецепт</option>
        {filtered.map(record => <option key={record.id} value={record.id}>
          {`${helianaDisplayName(record)} · ${record.name}`}
        </option>)}
      </select></label></div>
      {selected && <div>
        <h3>{helianaDisplayName(selected)} · {selected.name}</h3>
        {dndsu2014Item(selected.id) && <p><a href={dndsu2014Item(selected.id)!.url}>Свойства предмета{dndsu2014Item(selected.id)!.family ? ' · варианты' : ''}</a></p>}
        <p>{helianaItemTypeLabel(selected.itemType)}</p>
        {selected.id === 'dragonmaw-shield' ? <p>Для щита нужна настройка.</p> : selected.attunement && attunementLabels[selected.attunement] && <p>{attunementLabels[selected.attunement]}</p>}
        {properties && <details key={'properties:'+selected.id}>
          <summary>Свойства и применение</summary>
          <ItemPropertyDetails id={selected.id} englishName={selected.name} compact />
        </details>}
        {srdSource && <p>
          <a href={`https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf#page=${srdSource.page}`}>
            {srdSource.family && 'Базовая запись: '}{srdSource.name} · SRD 5.1
          </a>
          {' · Wizards of the Coast LLC · '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </p>}
        <p>{helianaCreatureTypeLabel(selected.componentType)} · {selected.ingredientNames.map(helianaComponentLabel).join(', ')}</p>
        <HelianaAlternativeRecipes key={'alternatives:'+selected.id} recipeId={selected.id} />
        {(selected.id === 'adamantine-armor' || selected.id === 'mithral-armor') && <p>
          <Link to={`/workshop?helianaAlloy=${selected.id === 'mithral-armor' ? 'mithral' : 'adamantine'}`}>
            Открыть изготовление из сплава
          </Link>
          {' · Общая формула создаёт обычное магическое изделие.'}
        </p>}
        {selected.id === 'arrow-of-slaying' && <details>
          <summary>Компоненты по типу цели</summary>
          <ul>{Object.entries(helianaSlayingArrowSources).map(([type, ingredient]) => <li key={type}>{helianaCreatureTypeLabel(type)} · {helianaComponentLabel(ingredient)}</li>)}</ul>
        </details>}
        {broodLink && <p><Link to={'/harvest?helianaHunt=broodmother&helianaPart='+encodeURIComponent(broodLink[0])+'#heliana-broodmother'}>Добыча Праматери</Link>
          {' · Количество по вариантам: '}{broodLink[1].quantities.join(' / ')}</p>}
        {koboldzilla && <p><Link to={'/harvest?helianaHunt=koboldzilla&helianaPart='+encodeURIComponent(koboldzilla.part)+'#heliana-koboldzilla'}>Добыча Кобольдзиллы</Link></p>}
        {special && <p><Link to={`/harvest?${new URLSearchParams([['helianaHunt', special.hunt],
          ...[special.part, ...(special.additionalParts ?? [])].map(part => ['helianaPart', part])])}#heliana-special-hunts`}>
          Особая добыча: {[special.part, ...(special.additionalParts ?? [])].map(part => helianaComponentLabel(part.replaceAll('-', ' '))).join(', ')}
        </Link></p>}
        {selected.id === 'mimickey' && <p><Link to="/harvest?helianaTrophy=mimickey#heliana-loose-trophies">
          Найти готовый мимиключ
        </Link></p>}
        {selected.id === 'dimensional-doorknob' && <p><Link
          to={privateTable<string>("src/components/HelianaRecipeCatalog.tsx#text@adafeacf09b037ea")}>
          Получить готовый предмет из обломков или мастерской
        </Link></p>}
        {selected.id === 'second-chance' && <p><Link to="/harvest?helianaTrophy=second-chance#heliana-loose-trophies">
          Записать найденные часы «Второй шанс»
        </Link></p>}
        {sources.map(row => <Link key={row.materialId} to={`/harvest?${new URLSearchParams({
          helianaType: row.creatureType, helianaComponent: row.name,
        })}`}>{helianaComponentLabel(row.name)} · разделка</Link>)}
        <ul>{selected.variants.map((variant, index) => {
          const plan = planHelianaCatalogEnchantment(selected, index, harvest);
          const held = helianaHeldVariantReasons.get(`${selected.id}:${variant.rarity}`);
          return <li key={index}>
            {helianaRarityLabel(variant.rarity)} · {selected.id === 'haemscale' && variant.rarity === 'legendary'
              ? privateTable<string>("src/components/HelianaRecipeCatalog.tsx#text@c7a2e81c2f30262a")
              : variant.retailGp === null ? 'цена отсутствует' :
              selected.retailBasis === 'added to base armour' ? `${variant.retailGp} зм сверх цены основы` :
                selected.retailBasis === 'per bead' ? `${variant.retailGp} зм за бусину` :
                `розничная цена ${variant.retailGp} зм`}
            {variant.originalRarity && variant.originalRarity !== variant.rarity && <span> · Исходная редкость SRD по таблице Heliana: {helianaRarityLabel(variant.originalRarity)}</span>}
            {variant.maxBeads !== undefined && <span> · до {variant.maxBeads} бусин на эссенцию</span>}
            {variant.componentQuantity !== undefined && <span> · Количество компонента: {variant.componentQuantity}</span>}
            {variant.dailyGallons !== undefined && <span> · {variant.dailyGallons === 'unlimited'
              ? 'вода без ограничения' : `${variant.dailyGallons} галлонов воды в день · сброс на рассвете`}</span>}
            {held && <span> · {held}</span>}
            {plan && <span> · Зачарование: {plan.hours} ч, СЛ {plan.dc} ({helianaCheckLabel(plan.skill)})
              {plan.essence !== 'none' ? ` · ${helianaEssenceLabel(plan.essence)}` : ' · эссенция не требуется'}</span>}
          </li>;
        })}</ul>
        {(selected.itemType === 'scroll' || selected.id === 'arrow-of-slaying' || selected.id === 'candle-of-invocation' || selected.id === 'robe-of-the-archmagi' ||
          selected.id.startsWith('prayer-bead-') ||
          selected.variants.some((_, index) => planHelianaCatalogEnchantment(selected, index, harvest, undefined, 'attunement')))
          ? <HelianaCatalogEnchantment key={`${selected.id}:${scrollMaterial?.materialId ?? ''}:${params.get('beads')??''}:${params.get('plan')??''}`}
            initialPlan={requestedId===selected.id?params.get('plan'):null}
            initialBeads={requestedId===selected.id?params.get('beads'):null}
            recipe={selected} materials={harvest} initialScrollMaterial={scrollMaterial}
            prayerRecipes={selected.id.startsWith('prayer-bead-') ? records.filter(row => row.id.startsWith('prayer-bead-')) : undefined}/>
          : <p>{selected.id === 'flame-tongue' ? 'Зачарование длинного меча доступно в разделе изготовления Heliana.' :
            huntSource ? 'Зачарование доступно в разделе трофеев Праматери.' : 'Рецепт доступен в справочнике. Изготовление пока не подключено.'}</p>}
      </div>}
    </>}
  </details>;
}
