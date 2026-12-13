import{s as i,h as t,H as c}from"./index-CC0gno5P.js";const o=c.filter(a=>a.designedByKids);function n(a){document.body.classList.add("qa-kid-contact");const s=o.map(e=>`<figure class="qa-kid-cell">
      ${e.category==="scarf"?`<svg class="zombie-svg qa-wearable-icon" viewBox="-60 -20 120 80" xmlns="http://www.w3.org/2000/svg">${i(e.id,18,"ellie-cute")}</svg>`:e.category==="hat"?`<svg class="zombie-svg qa-wearable-icon" viewBox="-70 -90 140 160" xmlns="http://www.w3.org/2000/svg">${t(e.id,-8,"classic")}</svg>`:""}
      <figcaption>${e.emoji} ${e.label}</figcaption>
    </figure>`).join("");a.innerHTML=`
    <div class="qa-kid-contact-sheet" role="img" aria-label="Kid-designed wearables contact sheet">
      <h1>Kid-designed wearables</h1>
      <div class="qa-kid-grid">${s}</div>
    </div>`}export{n as mountKidWearablesContact};
