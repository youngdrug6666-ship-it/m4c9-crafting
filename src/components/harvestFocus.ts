import type {SyntheticEvent} from 'react';

function focusField(field:HTMLElement){
 if(!field.getClientRects().length)return;
 field.focus({preventScroll:true});
 field.scrollIntoView({block:'center'});
}

// The book forms load their tables asynchronously on first opening.
export function onHarvestTotalMount(input:HTMLInputElement|null){
 const panel=input?.closest<HTMLDetailsElement>('details.optional-roll');
 if(!panel?.open||!input||input.disabled)return;
 if(document.activeElement===panel.querySelector('summary')||document.activeElement===document.body)focusField(input);
}

export function onHarvestToggle(event:SyntheticEvent<HTMLDetailsElement>){
 const panel=event.currentTarget;
 if(!panel.open||event.target!==panel)return;
 const field=panel.querySelector<HTMLElement>('[data-harvest-total]:enabled')??
  panel.querySelector<HTMLElement>('form select:enabled, fieldset>.roll-field>input:enabled');
 if(field)focusField(field);
 else panel.scrollIntoView({block:'nearest'});
}
